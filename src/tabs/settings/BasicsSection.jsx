import { KeyRound, Languages, Send } from "lucide-react";
import { PasswordInput } from "../../components/PasswordInput.jsx";
import { LANG_LABELS, LANGS } from "../../i18n.jsx";

// Зміна пароля, відділення відправки Нової Пошти, мова інтерфейсу.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function BasicsSection({
  currentPassword, integrations, isMember, lang, newPassword, passwordError, passwordNotice, passwordSaving,
  saveLanguage, saveMemberPassword, savePassword, savingLang, setCurrentPassword, setNewPassword, setNpCityResults,
  setNpWarehouseResults, setSenderForm, setSenderSetupOpen, setSenderWarehouseType, setTab, t,
}) {
  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <KeyRound size={15} /> {t("Зміна пароля")}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 10 }}>
          <div>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
              {t("Поточний пароль")}
            </label>
            <PasswordInput
              className="cost-input"
              style={{ marginTop: 4 }}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
              {t("Новий пароль")}
            </label>
            <PasswordInput
              className="cost-input"
              style={{ marginTop: 4 }}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: passwordSaving || !currentPassword || !newPassword ? 0.5 : 1,
              pointerEvents: passwordSaving || !currentPassword || !newPassword ? "none" : "auto",
            }}
            onClick={() => (isMember ? saveMemberPassword() : savePassword())}
          >
            {passwordSaving ? t("Зберігаю…") : t("Змінити пароль")}
          </div>
          {passwordNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{passwordNotice}</span>}
          {passwordError && <span style={{ fontSize: 12, color: "var(--red)" }}>{passwordError}</span>}
        </div>
      </div>

      {!isMember && (() => {
        const npIntegration = integrations.find((i) => i.type === "novaposhta");
        return (
          <div className="panel">
            <div className="panel-head">
              <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Send size={15} /> {t("Відділення відправки")}
              </div>
            </div>
            <p className="panel-note" style={{ marginBottom: 12 }}>
              {npIntegration?.connected
                ? npIntegration.senderWarehouseDescription
                  ? t("Відправка: {{warehouse}}", { warehouse: npIntegration.senderWarehouseDescription })
                  : t("Підключено · відділення відправки не вказане")
                : t("Нова Пошта не підключена")}
            </p>
            <div
              className="nav-item"
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: npIntegration?.connected ? 1 : 0.5,
                pointerEvents: npIntegration?.connected ? "auto" : "none",
              }}
              onClick={() => {
                setTab("integrations");
                setSenderSetupOpen(true);
                setNpCityResults([]);
                setNpWarehouseResults([]);
                setSenderWarehouseType(null);
                setSenderForm({
                  cityQuery: npIntegration?.senderCityName || "",
                  cityRef: "",
                  cityName: "",
                  warehouseQuery: "",
                  warehouseRef: "",
                  warehouseDescription: "",
                });
              }}
            >
              {npIntegration?.senderWarehouseDescription ? t("Змінити відділення") : t("Налаштувати відправку")}
            </div>
          </div>
        );
      })()}

      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Languages size={15} /> {t("Мова інтерфейсу")}
          </div>
          {savingLang && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {LANGS.map((code) => (
            <div
              key={code}
              className={`nav-item ${lang === code ? "active" : ""}`}
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: savingLang ? 0.5 : 1,
                pointerEvents: savingLang ? "none" : "auto",
              }}
              onClick={() => saveLanguage(code)}
            >
              {LANG_LABELS[code]}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
