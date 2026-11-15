import { useState } from "react";
import { api } from "../../lib/api.js";

// Вибір моделі ШІ та «Дані для ШІ» (опис бізнесу для підказок).
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/AiSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useAiSettings({
  business, onBusinessUpdate, setError, t,
}) {
  const [aiProvider, setAiProvider] = useState(business?.aiProvider || "groq");
  const [savingAiProvider, setSavingAiProvider] = useState(false);
  const [showAiProviderInfo, setShowAiProviderInfo] = useState(false);

  // "Дані для ШІ" (Налаштування, біля Jarvis) — вільний текст для того, чого автопілот/Jarvis
  // не можуть сам зчитати з CRM (реквізити, умови передоплати тощо), і канали доставки
  // "важливих" сповіщень (виплата дроперу, автопілот оформив ТТН тощо).
  const [aiBusinessInfo, setAiBusinessInfo] = useState(business?.aiBusinessInfo || "");
  const [savingBusinessInfo, setSavingBusinessInfo] = useState(false);
  const [businessInfoNotice, setBusinessInfoNotice] = useState(null);

  const saveAiProvider = async (next) => {
    if (next === aiProvider) return;
    setSavingAiProvider(true);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ aiProvider: next }) });
      setAiProvider(next);
      onBusinessUpdate({ aiProvider: next });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAiProvider(false);
    }
  };

  // "Дані для ШІ" — вільний текст (реквізити, умови передоплати тощо), який автопілот і Jarvis
  // не можуть сам вичитати з CRM. Ціни/дроп-ціни й манера спілкування ШІ бере напряму з даних
  // CRM (товари, реальні повідомлення) — сюди їх дублювати не треба.
  const saveBusinessInfo = async () => {
    setSavingBusinessInfo(true);
    setBusinessInfoNotice(null);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ aiBusinessInfo }) });
      onBusinessUpdate({ aiBusinessInfo });
      setBusinessInfoNotice(t("Збережено."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingBusinessInfo(false);
    }
  };

  return {
    aiBusinessInfo, aiProvider, businessInfoNotice, saveAiProvider, saveBusinessInfo, savingAiProvider,
    savingBusinessInfo, setAiBusinessInfo, setShowAiProviderInfo, showAiProviderInfo,
  };
}
