// Екрани поза Dashboard: вхід/реєстрація, підтвердження Telegram, скидання пароля,
// прийняття запрошення менеджера.
import { useState, useEffect } from "react";
import { useLang } from "./i18n.jsx";
import { API_BASE } from "./lib/api.js";
import { captureAdsClickIds, getAdsClickData } from "./lib/adsClick.js";
import { KeycapLogo } from "./components/logos.jsx";
import { PasswordInput } from "./components/PasswordInput.jsx";

export function LoginScreen({ onAuth, initialError }) {
  const { t } = useLang();
  // Дефолт — "register": більшість, хто відкриває цей екран (особливо з реклами), ще не мають
  // акаунту — форма входу першою відсіювала їх ще на старті (власник помітив 2026-09-13, що
  // "входять дуже мало" саме тому).
  const [mode, setMode] = useState("register"); // "login" | "register" | "forgot"
  const [name, setName] = useState("");
  // "contact" — email, телефон або "@telegram_юзернейм" одним полем (бекенд сам розпізнає
  // формат, lib/contact.js classifyContact) — не окремі поля для кожного типу: email
  // залишається слабким каналом в Україні (низька відкриваність, багато спаму), тож власник
  // може зареєструватись і телефоном/Telegram теж (обговорено з власником 2026-08-24).
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  // initialError — гостьовий вхід (App(), автобутстреп) не вдався (мережа/rate-limit), і людину
  // мовчки перекинуло сюди, на класичну форму. Без цього тут був би просто порожній екран без
  // жодного натяку, чому раптом видно форму замість звичного одразу-в-CRM.
  const [error, setError] = useState(initialError || null);
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  // 2FA (Налаштування → Безпека): логін власника з увімкненим 2FA повертає { twoFaRequired:
  // true } замість токена — форма перемикається на другий крок і шле той самий contact/password
  // разом з кодом з автентифікатора.
  const [twoFaRequired, setTwoFaRequired] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  // Реєстрація через Telegram: акаунт створюється одразу, але бот НЕ може писати юзернейму,
  // поки власник сам не натисне Start за посиланням (обмеження самого Telegram) — тримаємо
  // pending-результат тут і показуємо окремий крок підтвердження ПЕРЕД тим, як пустити в CRM
  // (onAuth), а не мовчки лишати непідтвердженим без жодного пояснення.
  const [pendingAuth, setPendingAuth] = useState(null); // { token, business, member, telegramLinkUrl }

  // Раз при заході на екран логіну/реєстрації — ловимо fbclid/ttclid з URL, поки вони ще там
  // (captureAdsClickIds вище).
  useEffect(() => {
    captureAdsClickIds();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === "forgot") {
        const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contact }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t("Помилка"));
        setNotice(t("Якщо цей контакт зареєстрований — на нього надіслано посилання для скидання пароля."));
        return;
      }

      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { contact, password, ...(twoFaRequired ? { totpCode } : {}) }
          : { name, contact, password, ...getAdsClickData() };
      const res = await fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка"));
      if (mode === "register" && data.pixelEventId) {
        // Client-side дублює server-side подію (routes/auth.js) з ТИМ САМИМ event id — Meta/
        // TikTok дедуплікують дві копії за ним, а не рахують реєстрацію двічі. fbq/ttq — з
        // Meta Pixel/TikTok Pixel base-скриптів (index.html), можуть бути відсутні, якщо
        // піксель ще не підключено (VITE_META_PIXEL_ID/VITE_TIKTOK_PIXEL_ID не задані) або
        // заблоковано adblock'ом — тому лише опційний виклик, ніколи не блокує реєстрацію.
        try {
          window.fbq?.("track", "CompleteRegistration", { value: 30, currency: "UAH" }, { eventID: data.pixelEventId });
          window.ttq?.track("CompleteRegistration", { value: 30, currency: "UAH" }, { event_id: data.pixelEventId });
        } catch {
          // ignore — трекінг ніколи не повинен зламати реєстрацію
        }
      }
      if (data.twoFaRequired) {
        setTwoFaRequired(true);
        return;
      }
      if (data.telegramLinkUrl) {
        setPendingAuth(data);
        return;
      }
      onAuth(data.token, data.business, data.member || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (pendingAuth) {
    return (
      <TelegramConfirmScreen
        telegramLinkUrl={pendingAuth.telegramLinkUrl}
        onContinue={() => onAuth(pendingAuth.token, pendingAuth.business, pendingAuth.member || null)}
      />
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0C0E0B",
        fontFamily: "'Onest', sans-serif",
      }}
    >
      <style>{`
        /* Onest підвантажується через <link> в index.html — той самий шрифт, що й у
           Dashboard, окремий @import тут більше не потрібен. button за умовчанням браузера
           НЕ успадковує font-family від батьків — без цього .login-btn тихо падав на
           системний шрифт, хоча CSS нижче й виглядав "готовим". */
        button, input, select, textarea { font-family: inherit; }
        .login-input, .login-btn { box-sizing: border-box; }
        .login-input {
          width: 100%;
          padding: 10px 12px;
          margin-bottom: 10px;
          background: #1B1F16;
          border: 1px solid #262B20;
          border-radius: 8px;
          color: #ECEEE6;
          font-family: 'Onest', sans-serif;
          font-size: 13.5px;
          outline: none;
        }
        .login-input:focus { border-color: #E3A542; }
        /* iOS Safari сам масштабує сторінку при фокусі на полі з font-size < 16px */
        @media (max-width: 768px) { .login-input { font-size: 16px; } }
        .login-btn {
          width: 100%;
          padding: 10px;
          background: #E3A542;
          color: #0C0E0B;
          border: none;
          border-radius: 8px;
          font-family: 'Onest', sans-serif;
          font-weight: 600;
          font-size: 13.5px;
          cursor: pointer;
          margin-top: 4px;
        }
        .login-btn:disabled { opacity: 0.6; cursor: default; }
        .login-switch { color: #868C7C; font-size: 12.5px; text-align: center; margin-top: 14px; cursor: pointer; }
        .login-switch span { color: #E3A542; }
      `}</style>
      <form
        onSubmit={submit}
        style={{
          width: 340,
          background: "#14170F",
          border: "1px solid #262B20",
          borderRadius: 14,
          padding: 28,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 4 }}>
          <KeycapLogo size={30} />
          <div
            style={{
              fontFamily: "'Onest', sans-serif",
              fontSize: 20,
              fontWeight: 700,
              color: "#ECEEE6",
            }}
          >
            Wardrobe CRM
          </div>
        </div>
        <div style={{ fontSize: 12.5, color: "#868C7C", marginBottom: 18, textAlign: "center" }}>
          {twoFaRequired && t("Введи код з застосунку-автентифікатора")}
          {!twoFaRequired && mode === "login" && t("Увійти у свій бізнес-акаунт")}
          {!twoFaRequired && mode === "register" && t("Зареєструвати новий бізнес")}
          {!twoFaRequired && mode === "forgot" && t("Введи email, телефон або Telegram — надішлемо посилання для скидання пароля")}
        </div>

        {twoFaRequired ? (
          <input
            className="login-input"
            inputMode="numeric"
            placeholder={t("Код з 6 цифр")}
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            autoFocus
            required
          />
        ) : (
          <>
            {mode === "register" && (
              <input
                className="login-input"
                placeholder={t("Назва бізнесу")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <input
              className="login-input"
              type="text"
              placeholder={t("Email, телефон або Telegram (@юзернейм)")}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
            />
            {mode !== "forgot" && (
              <PasswordInput
                className="login-input"
                style={{ marginBottom: 10 }}
                placeholder={t("Пароль")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            )}
          </>
        )}

        {error && (
          <div style={{ color: "#E5646B", fontSize: 12, marginBottom: 10 }}>{error}</div>
        )}
        {notice && (
          <div style={{ color: "#6FCF7B", fontSize: 12, marginBottom: 10 }}>{notice}</div>
        )}

        <button className="login-btn" type="submit" disabled={submitting}>
          {submitting
            ? t("Зачекай…")
            : twoFaRequired
            ? t("Підтвердити")
            : mode === "login"
            ? t("Увійти")
            : mode === "register"
            ? t("Зареєструватись")
            : t("Надіслати лист")}
        </button>

        {twoFaRequired ? (
          <div className="login-switch" onClick={() => { setTwoFaRequired(false); setTotpCode(""); setError(null); }}>
            <span>{t("← Назад")}</span>
          </div>
        ) : (
          <>
            {mode === "login" && (
              <div className="login-switch" onClick={() => { setMode("forgot"); setError(null); setNotice(null); }}>
                {t("Забув(-ла) пароль?")} <span>{t("Скинути")}</span>
              </div>
            )}

            <div
              className="login-switch"
              onClick={() => {
                setMode(mode === "register" ? "login" : mode === "forgot" ? "login" : "register");
                setError(null);
                setNotice(null);
              }}
            >
              {mode === "login" && (<>{t("Немає акаунту?")} <span>{t("Зареєструватись")}</span></>)}
              {mode === "register" && (<>{t("Вже є акаунт?")} <span>{t("Увійти")}</span></>)}
              {mode === "forgot" && (<>{t("Згадав(-ла) пароль?")} <span>{t("Увійти")}</span></>)}
            </div>
          </>
        )}
      </form>
    </div>
  );
}

// Крок після реєстрації через Telegram — акаунт уже створено (onContinue пускає в CRM у
// будь-якому разі), але бот не може писати юзернейму, поки власник сам не натисне Start
// (обмеження самого Telegram, не наше). Без підтвердження просто немає куди слати код
// відновлення пароля пізніше — тому явний окремий крок, а не мовчазний фон.
export function TelegramConfirmScreen({ telegramLinkUrl, onContinue }) {
  const { t } = useLang();
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0C0E0B",
        fontFamily: "'Onest', sans-serif",
      }}
    >
      <div
        style={{
          width: 340,
          background: "#14170F",
          border: "1px solid #262B20",
          borderRadius: 14,
          padding: 28,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 30, marginBottom: 10 }}>✈️</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#ECEEE6", marginBottom: 8 }}>
          {t("Підтверди Telegram")}
        </div>
        <div style={{ fontSize: 12.5, color: "#868C7C", marginBottom: 18, lineHeight: 1.5 }}>
          {t("Натисни Start у боті — без цього кроку ми не зможемо надіслати тобі код відновлення пароля, якщо він знадобиться (так влаштований сам Telegram).")}
        </div>
        {/* Не покладаємось на .login-btn/.login-switch (CSS з <style> усередині LoginScreen) —
            цей екран рендериться ЗАМІСТЬ форми логіну (early return у LoginScreen), тож той
            <style>-тег на цей момент вже прибраний з DOM разом з рештою дерева форми. */}
        {telegramLinkUrl ? (
          <a
            href={telegramLinkUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "block",
              width: "100%",
              padding: 10,
              background: "#E3A542",
              color: "#0C0E0B",
              borderRadius: 8,
              fontFamily: "'Onest', sans-serif",
              fontWeight: 600,
              fontSize: 13.5,
              textDecoration: "none",
              textAlign: "center",
              boxSizing: "border-box",
              marginBottom: 10,
            }}
          >
            {t("Відкрити бота і підтвердити")}
          </a>
        ) : (
          <div style={{ fontSize: 12, color: "#E5646B", marginBottom: 10 }}>
            {t("Бот платформи зараз недоступний — можна пропустити цей крок і підтвердити пізніше в Налаштуваннях.")}
          </div>
        )}
        <div
          style={{ color: "#868C7C", fontSize: 12.5, textAlign: "center", marginTop: 6, cursor: "pointer" }}
          onClick={onContinue}
        >
          <span style={{ color: "#E3A542" }}>{t("Пропустити й продовжити")}</span>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordScreen({ resetToken, onDone }) {
  const { t } = useLang();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка"));
      onDone(data.token, data.business);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0C0E0B",
        fontFamily: "'Onest', sans-serif",
      }}
    >
      <style>{`
        button, input, select, textarea { font-family: inherit; }
        .login-input, .login-btn { box-sizing: border-box; }
        .login-input { width: 100%; padding: 10px 12px; margin-bottom: 10px; background: #1B1F16; border: 1px solid #262B20; border-radius: 8px; color: #ECEEE6; font-family: 'Onest', sans-serif; font-size: 13.5px; outline: none; }
        @media (max-width: 768px) { .login-input { font-size: 16px; } }
        .login-input:focus { border-color: #E3A542; }
        .login-btn { width: 100%; padding: 10px; background: #E3A542; color: #0C0E0B; border: none; border-radius: 8px; font-family: 'Onest', sans-serif; font-weight: 600; font-size: 13.5px; cursor: pointer; margin-top: 4px; }
        .login-btn:disabled { opacity: 0.6; cursor: default; }
      `}</style>
      <form
        onSubmit={submit}
        style={{ width: 340, background: "#14170F", border: "1px solid #262B20", borderRadius: 14, padding: 28 }}
      >
        <div style={{ fontFamily: "'Onest', sans-serif", fontSize: 20, fontWeight: 700, color: "#ECEEE6", marginBottom: 4 }}>
          {t("Новий пароль")}
        </div>
        <div style={{ fontSize: 12.5, color: "#868C7C", marginBottom: 18 }}>
          {t("Встанови новий пароль для входу")}
        </div>
        <PasswordInput
          className="login-input"
          style={{ marginBottom: 10 }}
          placeholder={t("Новий пароль")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <div style={{ color: "#E5646B", fontSize: 12, marginBottom: 10 }}>{error}</div>}
        <button className="login-btn" type="submit" disabled={submitting}>
          {submitting ? t("Зачекай…") : t("Зберегти пароль")}
        </button>
      </form>
    </div>
  );
}

