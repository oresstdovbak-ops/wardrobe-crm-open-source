// Пошук по товарах у вкладці «Товари» — за назвою АБО артикулом.
//
// Раніше було `name.toLowerCase().includes(запит)`, і на реальних назвах (імпорт з Prom) це часто
// нічого не знаходило: (1) подвійні пробіли в назвах — «светодиодная панель» не збігалась із
// «светодиодная  панель»; (2) перша літера латинська-двійник («Cветодиод» з латинською C) — запит
// кирилицею її не бачив; (3) слова мусили йти в тому ж порядку — «10шт 1w» не знаходило
// «Светодиоды 1W 10ШТ»; (4) укр/рос написання («зелений»/«зеленый») вважались різними.
// Тепер обидві сторони нормалізуються однаково, а запит розбивається на слова, кожне з яких
// має зустрітись де завгодно в назві чи артикулі.

// Латинські літери, візуально не відрізні від кириличних. Замінюємо лише в словах, де ВЖЕ є
// кирилиця (щоб чисто латинські токени на кшталт «KCD11»/«led» лишились самими собою).
const LATIN_TO_CYR = { a: "а", c: "с", e: "е", o: "о", p: "р", x: "х", y: "у", k: "к", m: "м", t: "т", h: "н", b: "в" };
const HAS_CYR = /[а-яіїєґё]/i;
// Нерозривний і вузькі пробіли (трапляються в назвах з маркетплейсів) — як звичайний пробіл.
const IRREGULAR_SPACES = new RegExp("[" + String.fromCharCode(0xa0, 0x2009, 0x202f) + "]", "g");

function normalizeToken(token) {
  let t = token;
  if (HAS_CYR.test(t)) t = t.replace(/[a-z]/g, (ch) => LATIN_TO_CYR[ch] ?? ch);
  return t
    .replace(/ё/g, "е")
    .replace(/ы/g, "и")
    .replace(/э/g, "е")
    .replace(/і/g, "и")
    .replace(/ї/g, "и")
    .replace(/є/g, "е")
    .replace(/ґ/g, "г")
    .replace(/[ъь’'`]/g, "")
    .replace(/свитл/g, "свет"); // «світлодіод» ↔ «светодиод»
}

export function normalizeForSearch(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(IRREGULAR_SPACES, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(normalizeToken)
    .join(" ");
}

// Артикул порівнюємо без розділювачів: «ВЛ-454/Л3», «вл 454 л3» і «ВЛ454Л3» — це один артикул.
const ARTICLE_SEPARATORS = /[\s\-_./\\#№]+/g;

function compactArticle(text) {
  return normalizeForSearch(text).replace(ARTICLE_SEPARATORS, "");
}

// Наскільки товар підходить під запит. Менше число — вище у списку; null — не підходить.
//   0 — артикул збігається із запитом повністю («11» → артикул «11»)
//   1 — артикул починається із запиту («59» → «59493»)
//   2 — запит є всередині артикула («454» → «ВЛ454Л3»)
//   3 — збіг лише за словами в назві (чи назві + артикулі разом)
// Без цього запит «11» показував усі товари з «11» у назві впереміш, а товар з артикулом «11»
// губився десь посередині — клієнти скаржились, що пошуку за артикулом «нема».
// product: { name, article }. Порожній запит збігається з усім (ранг 0).
export function productSearchRank(product, query) {
  const tokens = normalizeForSearch(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return 0;
  const needle = compactArticle(query);
  const article = compactArticle(product.article);
  if (needle && article) {
    if (article === needle) return 0;
    if (article.startsWith(needle)) return 1;
    if (article.includes(needle)) return 2;
  }
  const haystack = `${normalizeForSearch(product.name)} ${normalizeForSearch(product.article)}`;
  return tokens.every((tok) => haystack.includes(tok)) ? 3 : null;
}

export function productMatchesSearch(product, query) {
  return productSearchRank(product, query) !== null;
}
