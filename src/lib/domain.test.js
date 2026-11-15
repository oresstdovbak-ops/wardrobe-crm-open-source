import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, warehouseTypeOf, buildProductQtyMap, buildWeekChart, orderProductLabel, formatTimeInput } from "./domain.js";

test("normalizePhone: будь-який звичний запис українського номера → 380XXXXXXXXX", () => {
  assert.equal(normalizePhone("0501234567"), "380501234567");
  assert.equal(normalizePhone("+38 (050) 123-45-67"), "380501234567");
  assert.equal(normalizePhone("380501234567"), "380501234567");
  assert.equal(normalizePhone("501234567"), "380501234567");
  // AI клеїть "380" спереду, не прибравши провідний нуль
  assert.equal(normalizePhone("3800501234567"), "380501234567");
});

test("normalizePhone: не номер — порожній рядок, а не щось схоже на номер", () => {
  assert.equal(normalizePhone(""), "");
  assert.equal(normalizePhone(null), "");
  assert.equal(normalizePhone("12345"), "");
  assert.equal(normalizePhone("телефон"), "");
});

test("warehouseTypeOf: тип відділення за початком опису Нової Пошти", () => {
  assert.equal(warehouseTypeOf("Відділення №4: вул. Хрещатик, 1"), "branch");
  assert.equal(warehouseTypeOf('Поштомат "Нова Пошта" №5139: вул. Лесі Українки'), "postomat");
  assert.equal(warehouseTypeOf("Пункт №10162: вул. Сумська"), "point");
  assert.equal(warehouseTypeOf(""), "other");
  assert.equal(warehouseTypeOf(undefined), "other");
});

test("buildProductQtyMap: основний товар + додаткові, однакові товари сумуються", () => {
  assert.deepEqual(buildProductQtyMap("p1", "2", [{ productId: "p2", qty: 3 }, { productId: "p1", qty: 1 }, { productId: "", qty: 5 }]), { p1: 3, p2: 3 });
  assert.deepEqual(buildProductQtyMap("", 1, null), {});
});

test("buildWeekChart: відмови не йдуть в оборот, понеділок — перший день", () => {
  const chart = buildWeekChart([
    { createdAt: "2026-09-28T10:00:00", amount: 100, status: "delivered" }, // понеділок
    { createdAt: "2026-09-28T12:00:00", amount: 50, status: "refused" },
    { createdAt: "2026-10-04T10:00:00", amount: 70, status: "new" }, // неділя
  ]);
  assert.equal(chart.length, 7);
  assert.equal(chart[0].revenue, 100);
  assert.equal(chart[6].revenue, 70);
});

test("orderProductLabel / formatTimeInput", () => {
  assert.equal(orderProductLabel({ product: { name: "Худі" }, extraItems: [{ name: "Кепка" }] }), "Худі + Кепка");
  assert.equal(orderProductLabel({ product: null, extraItems: null }), "");
  assert.equal(formatTimeInput("1333"), "13:33");
});
