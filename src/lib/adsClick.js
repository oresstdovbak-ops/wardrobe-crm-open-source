

// Захоплення кліку рекламних пікселів (Meta fbclid, TikTok ttclid) в localStorage — один раз
// на пристрій, поки не переб'ється новим значенням. Бекенд (lib/adConversions.js) шле
// server-side подію реєстрації одразу, але подальші (перший товар/замовлення, оплата підписки)
// стріляють значно пізніше, коли URL-параметра рекламного кліку вже давно нема — тому
// зберігаємо тут же, при першому заході, а не покладаємось лише на кукі _fbp/_fbc/_ttp, які
// самі ставлять Meta/TikTok pixel-скрипти (index.html).
export function captureAdsClickIds() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fbclid = params.get("fbclid");
    const ttclid = params.get("ttclid");
    if (fbclid) localStorage.setItem("wcrm_fbclid", fbclid);
    if (ttclid) localStorage.setItem("wcrm_ttclid", ttclid);
  } catch {
    // localStorage недоступний (приватний режим тощо) — просто без атрибуції, не критично
  }
}

function readCookie(name) {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

// { fbp, fbc, ttclid } для POST /auth/register (routes/auth.js зберігає на Business для
// пізніших server-side подій) — fbp/fbc з кукі, які сам ставить Meta Pixel-скрипт (index.html),
// якщо він підключений (VITE_META_PIXEL_ID); fbc — фолбек на вручну збережений fbclid, якщо
// кукі з якоїсь причини ще нема (ITP/adblock блокує скрипт, або людина клікнула до підключення пікселя).
export function getAdsClickData() {
  let fbclid = null;
  let ttclid = null;
  try {
    fbclid = localStorage.getItem("wcrm_fbclid");
    ttclid = localStorage.getItem("wcrm_ttclid");
  } catch {
    // ignore
  }
  const fbp = readCookie("_fbp");
  const fbc = readCookie("_fbc") || (fbclid ? `fb.1.${Date.now()}.${fbclid}` : null);
  return { fbp, fbc, ttclid };
}
