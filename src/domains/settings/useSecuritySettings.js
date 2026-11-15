import { useState } from "react";
import { api } from "../../lib/api.js";

// Двофакторний вхід, журнал дій і детальна статистика.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/SecuritySection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useSecuritySettings({
  business, loadActivityLog, onBusinessUpdate, setError,
}) {
  // Детальна статистика — окрема вкладка в сайдбарі (топ товарів, помісячний тренд, ліди по
  // платформах), вимкнена за замовчуванням, той самий принцип, що й Журнал дій нижче. Дані
  // тягнуться лише коли вкладку реально відкрито (useEffect на [tab, detailedStatsPeriod]),
  // не при кожному логіні.
  const [detailedStatsEnabled, setDetailedStatsEnabled] = useState(business?.detailedStatsEnabled || false);
  const [savingDetailedStats, setSavingDetailedStats] = useState(false);

  // Безпека (Налаштування → Безпека) — журнал дій команди й 2FA, обидва вимкнені за замовчуванням.
  const [activityLogEnabled, setActivityLogEnabled] = useState(business?.activityLogEnabled || false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [twoFaEnabled, setTwoFaEnabled] = useState(business?.twoFaEnabled || false);
  const [twoFaSetup, setTwoFaSetup] = useState(null);

 // { secret, qrDataUrl } під час налаштування, до підтвердження
  const [twoFaCode, setTwoFaCode] = useState("");
  const [twoFaError, setTwoFaError] = useState(null);
  const [disable2faPassword, setDisable2faPassword] = useState("");
  const toggleDetailedStats = async (next) => {
    setSavingDetailedStats(true);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ detailedStatsEnabled: next }) });
      setDetailedStatsEnabled(next);
      onBusinessUpdate({ detailedStatsEnabled: next });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingDetailedStats(false);
    }
  };
  const toggleActivityLog = async (next) => {
    setSavingSecurity(true);
    try {
      await api("/api/security/activity-log-enabled", { method: "PATCH", body: JSON.stringify({ enabled: next }) });
      setActivityLogEnabled(next);
      onBusinessUpdate({ activityLogEnabled: next });
      if (next) await loadActivityLog();
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingSecurity(false);
    }
  };

  // --- Безпека: 2FA ---
  const startTwoFaSetup = async () => {
    setTwoFaError(null);
    try {
      setTwoFaSetup(await api("/api/security/2fa/setup", { method: "POST" }));
    } catch (e) {
      setTwoFaError(e.message);
    }
  };
  const confirmTwoFa = async () => {
    setTwoFaError(null);
    try {
      await api("/api/security/2fa/confirm", { method: "POST", body: JSON.stringify({ code: twoFaCode }) });
      setTwoFaEnabled(true);
      onBusinessUpdate({ twoFaEnabled: true });
      setTwoFaSetup(null);
      setTwoFaCode("");
    } catch (e) {
      setTwoFaError(e.message);
    }
  };
  const disableTwoFa = async () => {
    setTwoFaError(null);
    try {
      await api("/api/security/2fa/disable", { method: "POST", body: JSON.stringify({ password: disable2faPassword }) });
      setTwoFaEnabled(false);
      onBusinessUpdate({ twoFaEnabled: false });
      setDisable2faPassword("");
    } catch (e) {
      setTwoFaError(e.message);
    }
  };

  return {
    activityLogEnabled, confirmTwoFa, detailedStatsEnabled, disable2faPassword, disableTwoFa, savingDetailedStats,
    savingSecurity, setDisable2faPassword, setTwoFaCode, setTwoFaError, setTwoFaSetup, startTwoFaSetup,
    toggleActivityLog, toggleDetailedStats, twoFaCode, twoFaEnabled, twoFaError, twoFaSetup,
  };
}
