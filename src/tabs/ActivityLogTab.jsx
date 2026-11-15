import { LOCALE_BY_LANG } from "../i18n.jsx";
import { ACTIVITY_ACTION_LABEL, activityMetaSummary } from "../lib/domain.js";

// Розмітка вкладки "activitylog" — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; ActivityLogTab нічого не зберігає сам.
export function ActivityLogTab({
  activityLogs, lang, loadActivityLog, t,
}) {
  return (
    <>
      <p className="page-sub">{t("Хто і що змінив у CRM — замовлення, товари, дозволи менеджерів.")}</p>
      <div className="panel" style={{ padding: 0 }}>
        {activityLogs.length === 0 ? (
          <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: 14 }}>{t("Ще немає записів.")}</p>
        ) : (
          activityLogs.map((log) => {
            const metaSummary = activityMetaSummary(log.meta);
            return (
              <div key={log.id} className="chat-item">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="chat-name">
                    <b>{log.actorLabel}</b> — {t(ACTIVITY_ACTION_LABEL[log.action] || log.action)}
                  </div>
                  <div className="chat-msg">
                    {new Date(log.createdAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA")}
                    {metaSummary && <span style={{ color: "var(--text-faint)" }}> · {metaSummary}</span>}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      <div
        className="nav-item"
        style={{ display: "inline-flex", border: "1px solid var(--border)", marginTop: 10 }}
        onClick={() => loadActivityLog(200)}
      >
        {t("Завантажити більше")}
      </div>
    </>
  );
}
