import { useState } from "react";
import { useAccountSettings } from "./settings/useAccountSettings.js";
import { useBusinessesSettings } from "./settings/useBusinessesSettings.js";
import { useBasicsSettings } from "./settings/useBasicsSettings.js";
import { useCrmImportSettings } from "./settings/useCrmImportSettings.js";
import { useAiSettings } from "./settings/useAiSettings.js";
import { useNotificationsSettings } from "./settings/useNotificationsSettings.js";
import { useAutoMessagesSettings } from "./settings/useAutoMessagesSettings.jsx";
import { useReportsSettings } from "./settings/useReportsSettings.js";
import { useFopAutomationSettings } from "./settings/useFopAutomationSettings.js";
import { useSecuritySettings } from "./settings/useSecuritySettings.js";
import { useFeedbackSettings } from "./settings/useFeedbackSettings.js";
import { useTeamSettings } from "./settings/useTeamSettings.js";

// Домен вкладки «Налаштування». Сам стану майже не тримає — збирає під-хуки секцій
// (domains/settings/use*Settings, по одному на файл розмітки в tabs/settings/*) і віддає їхні
// результати одним об'єктом для <SettingsTab {...settingsDomain} />. Викликається в Dashboard,
// тому стан секцій живе стільки ж, скільки сам застосунок. Нова логіка секції — у її під-хук;
// сюди лише те, чим користуються кілька секцій.
export function useSettingsDomain({
  askConfirm, business, connectedTypes, isMember, lang, loadActivityLog, loadAll, member, onBusinessUpdate,
  onSwitchBusiness, setAutoReportMode, setAutoReportNotice, setError, setLang, t, tab,
}) {
  // Спільне для «Профілю» і «Моїх бізнесів»: помилка перемикання бізнесу показується в профілі.
  const [profileError, setProfileError] = useState(null);

  const account = useAccountSettings({ business, onBusinessUpdate, setProfileError, t });
  const businesses = useBusinessesSettings({ business, member, onSwitchBusiness, setProfileError });
  const basics = useBasicsSettings({ lang, setError, setLang, t });
  const crmImport = useCrmImportSettings({ loadAll, setError, t });
  const ai = useAiSettings({ business, onBusinessUpdate, setError, t });
  const notifications = useNotificationsSettings({ business, onBusinessUpdate, setError });
  const autoMessages = useAutoMessagesSettings({ business, onBusinessUpdate, setError, t });
  const reports = useReportsSettings({
    business, connectedTypes, onBusinessUpdate, setAutoReportMode, setAutoReportNotice, setError, t,
  });
  const fopAutomation = useFopAutomationSettings({ business, onBusinessUpdate, setError, t });
  const security = useSecuritySettings({ business, loadActivityLog, onBusinessUpdate, setError });
  const feedback = useFeedbackSettings({ setError, t });
  const team = useTeamSettings({ askConfirm, isMember, loadActivityLog, setError, t, tab });

  return {
    ...account,
    ...businesses,
    ...basics,
    ...crmImport,
    ...ai,
    ...notifications,
    ...autoMessages,
    ...reports,
    ...fopAutomation,
    ...security,
    ...feedback,
    ...team,
    profileError,
  };
}
