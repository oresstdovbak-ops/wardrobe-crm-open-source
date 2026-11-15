import { useState } from "react";
import { api } from "../../lib/api.js";

// ФОП і податок; перемикачі автоматизації (аналіз дозамовлень тощо).
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/FopAutomationSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useFopAutomationSettings({
  business, onBusinessUpdate, setError, t,
}) {
  // Дефолти 1729/1902 — актуальні державні суми на 2026 рік (макс. єдиний податок 2 групи й
  // мінімальний ЄСВ); підставляються одразу, щоб не треба було нічого вписувати вручну —
  // власник може перезаписати своєю сумою, якщо в нього інша (напр. пільги/інша ставка ради).
  const [fopEnabled, setFopEnabled] = useState(business?.fopEnabled || false);
  const [fopGroup, setFopGroup] = useState(business?.fopGroup || "3");
  const [fopFixedTaxMonthly, setFopFixedTaxMonthly] = useState(business?.fopFixedTaxMonthly ?? 1729);
  const [fopEsvMonthly, setFopEsvMonthly] = useState(business?.fopEsvMonthly ?? 1902);
  const [fopTaxRate, setFopTaxRate] = useState(business?.fopTaxRate ?? 5);
  const [savingFop, setSavingFop] = useState(false);
  const [fopNotice, setFopNotice] = useState(null);

  // Автоматизація (Налаштування → Автоматизація): усе за замовчуванням вимкнено — це реальні
  // AI-дії (нагадування клієнтам, показ ще однієї секції аналізу), не просто косметика.
  const [aiNudgeEnabled, setAiNudgeEnabled] = useState(business?.aiNudgeEnabled || false);
  const [reorderAnalysisEnabled, setReorderAnalysisEnabled] = useState(business?.reorderAnalysisEnabled || false);
  const [reorderLeadDays, setReorderLeadDays] = useState(business?.reorderLeadDays ?? 14);
  const [reorderWindowDays, setReorderWindowDays] = useState(business?.reorderWindowDays ?? 30);
  const [serviceStuffEnabled, setServiceStuffEnabled] = useState(business?.serviceStuffEnabled || false);
  const [savingAutomation, setSavingAutomation] = useState(false);
  const [automationNotice, setAutomationNotice] = useState(null);

  const toggleFop = async (next) => {
    if (next && !fopGroup) {
      setFopNotice(t("Спочатку обери групу (2 або 3)."));
      return;
    }
    setSavingFop(true);
    setFopNotice(null);
    try {
      await api("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ fopEnabled: next, ...(next ? { fopGroup } : {}) }),
      });
      setFopEnabled(next);
      onBusinessUpdate({ fopEnabled: next, ...(next ? { fopGroup } : {}) });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingFop(false);
    }
  };

  const saveFopGroup = async (group) => {
    setFopGroup(group);
    if (!fopEnabled) return; // ще не увімкнено — просто запам'ятали вибір, збережеться разом при вмиканні
    setSavingFop(true);
    setFopNotice(null);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ fopGroup: group }) });
      onBusinessUpdate({ fopGroup: group });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingFop(false);
    }
  };

  // --- Автоматизація ---
  const toggleAutomationSetting = async (field, value, localSetter) => {
    localSetter(value);
    setSavingAutomation(true);
    setAutomationNotice(null);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ [field]: value }) });
      onBusinessUpdate({ [field]: value });
    } catch (e) {
      localSetter(!value);
      setError(e.message);
    } finally {
      setSavingAutomation(false);
    }
  };

  const saveReorderLeadDays = async () => {
    setSavingAutomation(true);
    setAutomationNotice(null);
    try {
      const days = Number(reorderLeadDays) || 14;
      const windowDays = Number(reorderWindowDays) || 30;
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ reorderLeadDays: days, reorderWindowDays: windowDays }) });
      onBusinessUpdate({ reorderLeadDays: days, reorderWindowDays: windowDays });
      setAutomationNotice(t("Збережено"));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutomation(false);
    }
  };

  const saveFopTaxValue = async () => {
    setSavingFop(true);
    setFopNotice(null);
    try {
      // ЄСВ зберігається завжди (обов'язковий для обох груп), плюс те, що специфічне для
      // обраної групи — фіксований податок (2) або % від доходу (3).
      const body = {
        fopEsvMonthly: fopEsvMonthly === "" ? null : Number(fopEsvMonthly),
        ...(fopGroup === "2"
          ? { fopFixedTaxMonthly: fopFixedTaxMonthly === "" ? null : Number(fopFixedTaxMonthly) }
          : { fopTaxRate: Number(fopTaxRate) || 5 }),
      };
      await api("/api/settings", { method: "PATCH", body: JSON.stringify(body) });
      onBusinessUpdate(body);
      setFopNotice(t("Збережено."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingFop(false);
    }
  };

  return {
    aiNudgeEnabled, automationNotice, fopEnabled, fopEsvMonthly, fopFixedTaxMonthly, fopGroup, fopNotice,
    fopTaxRate, reorderAnalysisEnabled, reorderLeadDays, reorderWindowDays, saveFopGroup, saveFopTaxValue,
    saveReorderLeadDays, savingAutomation, savingFop, serviceStuffEnabled, setAiNudgeEnabled, setFopEsvMonthly,
    setFopFixedTaxMonthly, setFopTaxRate, setReorderAnalysisEnabled, setReorderLeadDays, setReorderWindowDays,
    setServiceStuffEnabled, toggleAutomationSetting, toggleFop,
  };
}