// Екран прийняття запрошення менеджера (посилання з листа: ?inviteToken=...) —
// встановлює ім'я й пароль, після чого одразу заходить у той самий бізнес з дозволами,
// які визначив власник під час запрошення.
export function AcceptInviteScreen({ inviteToken, onDone }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/members/accept-invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: inviteToken, name, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка"));
      onDone(data.token, data.business, data.member);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0C0E0B",
        fontFamily: "'Onest', sans-serif",
      }}
    >
      <style>{`
        button, input, select, textarea { font-family: inherit; }
        .login-input, .login-btn { box-sizing: border-box; }
        .login-input { width: 100%; padding: 10px 12px; margin-bottom: 10px; background: #1B1F16; border: 1px solid #262B20; border-radius: 8px; color: #ECEEE6; font-family: 'Onest', sans-serif; font-size: 13.5px; outline: none; }
        @media (max-width: 768px) { .login-input { font-size: 16px; } }
        .login-input:focus { border-color: #E3A542; }
        .login-btn { width: 100%; padding: 10px; background: #E3A542; color: #0C0E0B; border: none; border-radius: 8px; font-family: 'Onest', sans-serif; font-weight: 600; font-size: 13.5px; cursor: pointer; margin-top: 4px; }
        .login-btn:disabled { opacity: 0.6; cursor: default; }
      `}</style>
      <form
        onSubmit={submit}
        style={{ width: 340, background: "#14170F", border: "1px solid #262B20", borderRadius: 14, padding: 28 }}
      >
        <div style={{ fontFamily: "'Onest', sans-serif", fontSize: 20, fontWeight: 700, color: "#ECEEE6", marginBottom: 4 }}>
          {t("Запрошення до команди")}
        </div>
        <div style={{ fontSize: 12.5, color: "#868C7C", marginBottom: 18 }}>
          {t("Встанови ім'я та пароль, щоб почати роботу")}
        </div>
        <input
          className="login-input"
          placeholder={t("Твоє ім'я")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <PasswordInput
          className="login-input"
          style={{ marginBottom: 10 }}
          placeholder={t("Пароль")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <div style={{ color: "#E5646B", fontSize: 12, marginBottom: 10 }}>{error}</div>}
        <button className="login-btn" type="submit" disabled={submitting}>
          {submitting ? t("Зачекай…") : t("Приєднатись")}
        </button>
      </form>
    </div>
  );
}
