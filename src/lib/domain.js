// Чисті довідники й обчислення предметної області (теги, статуси, телефони, нагадування) —
// без React і без запитів, тому їх можна перевіряти тестами (domain.test.js).

export const DAY_NAMES = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

// Підписи платформ для "Ліди по платформах" (Детальна статистика) — власні назви,
// перекладу не потребують (той самий підхід, що й у модалці "Звіт по лідах"). "unknown"
// (замовлення без чату — внесене вручну) свідомо сюди не входить, для нього окремий
// перекладний підпис прямо в місці рендеру.
export const PLATFORM_DISPLAY_LABEL = { instagram: "Instagram", telegram: "Telegram", prom: "Prom", olx: "OLX" };

// Складає дані для графіка "Оборот за тиждень" зі списку накладних
// Кілька товарів в одній накладній (Order.extraItems) — показуємо назву основного товару
// плюс усі додаткові через " + ", а не лише основний, інакше вміст накладної не видно в таблиці.
export function orderProductLabel(o) {
  const extraNames = (o.extraItems || []).map((i) => i.name);
  return [o.product?.name, ...extraNames].filter(Boolean).join(" + ");
}

export function buildWeekChart(weekOrders) {
  const sums = Array(7).fill(0);
  weekOrders
    .filter((o) => o.status !== "refused")
    .forEach((o) => {
      const idx = (new Date(o.createdAt).getDay() + 6) % 7; // понеділок = 0
      sums[idx] += o.amount;
    });
  return DAY_NAMES.map((day, i) => ({ day, revenue: sums[i] }));
}

// Нормалізує будь-який ввід телефону (з переписки, від AI, ручного вводу) у канонічний
// формат 380XXXXXXXXX. Дзеркалить backend/src/lib/phone.js — ніколи не покладаємось на те,
// що джерело вже віддало правильний формат (перевірено живим запитом: AI плутається на
// номерах з провідним нулем і клеїть "380" спереду, не прибравши той нуль).
export function normalizePhone(raw) {
  if (!raw) return "";
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("380")) return digits;
  if (digits.length === 10 && digits.startsWith("0")) return "38" + digits;
  if (digits.length === 9) return "380" + digits;
  if (digits.length === 13 && digits.startsWith("3800")) return "380" + digits.slice(4);
  return "";
}

// Клієнтські чати тегуються за стадією продажу, партнерські (дропери) — за станом
// замовлення (щоб не пропустити момент виплати). Різні набори опцій в селекті.
export const CLIENT_TAGS = ["Нове", "В переписці", "Зарезервовано", "Оформлено", "Відправлено", "У відділенні", "Оплачено", "Відмова"];

export const PARTNER_TAGS = ["Без замовлення", "Не відправлено", "Відправлено", "Очікує виплати", "Виплачено"];

// Стартовий набір категорій матеріалів у вкладці "Матеріали" — власник може сам додавати й
// прибирати варіанти (business.supplyCategories), цей масив лише для нових бізнесів, у яких
// ще нема збереженого списку. Навмисно загальний (не "Чохол" тощо, що читається як навушники/
// телефони конкретно) — цей CRM однаково підходить і під одяг, і під взуття, і під що завгодно
// інше, тож дефолт не повинен натякати на конкретну нішу.
export const DEFAULT_SUPPLY_CATEGORIES = ["Коробка", "Стікер", "Інше"];

// NP API не віддає зручний прапорець типу відділення окремим полем з людською назвою —
// зате Description завжди починається саме з типу українською ("Відділення №4: ...",
// 'Поштомат "Нова Пошта" №5139: ...', "Пункт №10162: ..."), тож визначаємо тип по
// префіксу тексту, а не гадаємо код NP-категорії.
export const WAREHOUSE_TYPES = [
  { key: "branch", label: "Відділення", match: /^Відділення|^Вантажне відділення/i },
  { key: "postomat", label: "Поштомат", match: /^Поштомат/i },
  { key: "point", label: "Пункт видачі", match: /^Пункт/i },
];

export function warehouseTypeOf(description) {
  const found = WAREHOUSE_TYPES.find((t) => t.match.test(description || ""));
  return found ? found.key : "other";
}

