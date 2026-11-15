import { test } from "node:test";
import assert from "node:assert/strict";
import { createActionLock, createSerialQueue, createLatestGuard, createRequestIds, parseNonNegativeNumber } from "./asyncGuards.js";

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

test("action lock: другий виклик з тим самим ключем не запускає дію вдруге", async () => {
  const lock = createActionLock();
  const gate = deferred();
  let calls = 0;
  const first = lock.run("sale", async () => {
    calls += 1;
    await gate.promise;
    return "done";
  });
  const second = await lock.run("sale", async () => {
    calls += 1;
  });
  assert.equal(second, undefined);
  assert.equal(lock.has("sale"), true);
  gate.resolve();
  assert.equal(await first, "done");
  assert.equal(calls, 1);
  assert.equal(lock.has("sale"), false);
});

test("action lock: замок знімається і після помилки, різні ключі не заважають один одному", async () => {
  const states = [];
  const lock = createActionLock((set) => states.push([...set]));
  await assert.rejects(lock.run("a", async () => { throw new Error("boom"); }), /boom/);
  assert.equal(lock.has("a"), false);
  const gate = deferred();
  const a = lock.run("a", () => gate.promise);
  assert.equal(await lock.run("b", async () => "b-ran"), "b-ran");
  gate.resolve("a-ran");
  assert.equal(await a, "a-ran");
  assert.deepEqual(states.at(-1), []);
});

test("serial queue: записи з одним ключем виконуються по черзі, навіть якщо перший повільніший", async () => {
  const enqueue = createSerialQueue();
  const order = [];
  const slow = deferred();
  const first = enqueue("product:1", async () => {
    await slow.promise;
    order.push("12");
  });
  const second = enqueue("product:1", async () => {
    order.push("125");
  });
  const other = enqueue("product:2", async () => {
    order.push("other");
  });
  await other;
  assert.deepEqual(order, ["other"]);
  slow.resolve();
  await Promise.all([first, second]);
  assert.deepEqual(order, ["other", "12", "125"]);
});

test("serial queue: помилка одного запису не блокує наступний", async () => {
  const enqueue = createSerialQueue();
  const failed = enqueue("k", async () => { throw new Error("net"); });
  const ok = enqueue("k", async () => "saved");
  await assert.rejects(failed, /net/);
  assert.equal(await ok, "saved");
});

test("latest guard: старіша відповідь і відповідь, що стартувала до invalidate, відкидаються", () => {
  const guard = createLatestGuard();
  const a = guard.begin("chat");
  const b = guard.begin("chat");
  assert.equal(guard.isCurrent("chat", a), false);
  assert.equal(guard.isCurrent("chat", b), true);
  const poll = guard.begin("chats");
  guard.invalidate("chats");
  assert.equal(guard.isCurrent("chats", poll), false);
  assert.equal(guard.isCurrent("chat", b), true);
});

test("request ids: ті самі дані — той самий ключ; змінені дані або done() — новий", () => {
  const ids = createRequestIds();
  const a = ids.for("sale", { productId: "p1", qty: 1 });
  assert.equal(ids.for("sale", { productId: "p1", qty: 1 }), a);
  assert.ok(a.length >= 8);
  const changed = ids.for("sale", { productId: "p1", qty: 2 });
  assert.notEqual(changed, a);
  assert.notEqual(ids.for("transaction", { productId: "p1", qty: 2 }), changed);
  ids.done("sale");
  assert.notEqual(ids.for("sale", { productId: "p1", qty: 2 }), changed);
});

test("parseNonNegativeNumber: сміття і порожнє поле — null, а не 0", () => {
  assert.equal(parseNonNegativeNumber(""), null);
  assert.equal(parseNonNegativeNumber("   "), null);
  assert.equal(parseNonNegativeNumber("abc"), null);
  assert.equal(parseNonNegativeNumber("-3"), null);
  assert.equal(parseNonNegativeNumber(null), null);
  assert.equal(parseNonNegativeNumber(undefined), null);
  assert.equal(parseNonNegativeNumber("0"), 0);
  assert.equal(parseNonNegativeNumber(0), 0);
  assert.equal(parseNonNegativeNumber("12"), 12);
  assert.equal(parseNonNegativeNumber("12,5"), 12.5);
  assert.equal(parseNonNegativeNumber("2.6", { integer: true }), 3);
});
