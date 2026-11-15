// Спільні запобіжники для асинхронних дій Dashboard. Раніше кожен хендлер сам вирішував
// (або не вирішував), що робити з подвійним кліком, запізнілою відповіддю чи сміттям у
// числовому полі — тому той самий клас багів повторювався в різних місцях. Тут — одна
// реалізація кожного правила, без React, щоб її можна було перевірити тестом
// (asyncGuards.test.js, `npm test`).

// Замок "одна дія — один запит": поки дія з цим ключем у польоті, повторний виклик
// ігнорується (повертає undefined), а не шле другий такий самий запит. Саме так подвійний
// клік по "Записати продаж" створював два продажі й двічі списував склад.
export function createActionLock(onChange) {
  const inFlight = new Set();
  const notify = () => onChange?.(new Set(inFlight));
  return {
    has: (key) => inFlight.has(key),
    async run(key, fn) {
      if (inFlight.has(key)) return undefined;
      inFlight.add(key);
      notify();
      try {
        return await fn();
      } finally {
        inFlight.delete(key);
        notify();
      }
    },
  };
}

// Черга записів по ключу: запити з одним ключем ідуть на сервер строго по черзі, у тому
// порядку, в якому їх викликали. Без цього два PATCH того самого поля (напр. "12" і одразу
// "125") могли дійти в зворотному порядку, і на сервері лишалось старе значення, хоча на
// екрані — нове. Помилка одного запису не блокує наступні.
export function createSerialQueue() {
  const tails = new Map();
  return function enqueue(key, fn) {
    const prev = tails.get(key) || Promise.resolve();
    const next = prev.catch(() => {}).then(fn);
    tails.set(key, next);
    const cleanup = () => {
      if (tails.get(key) === next) tails.delete(key);
    };
    next.then(cleanup, cleanup);
    return next;
  };
}

// "Останній виграє" для завантажень: begin() видає номер запиту, isCurrent() каже, чи він
// досі найсвіжіший. Відповідь на старіший запит (повільна мережа, швидке перемикання чатів,
// фонове опитування, що стартувало ДО щойно зробленої правки) просто відкидається, а не
// затирає новіші дані. invalidate() викликають після локальної правки — щоб опитування,
// яке вже в польоті, не повернуло на екран значення "до правки".
export function createLatestGuard() {
  const seqs = new Map();
  const begin = (name) => {
    const token = (seqs.get(name) || 0) + 1;
    seqs.set(name, token);
    return token;
  };
  return {
    begin,
    invalidate: begin,
    isCurrent: (name, token) => seqs.get(name) === token,
  };
}

// Ключі ідемпотентності для запитів, що створюють запис (продаж, витрата). Бекенд
// (lib/requestGuards.js once) на повтор із тим самим clientRequestId повертає результат
// першого запиту, а не створює другий запис. Потрібно для випадку "запит завис → показали
// помилку → власник натиснув ще раз", коли перший запит на сервері насправді пройшов.
// Ключ привʼязаний до вмісту форми: ті самі дані → той самий ключ (це повтор), змінив
// хоч щось → новий ключ (це вже інший запис). done() після успіху — щоб наступний такий
// самий продаж був новим продажем, а не "повтором" попереднього.
export function createRequestIds() {
  const pending = new Map();
  return {
    for(action, payload) {
      const body = JSON.stringify(payload);
      const known = pending.get(action);
      if (known && known.body === body) return known.id;
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      pending.set(action, { body, id });
      return id;
    },
    done(action) {
      pending.delete(action);
    },
  };
}

// Число з поля вводу: повертає null, якщо там не число (порожньо, "abc", від'ємне) — на
// відміну від "Number(value) || 0", який мовчки перетворював будь-яке сміття на 0. Для
// залишку на складі це означало: випадково стер поле й клікнув повз — товар став "0 шт" і
// (з автопушем) пішов як "немає в наявності" на Prom.
export function parseNonNegativeNumber(raw, { integer = false } = {}) {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim().replace(",", ".");
  if (text === "") return null;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0) return null;
  return integer ? Math.round(n) : n;
}