export const TAG_STYLES = {
  "Нове": { bg: "rgba(91,155,209,0.14)", fg: "#7CB3E3", dot: "#5B9BD1" },
  "В переписці": { bg: "rgba(227,165,66,0.14)", fg: "#E3A542", dot: "#E3A542" },
  "Зарезервовано": { bg: "rgba(79,189,189,0.14)", fg: "#7FD6D6", dot: "#4FBDBD" },
  "Оформлено": { bg: "rgba(155,127,227,0.14)", fg: "#B3A0EF", dot: "#9B7FE3" },
  "Оплачено": { bg: "rgba(111,207,123,0.14)", fg: "#6FCF7B", dot: "#6FCF7B" },
  "Відмова": { bg: "rgba(229,100,107,0.14)", fg: "#E5646B", dot: "#E5646B" },
  "Без замовлення": { bg: "rgba(91,155,209,0.14)", fg: "#7CB3E3", dot: "#5B9BD1" },
  "Не відправлено": { bg: "rgba(227,165,66,0.14)", fg: "#E3A542", dot: "#E3A542" },
  "Відправлено": { bg: "rgba(214,76,140,0.14)", fg: "#E27FAE", dot: "#D64C8C" },
  "У відділенні": { bg: "rgba(79,209,197,0.14)", fg: "#4FD1C5", dot: "#4FD1C5" },
  "Очікує виплати": { bg: "rgba(229,100,107,0.14)", fg: "#E5646B", dot: "#E5646B" },
  "Виплачено": { bg: "rgba(111,207,123,0.14)", fg: "#6FCF7B", dot: "#6FCF7B" },
};

export const STATUS_LABEL = {
  new: { label: "Нове", fg: "#5B9BD1" },
  delivered: { label: "Видано", fg: "#6FCF7B" },
  transit: { label: "В дорозі", fg: "#E3A542" },
  arrived: { label: "У відділенні", fg: "#4FD1C5" },
  refused: { label: "Відмова", fg: "#E5646B" },
};

// Підписи для кодів дій із бекенду (lib/activityLog.js) — інакше в "Журналі дій" показувався б
// сирий код на кшталт "order.archive" замість людської фрази.
export const ACTIVITY_ACTION_LABEL = {
  "order.create": "оформив(ла) замовлення",
  "order.archive": "прибрав(ла) ТТН в архів",
  "order.restore": "повернув(ла) ТТН з архіву",
  "order.delete": "видалив(ла) замовлення",
  "order.payout_changed": "змінив(ла) статус виплати дроперу",
  "order.delivery_fee_set": "вписав(ла) вартість доставки при відмові",
  "product.create": "додав(ла) товар",
  "product.update": "відредагував(ла) товар",
  "product.delete": "видалив(ла) товар",
  "product.import_file": "імпортував(ла) товари з файлу",
  "product.import_sheet": "імпортував(ла) товари з Google Sheets",
  "product.stock_adjust": "оновив(ла) залишки через ШІ-асистента",
  "crm_import.clients": "імпортував(ла) клієнтів з іншої CRM",
  "crm_import.orders": "імпортував(ла) замовлення з іншої CRM",
  "member.invite": "запросив(ла) менеджера",
  "member.permissions_changed": "змінив(ла) дозволи менеджера",
  "member.remove": "прибрав(ла) менеджера",
  "security.2fa_enabled": "увімкнув(ла) двофакторну автентифікацію",
  "security.2fa_disabled": "вимкнув(ла) двофакторну автентифікацію",
};

export function activityMetaSummary(meta) {
  if (!meta || typeof meta !== "object") return "";
  const parts = [];
  if (meta.name) parts.push(meta.name);
  if (meta.product) parts.push(meta.product);
  if (meta.email) parts.push(meta.email);
  if (meta.ttn) parts.push(`ТТН ${meta.ttn}`);
  if (meta.amount != null) parts.push(`${meta.amount} ₴`);
  if (meta.payoutStatus) parts.push(meta.payoutStatus === "paid" ? "виплачено" : "очікує");
  if (meta.deliveryFee != null) parts.push(`${meta.deliveryFee} ₴`);
  if (meta.created != null || meta.updated != null) parts.push(`створено ${meta.created || 0}, оновлено ${meta.updated || 0}`);
  if (Array.isArray(meta.applied) && meta.applied.length > 0) {
    parts.push(meta.applied.map((a) => `${a.productName} ${a.delta > 0 ? "+" : ""}${a.delta}`).join(", "));
  }
  return parts.join(" · ");
}

