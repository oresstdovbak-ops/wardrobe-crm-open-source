import { useState } from "react";
import { api, API_BASE, authHeaders } from "../../lib/api.js";

// Автозвіт у Excel / Google Sheets і звіт по лідах.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/ReportsSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useReportsSettings({
  business, connectedTypes, onBusinessUpdate, setAutoReportMode, setAutoReportNotice, setError, t,
}) {
  const [autoReportPath, setAutoReportPath] = useState(business?.autoReportPath || "");
  const [savingAutoReport, setSavingAutoReport] = useState(false);
  const [reportPeriod, setReportPeriod] = useState("all");

 // "all" | "3m" | "6m" | "12m" — лише для ручного завантаження
  // Звіт по лідах (Налаштування → окрема секція нижче за фінансовим автозвітом): скільки
  // лідів написали з кожної платформи й скільки з них купили. Формат — .xlsx на диску
  // (leadsReportMode "local") або лист "Ліди" у тій самій Google-таблиці ("sheets").
  const [leadsReportEnabled, setLeadsReportEnabled] = useState(business?.leadsReportEnabled || false);
  const [leadsReportMode, setLeadsReportMode] = useState(business?.leadsReportMode || "off");
  const [leadsReportPath, setLeadsReportPath] = useState(business?.leadsReportPath || "");
  const [leadsReportPlatforms, setLeadsReportPlatforms] = useState(
    business?.leadsReportPlatforms?.length ? business.leadsReportPlatforms : ["instagram", "telegram", "prom", "olx"]
  );
  const [leadsReportPerPlatform, setLeadsReportPerPlatform] = useState(business?.leadsReportPerPlatform || false);
  const [leadsReportDays, setLeadsReportDays] = useState(business?.leadsReportDays ?? 30);
  const [leadsReportDailyMode, setLeadsReportDailyMode] = useState(business?.leadsReportDailyMode || "combined");
  const [savingLeadsReport, setSavingLeadsReport] = useState(false);
  const [leadsReportNotice, setLeadsReportNotice] = useState(null);

  const connectGoogleSheets = async () => {
    try {
      const { url } = await api("/api/integrations/google/connect-url");
      window.location.href = url;
    } catch (e) {
      setAutoReportNotice(e.message);
    }
  };

  // "sheets" ще не підключений (потребує окремої авторизації Google з боку власника) —
  // саме тому в UI нижче цей варіант позначений як "незабаром" і не дає зберегти режим.
  const saveAutoReportMode = async (mode) => {
    if (mode === "local" && !autoReportPath) {
      setAutoReportNotice(t("Спочатку обери папку."));
      return;
    }
    setSavingAutoReport(true);
    setAutoReportNotice(null);
    try {
      await api("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ autoReportMode: mode, ...(mode === "local" ? { autoReportPath } : {}) }),
      });
      setAutoReportMode(mode);
      onBusinessUpdate({ autoReportMode: mode });
      setAutoReportNotice(t("Збережено."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutoReport(false);
    }
  };

  const pickAutoReportFolder = async () => {
    if (!window.reportTools) {
      setAutoReportNotice(t("Вибір папки доступний лише в desktop-застосунку."));
      return;
    }
    const folder = await window.reportTools.pickFolder();
    if (!folder) return;
    setAutoReportPath(folder);
    setSavingAutoReport(true);
    setAutoReportNotice(null);
    try {
      await api("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ autoReportMode: "local", autoReportPath: folder }),
      });
      setAutoReportMode("local");
      onBusinessUpdate({ autoReportMode: "local", autoReportPath: folder });
      setAutoReportNotice(t("Збережено."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutoReport(false);
    }
  };

  const saveReportNow = async () => {
    setSavingAutoReport(true);
    setAutoReportNotice(null);
    try {
      await api("/api/reports/save-now", { method: "POST" });
      setAutoReportNotice(t("Файл оновлено."));
    } catch (e) {
      setAutoReportNotice(e.message);
    } finally {
      setSavingAutoReport(false);
    }
  };

  const saveSheetsNow = async () => {
    setSavingAutoReport(true);
    setAutoReportNotice(null);
    try {
      await api("/api/reports/sync-sheets-now", { method: "POST" });
      setAutoReportNotice(t("Таблицю оновлено."));
    } catch (e) {
      setAutoReportNotice(e.message);
    } finally {
      setSavingAutoReport(false);
    }
  };

  const downloadReportNow = async (period = "all") => {
    const res = await fetch(`${API_BASE}/api/reports/export?period=${period}`, { headers: authHeaders() });
    if (!res.ok) {
      setAutoReportNotice(t("Не вдалось сформувати звіт."));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wardrobe-crm-zvit.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Зберігає налаштування звіту по лідах: увімкнено/вимкнено, формат (off/local/sheets),
  // папку для локального файлу й вибір платформ.
  const saveLeadsReportSettings = async (patch) => {
    setSavingLeadsReport(true);
    setLeadsReportNotice(null);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify(patch) });
      if (patch.leadsReportEnabled !== undefined) setLeadsReportEnabled(patch.leadsReportEnabled);
      if (patch.leadsReportMode !== undefined) setLeadsReportMode(patch.leadsReportMode);
      if (patch.leadsReportPath !== undefined) setLeadsReportPath(patch.leadsReportPath);
      if (patch.leadsReportPlatforms !== undefined) setLeadsReportPlatforms(patch.leadsReportPlatforms);
      if (patch.leadsReportPerPlatform !== undefined) setLeadsReportPerPlatform(patch.leadsReportPerPlatform);
      if (patch.leadsReportDays !== undefined) setLeadsReportDays(patch.leadsReportDays);
      if (patch.leadsReportDailyMode !== undefined) setLeadsReportDailyMode(patch.leadsReportDailyMode);
      onBusinessUpdate(patch);
      setLeadsReportNotice(t("Збережено."));
    } catch (e) {
      setLeadsReportNotice(e.message);
    } finally {
      setSavingLeadsReport(false);
    }
  };

  // Вмикає/вимикає звіт по лідах. При вмиканні зберігає поточний вибір платформ.
  const toggleLeadsReport = async (next) => {
    if (next && leadsReportMode === "local" && !leadsReportPath) {
      setLeadsReportNotice(t("Спочатку обери папку для файлу."));
      return;
    }
    await saveLeadsReportSettings({ leadsReportEnabled: next, leadsReportPlatforms });
  };

  const pickLeadsReportFolder = async () => {
    if (!window.reportTools) {
      setLeadsReportNotice(t("Вибір папки доступний лише в desktop-застосунку."));
      return;
    }
    const folder = await window.reportTools.pickFolder();
    if (!folder) return;
    await saveLeadsReportSettings({ leadsReportMode: "local", leadsReportPath: folder, leadsReportEnabled: true });
  };

  const saveLeadsReportMode = async (mode) => {
    if (mode === "local" && !leadsReportPath) {
      setLeadsReportNotice(t("Спочатку обери папку для файлу."));
      return;
    }
    if (mode === "sheets" && !connectedTypes.has("google_sheets")) {
      // Sheets ще не підключено — запускаємо OAuth (той самий flow, що й у фінзвіті).
      // Після повернення з Google власник натисне "Google Sheets" ще раз — тоді режим збережеться.
      try {
        const { url } = await api("/api/integrations/google/connect-url");
        window.location.href = url;
      } catch (e) {
        setLeadsReportNotice(e.message);
      }
      return;
    }
    await saveLeadsReportSettings({ leadsReportMode: mode, leadsReportEnabled: true });
  };

  // Перемикає одну платформу в списку обраних. Останню знімати не можна — звіт має
  // покривати хоча б одну платформу.
  const toggleLeadsPlatform = async (platform) => {
    const next = leadsReportPlatforms.includes(platform)
      ? leadsReportPlatforms.filter((p) => p !== platform)
      : [...leadsReportPlatforms, platform];
    if (next.length === 0) {
      setLeadsReportNotice(t("Обери хоча б одну платформу."));
      return;
    }
    setLeadsReportPlatforms(next);
    await saveLeadsReportSettings({ leadsReportPlatforms: next });
  };

  const downloadLeadsReportNow = async () => {
    setLeadsReportNotice(null);
    try {
      const platforms = leadsReportPlatforms.join(",");
      const res = await fetch(`${API_BASE}/api/reports/leads/export?platforms=${platforms}&days=${leadsReportDays}`, { headers: authHeaders() });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setLeadsReportNotice(body?.error || t("Не вдалось сформувати звіт по лідах."));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "wardrobe-crm-lidy.xlsx";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setLeadsReportNotice(e.message);
    }
  };

  const saveLeadsReportNow = async () => {
    setSavingLeadsReport(true);
    setLeadsReportNotice(null);
    try {
      await api("/api/reports/leads/save-now", { method: "POST" });
      setLeadsReportNotice(t("Файл оновлено."));
    } catch (e) {
      setLeadsReportNotice(e.message);
    } finally {
      setSavingLeadsReport(false);
    }
  };

  const syncLeadsSheetsNow = async () => {
    setSavingLeadsReport(true);
    setLeadsReportNotice(null);
    try {
      await api("/api/reports/leads/sync-sheets-now", { method: "POST" });
      setLeadsReportNotice(t("Таблицю оновлено."));
    } catch (e) {
      setLeadsReportNotice(e.message);
    } finally {
      setSavingLeadsReport(false);
    }
  };

  return {
    autoReportPath, connectGoogleSheets, downloadLeadsReportNow, downloadReportNow, leadsReportDailyMode,
    leadsReportDays, leadsReportEnabled, leadsReportMode, leadsReportNotice, leadsReportPath,
    leadsReportPerPlatform, leadsReportPlatforms, pickAutoReportFolder, pickLeadsReportFolder, reportPeriod,
    saveAutoReportMode, saveLeadsReportMode, saveLeadsReportNow, saveLeadsReportSettings, saveReportNow,
    saveSheetsNow, savingAutoReport, savingLeadsReport, setLeadsReportDailyMode, setLeadsReportDays,
    setLeadsReportPerPlatform, setReportPeriod, syncLeadsSheetsNow, toggleLeadsPlatform, toggleLeadsReport,
  };
}
