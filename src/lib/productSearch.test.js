import { test } from "node:test";
import assert from "node:assert/strict";
import { productSearchRank, productMatchesSearch } from "../productSearch.js";

const sorted = (products, query) =>
  products
    .map((p) => ({ p, rank: productSearchRank(p, query) }))
    .filter((x) => x.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.p.name);

test("пошук «11»: товар з артикулом 11 іде першим, а не губиться серед назв з «11»", () => {
  const products = [
    { name: "Чохол iPhone 11", article: "70022" },
    { name: "Перемикач KCD11", article: null },
    { name: "Кабель USB", article: "11" },
    { name: "Лампа", article: "1100" },
    { name: "Навушники", article: "5911" },
    { name: "Зарядка", article: "300" },
  ];
  assert.deepEqual(sorted(products, "11"), ["Кабель USB", "Лампа", "Навушники", "Чохол iPhone 11", "Перемикач KCD11"]);
});

test("числовий артикул: повний збіг, початок, середина", () => {
  assert.equal(productSearchRank({ name: "A", article: "59493" }, "59493"), 0);
  assert.equal(productSearchRank({ name: "A", article: "59493" }, "594"), 1);
  assert.equal(productSearchRank({ name: "A", article: "59493" }, "949"), 2);
  assert.equal(productSearchRank({ name: "A", article: "59493" }, "777"), null);
});

test("буквено-цифровий артикул: регістр, розділювачі й латинські двійники не заважають", () => {
  const p = { name: "Світильник", article: "ВЛ454Л3" };
  assert.equal(productSearchRank(p, "вл454л3"), 0);
  assert.equal(productSearchRank(p, "ВЛ-454-Л3"), 0);
  assert.equal(productSearchRank(p, "вл 454 л3"), 0);
  assert.equal(productSearchRank(p, "BЛ454Л3"), 0); // перша літера — латинська B
  assert.equal(productSearchRank(p, "454"), 2);
  assert.equal(productSearchRank({ name: "Світильник", article: "ВЛ-454/Л3" }, "ВЛ454Л3"), 0);
});

test("пошук за назвою працює як раніше", () => {
  const p = { name: "Светодиоды  1W 10ШТ", article: null };
  assert.equal(productSearchRank(p, "10шт 1w"), 3);
  assert.equal(productMatchesSearch(p, "світлодіоди"), true);
  assert.equal(productMatchesSearch(p, "лампа"), false);
  assert.equal(productMatchesSearch(p, "   "), true);
});

test("слово з назви + артикул в одному запиті", () => {
  assert.equal(productSearchRank({ name: "Кабель USB", article: "A-15" }, "кабель a-15"), 3);
});