export const fmt = (n) => new Intl.NumberFormat("uk-UA").format(Math.round(n));

// Автоформат поля "Час" для нагадування нотатки — власник просто друкує цифри підряд
// ("1333"), двокрапка вставляється сама після 2-ї цифри ("13:33"). Бере лише цифри з
// сирого вводу (ігнорує все інше, макс. 4), тож Backspace природно стирає й саму
// двокрапку теж — рядок завжди перебудовується "з нуля" з чистих цифр, без ручного
// відстеження позиції курсора.
export function formatTimeInput(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  return digits.length < 3 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

// Створює конкретну дату/час у поточному місяці/році з дня "1"-"31" (day.getDate() перевіряє,
// що день реально існує в цьому місяці — інакше JS Date мовчки "перетікає" в наступний, напр.
// new Date(2026, 1, 31) стає 3 березня замість помилки).
function reminderCandidate(year, month, day, hours, minutes) {
  const d = new Date(year, month, day, hours, minutes, 0, 0);
  return d.getDate() === day ? d : null;
}

// Ручний ввід нагадування нотатки — два прості поля "День" + "Час" замість нативного
// <input type="datetime-local">, який відкриває системний календар браузера/ОС (білий,
// поза стилем застосунку). Місяць/рік завжди поточні — власник свідомо не оперує ними
// напряму; якщо обраний день+час у поточному місяці вже минув, автоматично переносимо на
// наступний місяць (типова логіка для "нагадай 5-го" вже після 5-го числа).
// Повертає: null — обидва поля порожні (нагадування не задане, це ОК); "invalid" —
// щось введено, але не парситься/день не існує; інакше ISO-рядок готового моменту.
export function parseReminderInput(dayStr, timeStr) {
  const now = new Date();
  if (!dayStr.trim() && !timeStr.trim()) return null;
  let day = now.getDate();
  if (dayStr.trim()) {
    const d = Number(dayStr.trim());
    if (!Number.isInteger(d) || d < 1 || d > 31) return "invalid";
    day = d;
  }
  let hours = now.getHours();
  let minutes = now.getMinutes();
  if (timeStr.trim()) {
    const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return "invalid";
    hours = Number(m[1]);
    minutes = Number(m[2]);
    if (hours > 23 || minutes > 59) return "invalid";
  }
  let candidate = reminderCandidate(now.getFullYear(), now.getMonth(), day, hours, minutes);
  if (!candidate) return "invalid";
  if (candidate.getTime() <= now.getTime()) {
    candidate = reminderCandidate(now.getFullYear(), now.getMonth() + 1, day, hours, minutes);
    if (!candidate) return "invalid"; // такого дня нема і в наступному місяці
  }
  return candidate.toISOString();
}

// Товари, вже обрані в поточній формі (головний + "extraItems"), з кількістю кожного —
// { productId: qty }. Використовується і формою, і SupplyShipmentPreview нижче, щоб порахувати,
// скільки разів спишеться матеріал, прив'язаний саме до товару (він множиться на кількість
// цього товару в накладній, а не списується фіксовано один раз — власник явно попросив
// врахувати, що в посилці може бути 2-3 пари, а не одна).
export function buildProductQtyMap(productId, qty, extraItems) {
  const map = {};
  if (productId) map[productId] = (map[productId] || 0) + (Number(qty) || 1);
  for (const it of extraItems || []) {
    if (!it.productId) continue;
    map[it.productId] = (map[it.productId] || 0) + (Number(it.qty) || 1);
  }
  return map;
}

export const EMPTY_STATS = {
  revenue: 0,
  revenueChangePercent: null,
  cogs: 0,
  deliveryCost: 0,
  payoutCost: 0,
  manualExpenses: 0,
  manualIncome: 0,
  fopTax: 0,
  totalExpenses: 0,
  netProfit: 0,
  refusalRate: 0,
  ordersCount: 0,
  refusedCount: 0,
};
