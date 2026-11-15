import { AccountSection } from "./settings/AccountSection.jsx";
import { BusinessesSection } from "./settings/BusinessesSection.jsx";
import { BasicsSection } from "./settings/BasicsSection.jsx";
import { CrmImportSection } from "./settings/CrmImportSection.jsx";
import { AiSection } from "./settings/AiSection.jsx";
import { NotificationsSection } from "./settings/NotificationsSection.jsx";
import { AutoMessagesSection } from "./settings/AutoMessagesSection.jsx";
import { ReportsSection } from "./settings/ReportsSection.jsx";
import { FopAutomationSection } from "./settings/FopAutomationSection.jsx";
import { SecuritySection } from "./settings/SecuritySection.jsx";
import { FeedbackSection } from "./settings/FeedbackSection.jsx";
import { TeamSection } from "./settings/TeamSection.jsx";

// Вкладка «Налаштування»: лише порядок секцій. Розмітка кожної — у src/tabs/settings/*,
// стан і обробники — у domains/useSettingsDomain і приходять сюди пропсами.
export function SettingsTab(props) {
  const { t } = props;
  return (
    <>
      <p className="page-sub">{t("Мова інтерфейсу, зворотний зв'язок і додаткові налаштування CRM")}</p>

      <AccountSection {...props} />

      <BusinessesSection {...props} />

      <BasicsSection {...props} />

      <CrmImportSection {...props} />

      <AiSection {...props} />

      <NotificationsSection {...props} />

      <AutoMessagesSection {...props} />

      <ReportsSection {...props} />

      <FopAutomationSection {...props} />

      <SecuritySection {...props} />

      <FeedbackSection {...props} />

      <TeamSection {...props} />
    </>
  );
}
