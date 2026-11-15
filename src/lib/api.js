// Сесія в localStorage і єдина функція запитів до бекенду. Живе поза React-деревом, тож
// нею користуються і Dashboard, і екрани входу, і кореневий App.
import { LANGS, LANG_KEY, translate } from "../i18n.jsx";

// api() є звичайною функцією поза React-деревом — не має доступу до useLang(),
// тож для повідомлень про помилки читає мову напряму з localStorage (той самий
// кеш, яким ініціалізується LangProvider).
export const currentLang = () => {
  const stored = localStorage.getItem(LANG_KEY);
  return LANGS.includes(stored) ? stored : "uk";
};

export const TOKEN_KEY = "wardrobe_token";

export const BUSINESS_KEY = "wardrobe_business";

export const MEMBER_KEY = "wardrobe_member";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(BUSINESS_KEY);
  localStorage.removeItem(MEMBER_KEY);
};

// Мідлвар підписки (lib/auth.js на бекенді) віддає 402 на БУДЬ-якому захищеному запиті, коли
// тріал скінчився і оплати нема — а не лише на одному конкретному ендпоінті. api() живе поза
// React-деревом, тож повідомляє про це через простий слухач, який Dashboard підписує при
// монтуванні (нижче) — так весь застосунок реагує одразу, а не лише той виклик, що впіймав 402.
// Підписка, а не змінна, яку перезаписують з ефекту: слухач знімається рівно той, що
// ставився (StrictMode монтує Dashboard двічі — "= null" у cleanup першого монтування
// могло зняти слухача другого).
const subscriptionRequiredListeners = new Set();

export const onSubscriptionRequired = (listener) => {
  subscriptionRequiredListeners.add(listener);
  return () => subscriptionRequiredListeners.delete(listener);
};

// Локально (electron/main.cjs) Vite проксіює /api на localhost:4000 — той самий origin, тож
// відносний шлях достатній. На статичному деплої (Vercel) фронтенд і бекенд (Render) — РІЗНІ
// домени, проксі нема, і без явного префіксу fetch("/api/...") бив би в сам Vercel і падав
// 404. VITE_API_URL задається в змінних оточення Vercel (значення — прод-URL бекенду,
// напр. https://stanok-backend.onrender.com), порожнє — дефолт для локальної розробки.
export const API_BASE = import.meta.env.VITE_API_URL || "";

export async function api(path, options = {}) {
  // Без таймауту fetch чекає відповідь нескінченно — якщо запит підвисне десь по дорозі
  // (обрив з'єднання, підвислий провайдер на бекенді), кнопка/спінер замерзає назавжди
  // без жодної помилки. 3 хв — з запасом навіть під довгі багатокрокові ходи Jarvis.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 180000);
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", ...authHeaders() },
      signal: controller.signal,
      ...options,
    });
  } catch (e) {
    if (e.name === "AbortError") {
      throw new Error(translate(currentLang(), "Запит завис і не відповів за 3 хв. Спробуй ще раз."), { cause: e });
    }
    // fetch кидає TypeError ("Failed to fetch"), коли до сервера взагалі не достукались
    // (нема інтернету, сервер лежить) — сирий англійський текст браузера людині нічого не каже.
    throw new Error(translate(currentLang(), "Немає зв'язку з сервером. Перевір інтернет і спробуй ще раз."), { cause: e });
  } finally {
    clearTimeout(timeoutId);
  }
  if (res.status === 401) {
    clearSession();
    window.location.reload();
    throw new Error(translate(currentLang(), "Сесія закінчилась, увійди знову"));
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 402) subscriptionRequiredListeners.forEach((listener) => listener(body));
    const err = new Error(body.error || translate(currentLang(), "Помилка запиту {{path}}: {{status}}", { path, status: res.status }));
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}
