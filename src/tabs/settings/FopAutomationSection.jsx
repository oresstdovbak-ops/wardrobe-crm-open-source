import { Sparkles, Wallet } from "lucide-react";

// ФОП і податок; перемикачі автоматизації (аналіз дозамовлень тощо).
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function FopAutomationSection({
  aiNudgeEnabled, automationNotice, fopEnabled, fopEsvMonthly, fopFixedTaxMonthly, fopGroup, fopNotice, fopTaxRate,
  isMember, reorderAnalysisEnabled, reorderLeadDays, reorderWindowDays, saveFopGroup, saveFopTaxValue,
  saveReorderLeadDays, savingAutomation, savingFop, serviceStuffEnabled, setAiNudgeEnabled, setFopEsvMonthly,
  setFopFixedTaxMonthly, setFopTaxRate, setReorderAnalysisEnabled, setReorderLeadDays, setReorderWindowDays,
  setServiceStuffEnabled, t, toggleAutomationSetting, toggleFop,
}) {
  return (
    <>
      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Wallet size={15} /> {t("ФОП і податок")}
          </div>
          {savingFop && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t(
            "Не обов'язково — лиши вимкненим, якщо не ФОП. Якщо зареєстрований(а) як ФОП, обери групу: податок порахується автоматично й додасться окремою витратою в «Огляді»."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap", alignItems: "center" }}>
          <select
            className="cost-input"
            style={{ width: "auto" }}
            value={fopGroup}
            onChange={(e) => saveFopGroup(e.target.value)}
            disabled={savingFop}
          >
            <option value="2">{t("2 група")}</option>
            <option value="3">{t("3 група")}</option>
          </select>
          <div
            className={`nav-item ${fopEnabled ? "active" : ""}`}
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: savingFop ? 0.5 : 1,
              pointerEvents: savingFop ? "none" : "auto",
            }}
            onClick={() => toggleFop(!fopEnabled)}
          >
            {fopEnabled ? t("Увімкнено") : t("Вимкнено")}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{t("ЄСВ, грн/міс (обов'язково для обох груп):")}</span>
          <input
            className="cost-input"
            type="number"
            style={{ width: 110 }}
            value={fopEsvMonthly}
            onChange={(e) => setFopEsvMonthly(e.target.value)}
            placeholder="0"
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {fopGroup === "2" ? (
            <>
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{t("Фіксований єдиний податок, грн/міс:")}</span>
              <input
                className="cost-input"
                type="number"
                style={{ width: 110 }}
                value={fopFixedTaxMonthly}
                onChange={(e) => setFopFixedTaxMonthly(e.target.value)}
                placeholder="0"
              />
            </>
          ) : (
            <>
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{t("Єдиний податок, % від доходу:")}</span>
              <input
                className="cost-input"
                type="number"
                style={{ width: 80 }}
                value={fopTaxRate}
                onChange={(e) => setFopTaxRate(e.target.value)}
              />
              <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>{t("(5% без ПДВ, 3% з ПДВ)")}</span>
            </>
          )}
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={saveFopTaxValue}
          >
            {t("Зберегти")}
          </div>
          {fopNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{fopNotice}</span>}
        </div>
      </div>
      )}

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Sparkles size={15} /> {t("Автоматизація")}
          </div>
          {savingAutomation && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>

        <div style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t("М'які нагадування завислим лідам")}</div>
              <p className="panel-note" style={{ margin: "3px 0 0", lineHeight: 1.5 }}>
                {t(
                  "Якщо клієнт сказав «ще подумаю» чи забронював на далеку дату — ШІ сам, у стилі власника, ненав'язливо нагадає про себе пізніше. Реальні повідомлення реальним клієнтам, тому лишай вимкненим, якщо не впевнений(-а)."
                )}
              </p>
            </div>
            <div
              className={`nav-item ${aiNudgeEnabled ? "active" : ""}`}
              style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0 }}
              onClick={() => toggleAutomationSetting("aiNudgeEnabled", !aiNudgeEnabled, setAiNudgeEnabled)}
            >
              {aiNudgeEnabled ? t("Увімкнено") : t("Вимкнено")}
            </div>
          </div>
        </div>

        <div style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t("Аналіз перезамовлення (вкладки «Товари» і «Матеріали»)")}</div>
              <p className="panel-note" style={{ margin: "3px 0 0", lineHeight: 1.5 }}>
                {t("Не голий залишок, а швидкість продажу/витрати конкретного товару чи матеріалу — і скільки днів лишилось з урахуванням часу доставки.")}
              </p>
            </div>
            <div
              className={`nav-item ${reorderAnalysisEnabled ? "active" : ""}`}
              style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0 }}
              onClick={() => toggleAutomationSetting("reorderAnalysisEnabled", !reorderAnalysisEnabled, setReorderAnalysisEnabled)}
            >
              {reorderAnalysisEnabled ? t("Увімкнено") : t("Вимкнено")}
            </div>
          </div>
          {reorderAnalysisEnabled && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{t("Час доставки постачальника, днів:")}</span>
              <input
                className="cost-input"
                type="number"
                style={{ width: 70 }}
                value={reorderLeadDays}
                onChange={(e) => setReorderLeadDays(e.target.value)}
              />
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{t("Рахувати статистику за, днів:")}</span>
              <input
                className="cost-input"
                type="number"
                style={{ width: 70 }}
                value={reorderWindowDays}
                onChange={(e) => setReorderWindowDays(e.target.value)}
              />
              <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={saveReorderLeadDays}>
                {t("Зберегти")}
              </div>
              {automationNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{automationNotice}</span>}
            </div>
          )}
          <p className="panel-note" style={{ marginTop: 6 }}>
            {t("Якщо продажі останнім часом пришвидшились — аналіз сам орієнтується на свіжішу швидкість, а не розмиває це довгим середнім.")}
          </p>
        </div>

        <div style={{ padding: "10px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t("Облік подарунків/матеріалів (вкладка «Товари»)")}</div>
              <p className="panel-note" style={{ margin: "3px 0 0", lineHeight: 1.5 }}>
                {t("Окрема сторінка для коробок, чохлів-подарунків, стікерів тощо — не змішується з основним каталогом товарів.")}
              </p>
            </div>
            <div
              className={`nav-item ${serviceStuffEnabled ? "active" : ""}`}
              style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0 }}
              onClick={() => toggleAutomationSetting("serviceStuffEnabled", !serviceStuffEnabled, setServiceStuffEnabled)}
            >
              {serviceStuffEnabled ? t("Увімкнено") : t("Вимкнено")}
            </div>
          </div>
        </div>
      </div>
      )}
    </>
  );
}
