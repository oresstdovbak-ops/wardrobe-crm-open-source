import { KeyRound, LogOut, User } from "lucide-react";
import { KeycapLogo } from "../../components/logos.jsx";
import { BILLING_UI_ENABLED } from "../../lib/config.js";

// Акаунт (вихід), підписка, профіль бізнесу і прив'язка Telegram для входу.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function AccountSection({
  askConfirm, billing, billingBusy, billingError, business, clearJarvisChat, connectTelegramAuth, handleLogoUpload,
  isMember, onLogout, payForSubscription, profileEmail, profileError, profileName, profileNotice, profilePhone,
  profileSaving, saveLogoUrl, saveProfile, savingLogo, setProfileEmail, setProfileName, setProfilePhone, t,
  telegramLinkError, telegramLinking, telegramLinkUrl,
}) {
  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <User size={15} /> {t("Акаунт")}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{business?.name}</span>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--red)", color: "var(--red)" }}
            onClick={() =>
              askConfirm(t("Точно вийти з акаунту?"), async () => {
                await clearJarvisChat({ silent: true });
                onLogout();
              })
            }
          >
            <LogOut size={13} style={{ marginRight: 5 }} /> {t("Вийти")}
          </div>
        </div>
      </div>

      {BILLING_UI_ENABLED && !isMember && billing && (
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <KeyRound size={15} /> {t("Підписка")}
            </div>
            <span style={{ fontSize: 12, color: billing.subscriptionActive ? "var(--green)" : "var(--text-faint)" }}>
              {billing.subscriptionActive
                ? t("Активна")
                : billing.trialEndsAt
                ? t("Безкоштовний період")
                : t("Без обмежень")}
            </span>
          </div>
          <p className="panel-note" style={{ marginBottom: 10, lineHeight: 1.5 }}>
            {billing.subscriptionActive
              ? t("Підписка активна — {{price}} грн/міс, наступне списання: {{date}}.", {
                  price: billing.priceUah,
                  date: billing.subscriptionRenewsAt ? new Date(billing.subscriptionRenewsAt).toLocaleDateString() : "—",
                })
              : billing.trialEndsAt
              ? t("Безкоштовно до {{date}} ({{d}} дн. лишилось). Далі — {{price}} грн/міс.", {
                  date: new Date(billing.trialEndsAt).toLocaleDateString(),
                  d: billing.daysLeft,
                  price: billing.priceUah,
                })
              : t("Цей акаунт не має обмеження за датою — підписка не обов'язкова.")}
          </p>
          {!billing.subscriptionActive && (
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: billingBusy ? 0.5 : 1, pointerEvents: billingBusy ? "none" : "auto" }}
              onClick={payForSubscription}
            >
              {billingBusy ? t("Переходжу до оплати…") : t("Підключити підписку {{price}} грн/міс", { price: billing.priceUah })}
            </div>
          )}
          {billingError && <p style={{ fontSize: 12, color: "var(--red)", marginTop: 8 }}>{billingError}</p>}
        </div>
      )}

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <User size={15} /> {t("Профіль бізнесу")}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
          {business?.logoUrl ? (
            <img
              src={business.logoUrl}
              alt=""
              style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
            />
          ) : (
            <div style={{ flexShrink: 0 }}>
              <KeycapLogo size={52} />
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)" }}>{t("Аватарка бізнесу")}</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <label
                className="nav-item"
                style={{
                  display: "inline-flex",
                  border: "1px solid var(--border)",
                  cursor: savingLogo ? "default" : "pointer",
                  opacity: savingLogo ? 0.5 : 1,
                  pointerEvents: savingLogo ? "none" : "auto",
                  margin: 0,
                }}
              >
                {savingLogo ? t("Завантажую…") : t("Завантажити фото")}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    handleLogoUpload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {business?.logoUrl && (
                <div
                  className="nav-item"
                  style={{
                    display: "inline-flex",
                    border: "1px solid var(--border)",
                    opacity: savingLogo ? 0.5 : 1,
                    pointerEvents: savingLogo ? "none" : "auto",
                  }}
                  onClick={() => saveLogoUrl(null)}
                >
                  {t("Прибрати")}
                </div>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 10 }}>
          <div>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
              {t("Назва бізнесу")}
            </label>
            <input
              className="cost-input"
              style={{ width: "100%", marginTop: 4 }}
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
              {t("Пошта")}
            </label>
            <input
              className="cost-input"
              type="email"
              style={{ width: "100%", marginTop: 4 }}
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
              {t("Телефон")}
            </label>
            <input
              className="cost-input"
              type="tel"
              style={{ width: "100%", marginTop: 4 }}
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="+380..."
            />
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: profileSaving ? 0.5 : 1,
              pointerEvents: profileSaving ? "none" : "auto",
            }}
            onClick={saveProfile}
          >
            {profileSaving ? t("Зберігаю…") : t("Зберегти")}
          </div>
          {profileNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{profileNotice}</span>}
          {profileError && <span style={{ fontSize: 12, color: "var(--red)" }}>{profileError}</span>}
        </div>
        {/* Telegram — канал відновлення пароля НАДІЙНІШИЙ за email в Україні (обговорено
            з власником 2026-08-24): показуємо статус і кнопку прив'язки тут же, а не
            ховаємо в окремій вкладці "Інтеграції" — це про сам ВХІД в акаунт, не про
            джерело переписки з клієнтами. */}
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, color: "var(--text-dim)" }}>
            {business?.telegramConfirmed
              ? t("Telegram підтверджено: {{username}}", { username: business.telegramUsername ? `@${business.telegramUsername}` : "" })
              : t("Telegram не підтверджено — коди відновлення пароля йдуть на email")}
          </span>
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: telegramLinking ? 0.5 : 1,
              pointerEvents: telegramLinking ? "none" : "auto",
            }}
            onClick={connectTelegramAuth}
          >
            {telegramLinking ? t("Відкриваю…") : business?.telegramConfirmed ? t("Перепідключити Telegram") : t("Прив'язати Telegram")}
          </div>
          {telegramLinkUrl && (
            <span style={{ fontSize: 12, color: "var(--amber)" }}>
              {t("Чекаю підтвердження в Telegram…")}
            </span>
          )}
          {telegramLinkError && <span style={{ fontSize: 12, color: "var(--red)" }}>{telegramLinkError}</span>}
        </div>
      </div>
      )}
    </>
  );
}
