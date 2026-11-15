import { X } from "lucide-react";
import { KeycapLogo } from "../components/logos.jsx";
import { PasswordInput } from "../components/PasswordInput.jsx";

// Розмітка блоку GuestRegisterModal — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; GuestRegisterModal нічого не зберігає сам.
export function GuestRegisterModal({
  closeGuestModal, dismissGuestSoftNagPermanently, guestContact, guestError, guestName, guestPassword,
  guestSoftContact, guestSoftDone, guestSoftError, guestSoftMode, guestSoftSubmitting, guestSubmitting,
  hasSoftContact, onRequestLogin, setGuestContact, setGuestName, setGuestPassword, setGuestSoftContact,
  setGuestSoftMode, submitGuestRegistration, submitGuestSoftContact, t,
}) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 998, background: "rgba(12,14,11,0.75)",
        // alignItems: center, але з асиметричним відступом (знизу більше, ніж згори) —
        // не голий flex-start з 8vh згори (власник 2026-09-14 помітив, що так вікно
        // виглядає притиснутим до верху, а не по центру). Більший нижній відступ лишає
        // видимий проміжок під гостьовий банер (fixed, z-index вищий за це вікно), не
        // жертвуючи відчуттям центрованості.
        display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 20px 100px",
      }}
      onClick={closeGuestModal}
    >
      <form
        className="panel"
        style={{ maxWidth: 380, width: "100%", maxHeight: "80vh", overflowY: "auto", padding: 28, position: "relative" }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={guestSoftMode ? submitGuestSoftContact : submitGuestRegistration}
      >
        {/* .login-input/.login-btn/.login-switch — оголошені лише всередині LoginScreen
            (той самий <style> там же), тож Dashboard їх не бачить узагалі: перший варіант
            цієї модалки рендерився зовсім без стилів (голі системні інпути/кнопка) — власник
            це помітив живо 2026-09-13. Той самий блок CSS, що й у LoginScreen нижче в
            цьому ж файлі — свідома копія, той самий підхід, що вже є в
            TelegramConfirmScreen/ResetPasswordScreen (кожен окремий "екран" носить свій
            стиль сам, а не покладається на те, що хтось інший його завантажив). */}
        <style>{`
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
        <button
          type="button"
          className="icon-btn"
          title={t("Закрити")}
          onClick={closeGuestModal}
          style={{ position: "absolute", top: 10, right: 10 }}
        >
          <X size={12} />
        </button>
        <div style={{ margin: "0 auto 14px", display: "flex", justifyContent: "center" }}>
          <KeycapLogo size={28} />
        </div>
        {guestSoftDone ? (
          <>
            <h2 style={{ fontSize: 16, marginBottom: 8, textAlign: "center" }}>{t("Дякуємо!")}</h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 18, textAlign: "center" }}>
              {t("Ми зв'яжемось найближчим часом. Якщо передумаєш — завжди можна повністю зареєструватись і продовжити з того самого місця.")}
            </p>
            <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)", justifyContent: "center", width: "100%" }} onClick={closeGuestModal}>
              {t("Зрозуміло")}
            </div>
          </>
        ) : guestSoftMode ? (
          <>
            <h2 style={{ fontSize: 16, marginBottom: 8, textAlign: "center" }}>{t("Лиши контакт — зв'яжемось")}</h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 18, textAlign: "center" }}>
              {t("Фаундер CRM особисто допоможе тобі підключитись і налаштувати все під твій бізнес — безкоштовно, без черги в підтримці. Залиш контакт, і ми зв'яжемось.")}
            </p>
            <input
              className="login-input"
              type="text"
              placeholder={t("Email, телефон або Telegram (@юзернейм)")}
              value={guestSoftContact}
              onChange={(e) => setGuestSoftContact(e.target.value)}
              autoFocus
              required
            />
            {guestSoftError && <p style={{ fontSize: 12, color: "var(--red)", marginBottom: 10 }}>{guestSoftError}</p>}
            <button className="login-btn" type="submit" disabled={guestSoftSubmitting}>
              {guestSoftSubmitting ? t("Зачекай…") : t("Надіслати")}
            </button>
            {/* Не "назад до реєстрації" — власник 2026-09-14: "лиши контакт" навмисно
                розв'язаний з повною реєстрацією, тож друга кнопка просто закриває попап і
                пускає далі оглядати CRM (не бере на себе жодного кроку реєстрації).
                dismissGuestSoftNagPermanently, не closeGuestModal — явна відмова від
                пропозиції означає "не показуй це вікно взагалі більше", не "закрий на
                цей раз" (власник 2026-09-14: попап має вилізти рівно раз). */}
            <button
              type="button"
              className="login-btn"
              style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text-muted)", marginTop: 8 }}
              onClick={dismissGuestSoftNagPermanently}
            >
              {t("Перейти до огляду CRM")}
            </button>
          </>
        ) : (
          <>
            <h2 style={{ fontSize: 16, marginBottom: 8, textAlign: "center" }}>{t("Заверши реєстрацію")}</h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 18, textAlign: "center" }}>
              {t("Зараз усе, що ти тут робиш, зберігається лише на цьому пристрої. Зареєструйся — і зможеш зайти з будь-якого іншого пристрою, нічого не втративши.")}
            </p>
            <input
              className="login-input"
              placeholder={t("Назва бізнесу")}
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              required
            />
            <input
              className="login-input"
              type="text"
              placeholder={t("Email, телефон або Telegram (@юзернейм)")}
              value={guestContact}
              onChange={(e) => setGuestContact(e.target.value)}
              required
            />
            <PasswordInput
              className="login-input"
              style={{ marginBottom: 10 }}
              placeholder={t("Пароль")}
              value={guestPassword}
              onChange={(e) => setGuestPassword(e.target.value)}
              required
            />
            {guestError && <p style={{ fontSize: 12, color: "var(--red)", marginBottom: 10 }}>{guestError}</p>}
            <button className="login-btn" type="submit" disabled={guestSubmitting}>
              {guestSubmitting ? t("Зачекай…") : t("Зареєструватись")}
            </button>
            <div
              className="login-switch"
              onClick={(e) => {
                e.preventDefault();
                onRequestLogin?.();
              }}
            >
              {t("Вже маєш акаунт?")} <span>{t("Увійти")}</span>
            </div>
            {/* Легша альтернатива (власник 2026-09-13) — не готовий заводити пароль, але
                згоден лишити контакт для ручного зв'язку (POST /api/auth/leave-contact),
                видно потім у /platform-admin. Ховаємо, якщо вже лишав раніше. */}
            {!hasSoftContact && (
              <div className="login-switch" onClick={(e) => { e.preventDefault(); setGuestSoftMode(true); }}>
                {t("Не готовий реєструватись?")} <span>{t("Просто лиши контакт")}</span>
              </div>
            )}
          </>
        )}
      </form>
    </div>
  );
}
