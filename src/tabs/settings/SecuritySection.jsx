import { BarChart3, ChevronRight, KeyRound } from "lucide-react";
import { PasswordInput } from "../../components/PasswordInput.jsx";

// Двофакторний вхід, журнал дій і детальна статистика.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function SecuritySection({
  activityLogEnabled, confirmTwoFa, detailedStatsEnabled, disable2faPassword, disableTwoFa, isMember,
  savingDetailedStats, savingSecurity, setDisable2faPassword, setTab, setTwoFaCode, setTwoFaError, setTwoFaSetup,
  startTwoFaSetup, t, toggleActivityLog, toggleDetailedStats, twoFaCode, twoFaEnabled, twoFaError, twoFaSetup,
}) {
  return (
    <>
      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <KeyRound size={15} /> {t("Безпека")}
          </div>
        </div>

        <div style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t("Журнал дій команди")}</div>
              <p className="panel-note" style={{ margin: "3px 0 0", lineHeight: 1.5 }}>
                {t("Хто і що змінив (замовлення, товари, дозволи менеджерів). Вимкнено за замовчуванням.")}
              </p>
            </div>
            <div
              className={`nav-item ${activityLogEnabled ? "active" : ""}`}
              style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0, opacity: savingSecurity ? 0.5 : 1 }}
              onClick={() => toggleActivityLog(!activityLogEnabled)}
            >
              {activityLogEnabled ? t("Увімкнено") : t("Вимкнено")}
            </div>
          </div>
          {activityLogEnabled && (
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)", marginTop: 10 }}
              onClick={() => setTab("activitylog")}
            >
              <KeyRound size={13} style={{ marginRight: 5 }} /> {t("Переглянути журнал")} <ChevronRight size={13} style={{ marginLeft: 4 }} />
            </div>
          )}
        </div>

        <div style={{ padding: "10px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t("Двофакторна автентифікація (2FA)")}</div>
              <p className="panel-note" style={{ margin: "3px 0 0", lineHeight: 1.5 }}>
                {t("Код з застосунку-автентифікатора (Google Authenticator тощо) додатково до пароля при вході.")}
              </p>
            </div>
            {!twoFaSetup && (
              <div
                className={`nav-item ${twoFaEnabled ? "active" : ""}`}
                style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0 }}
                onClick={() => (twoFaEnabled ? null : startTwoFaSetup())}
              >
                {twoFaEnabled ? t("Увімкнено") : t("Налаштувати")}
              </div>
            )}
          </div>

          {twoFaSetup && (
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
              <img src={twoFaSetup.qrDataUrl} alt="2FA QR" style={{ width: 160, height: 160, borderRadius: 8, border: "1px solid var(--border)" }} />
              <p className="panel-note">{t("Заскануй QR у застосунку-автентифікаторі, тоді впиши код нижче.")}</p>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="cost-input"
                  style={{ width: 120 }}
                  placeholder={t("Код з 6 цифр")}
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                />
                <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={confirmTwoFa}>
                  {t("Підтвердити")}
                </div>
                <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={() => { setTwoFaSetup(null); setTwoFaCode(""); setTwoFaError(null); }}>
                  {t("Скасувати")}
                </div>
              </div>
            </div>
          )}

          {twoFaEnabled && !twoFaSetup && (
            <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ width: 160 }}>
                <PasswordInput
                  className="cost-input"
                  placeholder={t("Пароль, щоб вимкнути")}
                  value={disable2faPassword}
                  onChange={(e) => setDisable2faPassword(e.target.value)}
                />
              </div>
              <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={disableTwoFa}>
                {t("Вимкнути 2FA")}
              </div>
            </div>
          )}
          {twoFaError && <p style={{ fontSize: 12, color: "var(--red)", marginTop: 8 }}>{twoFaError}</p>}
        </div>
      </div>
      )}

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <BarChart3 size={15} /> {t("Детальна статистика")}
          </div>
        </div>
        <div style={{ padding: "10px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t("Окрема вкладка в сайдбарі")}</div>
              <p className="panel-note" style={{ margin: "3px 0 0", lineHeight: 1.5 }}>
                {t("Топ товарів, помісячне порівняння обороту й прибутку, ліди по платформах. Вимкнено за замовчуванням.")}
              </p>
            </div>
            <div
              className={`nav-item ${detailedStatsEnabled ? "active" : ""}`}
              style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0, opacity: savingDetailedStats ? 0.5 : 1 }}
              onClick={() => toggleDetailedStats(!detailedStatsEnabled)}
            >
              {detailedStatsEnabled ? t("Увімкнено") : t("Вимкнено")}
            </div>
          </div>
          {detailedStatsEnabled && (
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)", marginTop: 10 }}
              onClick={() => setTab("detailedstats")}
            >
              <BarChart3 size={13} style={{ marginRight: 5 }} /> {t("Переглянути статистику")} <ChevronRight size={13} style={{ marginLeft: 4 }} />
            </div>
          )}
        </div>
      </div>
      )}
    </>
  );
}
