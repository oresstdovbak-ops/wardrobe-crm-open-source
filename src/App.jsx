import { useState, useEffect } from "react";
import { LangProvider, useLang } from "./i18n.jsx";
import { TOKEN_KEY, BUSINESS_KEY, MEMBER_KEY, getToken, clearSession, API_BASE } from "./lib/api.js";
import { captureAdsClickIds, getAdsClickData } from "./lib/adsClick.js";
import { KeycapLogo } from "./components/logos.jsx";
import { DashboardBoundary } from "./components/ErrorBoundary.jsx";
import { LoginScreen, ResetPasswordScreen, AcceptInviteScreen } from "./AuthScreens.jsx";

import { Dashboard } from "./Dashboard.jsx";

// Синхронізує LangProvider з мовою, яку віддав бекенд на бізнесі (напр. одразу
// після входу, якщо мову раніше змінили з іншого пристрою).
function LangSync({ language }) {
  const { setLang } = useLang();
  useEffect(() => {
    if (language) setLang(language);
  }, [language]);
  return null;
}

// Екран на ту частку секунди, поки триває тихий гостьовий бутстреп (App(), POST /api/auth/guest)
// — за нормальних умов людина взагалі не повинна встигнути її роздивитись, тому свідомо без
// жодного тексту "Завантаження..." чи прогрес-бару, лише той самий бренд, що й на формі логіну,
// щоб не було "стрибка" фону/шрифту в момент, коли Dashboard одразу після цього змонтується.
function GuestBootScreen() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0C0E0B",
      }}
    >
      <KeycapLogo size={30} />
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    const token = getToken();
    const rawBusiness = localStorage.getItem(BUSINESS_KEY);
    const rawMember = localStorage.getItem(MEMBER_KEY);
    return token && rawBusiness
      ? { token, business: JSON.parse(rawBusiness), member: rawMember ? JSON.parse(rawMember) : null }
      : null;
  });
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get("resetToken"));
  const [inviteToken] = useState(() => new URLSearchParams(window.location.search).get("inviteToken"));
  // Явний запит показати класичний екран логіну/реєстрації замість тихого гостьового входу
  // нижче — єдиний шлях сюди: "Увійти в інший акаунт" з гостьового попапу в Dashboard (для
  // тих, хто вже МАЄ реальний акаунт на новому пристрої/у приватному вікні).
  // "manual" — явно попросили (кнопка з гостьового попапу); рядок — гостьовий вхід не вдався
  // (мережа/rate-limit), сам текст помилки. Один прапорець замість двох окремих useState —
  // у catch гостьового бутстрепу нижче має бути РІВНО один setState виклик, не два поспіль.
  const [authScreenReason, setAuthScreenReason] = useState(null);
  const showAuthScreen = !!authScreenReason;
  const guestBootError = typeof authScreenReason === "string" && authScreenReason !== "manual" ? authScreenReason : null;

  const finishAuth = (token, business, member = null) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(BUSINESS_KEY, JSON.stringify(business));
    if (member) localStorage.setItem(MEMBER_KEY, JSON.stringify(member));
    else localStorage.removeItem(MEMBER_KEY);
    window.history.replaceState({}, "", window.location.pathname);
    setSession({ token, business, member });
  };

  // Гостьовий вхід (рішення власника 2026-09-13): нема сесії, resetToken/inviteToken і ніхто
  // явно не попросив класичний екран — не показуємо форму логіну взагалі, а мовчки заводимо
  // ПОРОЖНІЙ бізнес (POST /api/auth/guest, без email/паролю) і одразу пускаємо у СПРАВЖНІЙ CRM.
  // Причина: форма "Увійти" відсіювала майже весь трафік з реклами — люди, які клікнули по
  // рекламі, ще ЖОДНОГО РАЗУ не бачили продукт, а їм одразу пропонували логінитись. Гостьовий
  // токен лягає в той самий localStorage, що й звичайний — усе, що людина встигне зробити
  // (додати товар, оформити замовлення), лишається на пристрої й переживає перезавантаження
  // сторінки; попап у Dashboard (GuestRegisterNag) далі нагадує "закріпити" акаунт контактом+
  // паролем (POST /complete-registration), не втрачаючи вже зроблене.
  useEffect(() => {
    if (session || resetToken || inviteToken || showAuthScreen) return;
    captureAdsClickIds();
    // Короткий таймаут (не 180с, як у звичайного api()) — це перший екран, який людина взагалі
    // бачить: підвисле з'єднання тут не повинно тримати білий екран довше кількох секунд.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/guest`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(getAdsClickData()),
          signal: controller.signal,
        });
        // .catch(() => ({})) — той самий захист, що й у api() вище: якщо бекенд узагалі
        // недоступний (наприклад, лежить), відповідь може прийти без валідного JSON-тіла
        // взагалі, і сирий текст парсера ("Unexpected end of JSON input") показувався б
        // людині замість зрозумілого повідомлення (живо перевірено з вимкненим бекендом).
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Не вдалось з'єднатись із сервером.");
        // Жодного client-side fbq/ttq тут (власник 2026-09-14, скасовує рішення 2026-09-13) —
        // бекенд (routes/auth.js POST /guest) більше НЕ рахує сам факт заходу на сайт як
        // CompleteRegistration, тому й pixelEventId тут уже не приходить. Реальна подія
        // тепер стріляє нижче, коли гість справді щось робить: submitGuestRegistration
        // (реєстрація), submitGuestSoftContact (лиши контакт, server-side CAPI), або перший
        // товар/замовлення (products.js/orders.js на бекенді).
        finishAuth(data.token, data.business, null);
      } catch (e) {
        // Мережа лягла, таймаут чи rate-limit (спільний IP, забагато спроб за годину) —
        // фолбек на звичайний екран логіну/реєстрації замість білого екрана без пояснення.
        setAuthScreenReason(e.name === "AbortError" ? "Не вдалось з'єднатись. Спробуй ще раз." : e.message || "Помилка");
      } finally {
        clearTimeout(timeoutId);
      }
    })();
  }, [session, resetToken, inviteToken, showAuthScreen]);

  // Коли мову міняють у "Налаштуваннях", тримаємо кешований business (localStorage +
  // сесія) в курсі, щоб після перезавантаження сторінки не відкотилось на стару мову.
  const handleLangChange = (next) => {
    setSession((s) => {
      if (!s) return s;
      const business = { ...s.business, language: next };
      localStorage.setItem(BUSINESS_KEY, JSON.stringify(business));
      return { ...s, business };
    });
  };

  // Той самий підхід для решти полів business (назва/пошта/aiProvider), які можна
  // змінити в "Налаштуваннях" — тримає localStorage-кеш і сесію в курсі без релогіну.
  const handleBusinessUpdate = (patch) => {
    setSession((s) => {
      if (!s) return s;
      const business = { ...s.business, ...patch };
      localStorage.setItem(BUSINESS_KEY, JSON.stringify(business));
      return { ...s, business };
    });
  };

  return (
    <LangProvider initialLang={session?.business?.language} onChange={handleLangChange}>
      <LangSync language={session?.business?.language} />
      {resetToken && !session ? (
        <ResetPasswordScreen resetToken={resetToken} onDone={finishAuth} />
      ) : inviteToken && !session ? (
        <AcceptInviteScreen inviteToken={inviteToken} onDone={finishAuth} />
      ) : !session && showAuthScreen ? (
        <LoginScreen onAuth={finishAuth} initialError={guestBootError} />
      ) : !session ? (
        // Триває тихий гостьовий бутстреп (ефект вище) — за нормальних умов на екрані частки
        // секунди, до форми логіну людина взагалі не повинна встигнути придивитись.
        <GuestBootScreen />
      ) : (
        <DashboardBoundary>
        <Dashboard
          business={session.business}
          member={session.member}
          onBusinessUpdate={handleBusinessUpdate}
          onSwitchBusiness={finishAuth}
          onLogout={() => {
            clearSession();
            setSession(null);
          }}
          // "Увійти в інший акаунт" з гостьового попапу (GuestRegisterNag) — для тих, хто вже
          // МАЄ реальний акаунт на цьому пристрої/браузері (новий девайс, приватне вікно,
          // очищена localStorage), а не хоче закріплювати щойно заведений гостьовий.
          // Покинутий гостьовий бізнес лишається в БД до нічного cron-очищення (14 днів,
          // stanok-backend index.js) — не критично, він порожній.
          onRequestLogin={() => {
            clearSession();
            setSession(null);
            setAuthScreenReason("manual");
          }}
        />
        </DashboardBoundary>
      )}
    </LangProvider>
  );
}
