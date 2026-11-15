import { useState } from "react";
import { createActionLock, createSerialQueue, createLatestGuard, createRequestIds } from "./asyncGuards.js";

// React-обгортка над asyncGuards.js: одна на весь Dashboard. busyKeys живе в стейті лише для
// того, щоб кнопка могла показати "йде запит" (isBusy) — сам захист від повторного запуску
// працює всередині замка й не залежить від того, чи встиг React перемалюватись між кліками.
export function useAsyncGuards() {
  const [busyKeys, setBusyKeys] = useState(() => new Set());
  // Ліниве useState, а не useRef: об'єкти створюються один раз і не змінюються між
  // рендерами, а читати ref.current під час рендеру забороняє правило react-hooks/refs.
  const [guards] = useState(() => ({
    lock: createActionLock(setBusyKeys),
    serialWrite: createSerialQueue(),
    latest: createLatestGuard(),
    requestIds: createRequestIds(),
  }));
  return {
    runLocked: guards.lock.run,
    isBusy: (key) => busyKeys.has(key),
    serialWrite: guards.serialWrite,
    latest: guards.latest,
    requestIds: guards.requestIds,
  };
}
