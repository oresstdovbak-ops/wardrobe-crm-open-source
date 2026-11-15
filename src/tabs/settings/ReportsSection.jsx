import { FileUp, Users } from "lucide-react";

// Автозвіт у Excel / Google Sheets і звіт по лідах.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function ReportsSection({
  autoReportMode, autoReportNotice, autoReportPath, connectGoogleSheets, downloadLeadsReportNow, downloadReportNow,
  isMember, leadsReportDailyMode, leadsReportDays, leadsReportEnabled, leadsReportMode, leadsReportNotice,
  leadsReportPath, leadsReportPerPlatform, leadsReportPlatforms, pickAutoReportFolder, pickLeadsReportFolder,
  reportPeriod, saveAutoReportMode, saveLeadsReportMode, saveLeadsReportNow, saveLeadsReportSettings, saveReportNow,
  saveSheetsNow, savingAutoReport, savingLeadsReport, setLeadsReportDailyMode, setLeadsReportDays,
  setLeadsReportPerPlatform, setReportPeriod, syncLeadsSheetsNow, t, toggleLeadsPlatform, toggleLeadsReport,
}) {
  return (
    <>
      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <FileUp size={15} /> {t("Автозвіт у Excel")}
          </div>
          {savingAutoReport && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t(
            "Накопичувальний звіт з усіх замовлень, фінансів і статистики по місяцях — щоб за пів року чи рік мати повну картину для аналізу. Обери, куди зберігати."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <div
            className={`nav-item ${autoReportMode === "off" ? "active" : ""}`}
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={() => saveAutoReportMode("off")}
          >
            {t("Без автозбереження")}
          </div>
          <div
            className={`nav-item ${autoReportMode === "local" ? "active" : ""}`}
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={pickAutoReportFolder}
          >
            {t("Файл на комп'ютері")}
          </div>
          <div
            className={`nav-item ${autoReportMode === "sheets" ? "active" : ""}`}
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={connectGoogleSheets}
          >
            {autoReportMode === "sheets" ? t("Google Sheets — перепідключити") : t("Google Sheets")}
          </div>
        </div>
        {autoReportMode === "local" && (
          <p className="panel-note" style={{ marginBottom: 10 }}>
            {t("Папка:")} <code style={{ fontSize: 11.5 }}>{autoReportPath || t("не обрано")}</code>
            {" · "}
            {t("файл оновлюється щоночі, або")}{" "}
            <span style={{ color: "var(--amber)", cursor: "pointer" }} onClick={saveReportNow}>
              {t("онови зараз")}
            </span>
          </p>
        )}
        {autoReportMode === "sheets" && (
          <p className="panel-note" style={{ marginBottom: 10 }}>
            {t("Підключено — таблиця оновлюється щоночі, або")}{" "}
            <span style={{ color: "var(--amber)", cursor: "pointer" }} onClick={saveSheetsNow}>
              {t("онови зараз")}
            </span>
          </p>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <select
            className="cost-input"
            style={{ width: "auto" }}
            value={reportPeriod}
            onChange={(e) => setReportPeriod(e.target.value)}
            title={t("За який період завантажити")}
          >
            <option value="all">{t("Увесь час")}</option>
            <option value="3m">{t("Останні 3 місяці")}</option>
            <option value="6m">{t("Останні 6 місяців")}</option>
            <option value="12m">{t("Останній рік")}</option>
          </select>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={() => downloadReportNow(reportPeriod)}
          >
            <FileUp size={13} style={{ marginRight: 5 }} /> {t("Завантажити зараз")}
          </div>
          {autoReportNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{autoReportNotice}</span>}
        </div>
      </div>
      )}

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Users size={15} /> {t("Звіт по лідах")}
          </div>
          {savingLeadsReport && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t(
            "Скільки лідів написали з кожної платформи й скільки з них купили. ШІ перевіряє переписки, де немає оформленого замовлення, і розпізнає, чи клієнт насправді купив. Таблиця оновлюється щоночі."
          )}
        </p>
        <div
          className={`nav-item ${leadsReportEnabled ? "active" : ""}`}
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            marginBottom: 12,
            opacity: savingLeadsReport ? 0.5 : 1,
            pointerEvents: savingLeadsReport ? "none" : "auto",
          }}
          onClick={() => toggleLeadsReport(!leadsReportEnabled)}
        >
          {leadsReportEnabled ? t("Увімкнено") : t("Вимкнено")}
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <div
            className={`nav-item ${leadsReportMode === "local" ? "active" : ""}`}
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={pickLeadsReportFolder}
          >
            {t("Файл на комп'ютері (Excel)")}
          </div>
          <div
            className={`nav-item ${leadsReportMode === "sheets" ? "active" : ""}`}
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={() => saveLeadsReportMode("sheets")}
          >
            {leadsReportMode === "sheets" ? t("Google Sheets — перепідключити") : t("Google Sheets")}
          </div>
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t("Платформи у звіті:")}
        </p>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {[
            { key: "instagram", label: "Instagram" },
            { key: "telegram", label: "Telegram" },
            { key: "prom", label: "Prom" },
            { key: "olx", label: "OLX" },
          ].map(({ key, label }) => (
            <div
              key={key}
              className={`nav-item ${leadsReportPlatforms.includes(key) ? "active" : ""}`}
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: savingLeadsReport ? 0.5 : 1,
                pointerEvents: savingLeadsReport ? "none" : "auto",
              }}
              onClick={() => toggleLeadsPlatform(key)}
            >
              {leadsReportPlatforms.includes(key) ? "✓" : ""} {label}
            </div>
          ))}
        </div>
        <div
          className={`nav-item ${leadsReportPerPlatform ? "active" : ""}`}
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            marginBottom: 12,
            opacity: savingLeadsReport ? 0.5 : 1,
            pointerEvents: savingLeadsReport ? "none" : "auto",
          }}
          title={t("Кожна платформа — окремий файл у тій самій папці")}
          onClick={() => {
            const next = !leadsReportPerPlatform;
            setLeadsReportPerPlatform(next);
            saveLeadsReportSettings({ leadsReportPerPlatform: next });
          }}
        >
          {leadsReportPerPlatform ? "✓" : ""} {t("Окремий файл на кожну платформу")}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Період звіту:")}</span>
          {[
            { value: 7, label: t("Останній тиждень") },
            { value: 30, label: t("Останні 30 днів") },
            { value: 90, label: t("Останні 90 днів") },
            { value: 0, label: t("Вся історія") },
          ].map(({ value, label }) => (
            <div
              key={value}
              className={`nav-item ${leadsReportDays === value ? "active" : ""}`}
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: savingLeadsReport ? 0.5 : 1,
                pointerEvents: savingLeadsReport ? "none" : "auto",
              }}
              onClick={() => {
                setLeadsReportDays(value);
                saveLeadsReportSettings({ leadsReportDays: value });
              }}
            >
              {leadsReportDays === value ? "✓" : ""} {label}
              </div>
              ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Розбивка по днях:")}</span>
              {[
              { value: "combined", label: t("Всі платформи разом") },
              { value: "perPlatform", label: t("Кожна платформа окремо") },
              ].map(({ value, label }) => (
              <div
                key={value}
                className={`nav-item ${leadsReportDailyMode === value ? "active" : ""}`}
                style={{
                  display: "inline-flex",
                  border: "1px solid var(--border)",
                  opacity: savingLeadsReport ? 0.5 : 1,
                  pointerEvents: savingLeadsReport ? "none" : "auto",
                }}
                onClick={() => {
                  setLeadsReportDailyMode(value);
                  saveLeadsReportSettings({ leadsReportDailyMode: value });
                }}
              >
                {leadsReportDailyMode === value ? "✓" : ""} {label}
              </div>
              ))}
              </div>
        {leadsReportMode === "local" && (
          <p className="panel-note" style={{ marginBottom: 10 }}>
            {t("Папка:")} <code style={{ fontSize: 11.5 }}>{leadsReportPath || t("не обрано")}</code>
            {" · "}
            {t("файл оновлюється щоночі, або")}{" "}
            <span style={{ color: "var(--amber)", cursor: "pointer" }} onClick={saveLeadsReportNow}>
              {t("онови зараз")}
            </span>
          </p>
        )}
        {leadsReportMode === "sheets" && (
          <p className="panel-note" style={{ marginBottom: 10 }}>
            {t("Підключено — лист «Ліди» у таблиці оновлюється щоночі, або")}{" "}
            <span style={{ color: "var(--amber)", cursor: "pointer" }} onClick={syncLeadsSheetsNow}>
              {t("онови зараз")}
            </span>
          </p>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={downloadLeadsReportNow}
          >
            <FileUp size={13} style={{ marginRight: 5 }} /> {t("Завантажити зараз")}
          </div>
          {leadsReportNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{leadsReportNotice}</span>}
        </div>
      </div>
      )}
    </>
  );
}
