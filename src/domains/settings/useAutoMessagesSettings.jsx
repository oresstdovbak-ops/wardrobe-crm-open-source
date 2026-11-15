import { useState } from "react";
import { InstagramLogo, OlxLogo, PromLogo, TelegramLogo } from "../../components/logos.jsx";
import { api } from "../../lib/api.js";

// Автоматичне перше повідомлення й автоповідомлення клієнту при відправці.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/AutoMessagesSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useAutoMessagesSettings({
  business, onBusinessUpdate, setError, t,
}) {
  const [autoShipEnabled, setAutoShipEnabled] = useState(business?.autoShipMessageEnabled || false);
  const [autoShipTemplate, setAutoShipTemplate] = useState(
    business?.autoShipMessageTemplate ||
      "Вітаю! Ваше замовлення відправлено, ось номер для відстеження: {{ttn}}. Гарного дня!"
  );
  const [savingAutoShip, setSavingAutoShip] = useState(false);
  const [autoShipNotice, setAutoShipNotice] = useState(null);

  // Те саме, але окремо для замовлень від дроперів/партнерів (чат категорії "partner") —
  // власник може захотіти інший текст (або взагалі не сповіщати дропера), тому toggle і
  // шаблон незалежні від клієнтського вище; обидва можуть бути увімкнені одночасно.
  const [autoShipDropEnabled, setAutoShipDropEnabled] = useState(business?.autoShipDropMessageEnabled || false);
  const [autoShipDropTemplate, setAutoShipDropTemplate] = useState(
    business?.autoShipDropMessageTemplate || "Вітаю! ТТН по твоєму замовленню: {{ttn}}. Гарного дня!"
  );
  const [savingAutoShipDrop, setSavingAutoShipDrop] = useState(false);
  const [autoShipDropNotice, setAutoShipDropNotice] = useState(null);

  // Автоматичне ПЕРШЕ повідомлення новому клієнту (Налаштування → "Дані для ШІ") — окремо від
  // AI-автопілота вище: статичний текст (без участі ШІ), надсилається реально бекендом одразу
  // на перше вхідне повідомлення в новому чаті (stanok-backend/services/chatMessaging.js
  // maybeSendAutoGreetMessage), працює навіть якщо автопілот для цього джерела вимкнено.
  // autoGreetPerPlatform перемикає режим: false — один спільний autoGreetTemplate на всі
  // платформи, увімкнені в autoGreetPlatforms; true — свій текст під кожну з autoGreetTemplates
  // (autoGreetPlatforms тоді позначає, ЯКІ з них активні).
  const [autoGreetEnabled, setAutoGreetEnabled] = useState(business?.autoGreetEnabled || false);
  const [autoGreetPerPlatform, setAutoGreetPerPlatform] = useState(business?.autoGreetPerPlatform || false);
  const [autoGreetTemplate, setAutoGreetTemplate] = useState(
    business?.autoGreetTemplate || "Вітаємо! Дякуємо за повідомлення — відповімо найближчим часом."
  );
  const [autoGreetPlatforms, setAutoGreetPlatforms] = useState(business?.autoGreetPlatforms || {});
  const [autoGreetTemplates, setAutoGreetTemplates] = useState(business?.autoGreetTemplates || {});
  const [savingAutoGreet, setSavingAutoGreet] = useState(false);
  const [autoGreetNotice, setAutoGreetNotice] = useState(null);

  const toggleAutoShip = async (next) => {
    setSavingAutoShip(true);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ autoShipMessageEnabled: next }) });
      setAutoShipEnabled(next);
      onBusinessUpdate({ autoShipMessageEnabled: next });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutoShip(false);
    }
  };

  const saveAutoShipTemplate = async () => {
    if (!autoShipTemplate.trim()) return;
    setSavingAutoShip(true);
    setAutoShipNotice(null);
    try {
      await api("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ autoShipMessageTemplate: autoShipTemplate.trim() }),
      });
      onBusinessUpdate({ autoShipMessageTemplate: autoShipTemplate.trim() });
      setAutoShipNotice(t("Збережено."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutoShip(false);
    }
  };

  const toggleAutoShipDrop = async (next) => {
    setSavingAutoShipDrop(true);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ autoShipDropMessageEnabled: next }) });
      setAutoShipDropEnabled(next);
      onBusinessUpdate({ autoShipDropMessageEnabled: next });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutoShipDrop(false);
    }
  };

  const saveAutoShipDropTemplate = async () => {
    if (!autoShipDropTemplate.trim()) return;
    setSavingAutoShipDrop(true);
    setAutoShipDropNotice(null);
    try {
      await api("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ autoShipDropMessageTemplate: autoShipDropTemplate.trim() }),
      });
      onBusinessUpdate({ autoShipDropMessageTemplate: autoShipDropTemplate.trim() });
      setAutoShipDropNotice(t("Збережено."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingAutoShipDrop(false);
    }
  };

  // Автоматичне ПЕРШЕ повідомлення (нижче в тій самій панелі "Дані для ШІ") — окремий блок
  // налаштувань зі своїм індикатором збереження/нотисом, той самий підхід, що й у leadsReport*
  // (saveLeadsReportSettings) вище: один PATCH-хелпер, локальний стейт оновлюємо лише для
  // полів, що реально прийшли в patch.
  const AUTO_GREET_PLATFORMS = [
    { key: "instagram", label: "Instagram", icon: <InstagramLogo size={13} /> },
    { key: "telegram", label: "Telegram", icon: <TelegramLogo size={13} /> },
    { key: "olx", label: "OLX", icon: <OlxLogo size={13} /> },
    { key: "prom", label: "Prom", icon: <PromLogo size={13} /> },
  ];
  const saveAutoGreetSettings = async (patch) => {
    setSavingAutoGreet(true);
    setAutoGreetNotice(null);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify(patch) });
      if (patch.autoGreetEnabled !== undefined) setAutoGreetEnabled(patch.autoGreetEnabled);
      if (patch.autoGreetPerPlatform !== undefined) setAutoGreetPerPlatform(patch.autoGreetPerPlatform);
      if (patch.autoGreetTemplate !== undefined) setAutoGreetTemplate(patch.autoGreetTemplate);
      if (patch.autoGreetPlatforms !== undefined) setAutoGreetPlatforms(patch.autoGreetPlatforms);
      if (patch.autoGreetTemplates !== undefined) setAutoGreetTemplates(patch.autoGreetTemplates);
      onBusinessUpdate(patch);
      setAutoGreetNotice(t("Збережено."));
    } catch (e) {
      setAutoGreetNotice(e.message);
    } finally {
      setSavingAutoGreet(false);
    }
  };

  // Перемикає, чи ця платформа отримує автовітання — сенс залежить від режиму: у спільному
  // (!autoGreetPerPlatform) це "надсилати їй autoGreetTemplate", в окремому — "надсилати їй
  // свій текст з autoGreetTemplates".
  const toggleAutoGreetPlatform = (platform) => {
    const next = { ...autoGreetPlatforms, [platform]: !autoGreetPlatforms[platform] };
    saveAutoGreetSettings({ autoGreetPlatforms: next });
  };
  const saveAutoGreetTemplate = () => saveAutoGreetSettings({ autoGreetTemplate });
  const saveAutoGreetPlatformTemplate = (platform) => {
    saveAutoGreetSettings({ autoGreetTemplates: { ...autoGreetTemplates, [platform]: autoGreetTemplates[platform] || "" } });
  };

  return {
    AUTO_GREET_PLATFORMS, autoGreetEnabled, autoGreetNotice, autoGreetPerPlatform, autoGreetPlatforms,
    autoGreetTemplate, autoGreetTemplates, autoShipDropEnabled, autoShipDropNotice, autoShipDropTemplate,
    autoShipEnabled, autoShipNotice, autoShipTemplate, saveAutoGreetPlatformTemplate, saveAutoGreetSettings,
    saveAutoGreetTemplate, saveAutoShipDropTemplate, saveAutoShipTemplate, savingAutoGreet, savingAutoShip,
    savingAutoShipDrop, setAutoGreetTemplate, setAutoGreetTemplates, setAutoShipDropTemplate, setAutoShipTemplate,
    toggleAutoGreetPlatform, toggleAutoShip, toggleAutoShipDrop,
  };
}
