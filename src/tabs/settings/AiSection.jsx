import { KeyRound, Sparkles } from "lucide-react";

// Вибір моделі ШІ та «Дані для ШІ» (опис бізнесу для підказок).
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function AiSection({
  aiBusinessInfo, aiProvider, businessInfoNotice, connectedTypes, isMember, saveAiProvider, saveBusinessInfo,
  savingAiProvider, savingBusinessInfo, setAiBusinessInfo, setShowAiProviderInfo, setTab, showAiProviderInfo, t,
}) {
  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Sparkles size={15} /> Jarvis
            {!isMember && (
              <button
                className={`info-btn ${showAiProviderInfo ? "active" : ""}`}
                title={t("Про моделі")}
                onClick={() => setShowAiProviderInfo((v) => !v)}
              >
                i
              </button>
            )}
          </div>
          {savingAiProvider && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>

        {!isMember && showAiProviderInfo && (
          <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
            {t(
              "Цей вибір застосовується до автоматичної перевірки тегів у чатах із дроперами. Jarvis використовує Claude, DUM-E — Groq або Mistral."
            )}
          </p>
        )}

        {!isMember && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <div
              className={`nav-item ${aiProvider === "groq" ? "active" : ""}`}
              style={{
                display: "inline-flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 1,
                border: "1px solid var(--border)",
                opacity: savingAiProvider ? 0.5 : 1,
                pointerEvents: savingAiProvider ? "none" : "auto",
              }}
              onClick={() => saveAiProvider("groq")}
            >
              <span>DUM-E</span>
              <span style={{ fontSize: 10.5, color: "var(--text-faint)", fontWeight: 400 }}>{t("за замовчуванням")}</span>
            </div>
            <div
              className={`nav-item ${aiProvider === "claude" ? "active" : ""}`}
              style={{
                display: "inline-flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 1,
                border: "1px solid var(--border)",
                opacity: savingAiProvider ? 0.5 : 1,
                pointerEvents: savingAiProvider ? "none" : "auto",
              }}
              onClick={() => saveAiProvider("claude")}
            >
              <span>Jarvis</span>
              <span style={{ fontSize: 10.5, color: "var(--text-faint)", fontWeight: 400 }}>{t("потребує ключа Anthropic")}</span>
            </div>
          </div>
        )}

        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {connectedTypes.has("anthropic")
            ? t("Jarvis використовує твій ключ Anthropic.")
            : t("Підключи ключ Anthropic для Claude. За відсутності ключа ШІ-функції використовують DUM-E (Groq або Mistral).")}
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 1,
              border: "1px solid var(--border)",
            }}
            onClick={() => setTab("integrations")}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <KeyRound size={13} /> {connectedTypes.has("anthropic") ? t("Керувати ключем") : t("Підключити свій ключ Claude")}
            </span>
            <span style={{ fontSize: 10.5, color: "var(--text-faint)", fontWeight: 400 }}>{t("Інтеграції → Claude (Jarvis)")}</span>
          </div>
        </div>
      </div>

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Sparkles size={15} /> {t("Дані для ШІ")}
          </div>
          {savingBusinessInfo && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t(
            "Стосується автопілота (перемикачі «Автопілот» у Чатах — і для клієнтів, і для дроперів) та Jarvis. Ціни, дроп-ціни й манеру спілкування ШІ бере напряму з CRM (товари, реальна переписка) — це вказувати не треба. Тут — лише те, чого ШІ сам не бачить: реквізити рахунку ФОП для повної передоплати, чи працюєш по передоплаті (і скільки %) чи по накладеному платежу, та інші умови, які варто озвучувати клієнтам чи дроперам."
          )}
        </p>
        <textarea
          className="cost-input"
          style={{ width: "100%", minHeight: 110, padding: 10, resize: "vertical", fontFamily: "inherit" }}
          placeholder={t("Напр.: Передоплата 30% на карту ФОП 0000 0000 0000 0000 (Ім'я Прізвище), решта — накладеним платежем. Реквізити для повної передоплати: ФОП Прізвище Ім'я, IBAN UA... Спілкуємось коротко, по-діловому.")}
          value={aiBusinessInfo}
          onChange={(e) => setAiBusinessInfo(e.target.value)}
          maxLength={4000}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: savingBusinessInfo ? 0.5 : 1,
              pointerEvents: savingBusinessInfo ? "none" : "auto",
            }}
            onClick={saveBusinessInfo}
          >
            {t("Зберегти")}
          </div>
          {businessInfoNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{businessInfoNotice}</span>}
        </div>
      </div>
      )}
    </>
  );
}
