import { NpSummarySection } from "./novaposhta/NpSummarySection.jsx";
import { NpLinkTtnForm } from "./novaposhta/NpLinkTtnForm.jsx";
import { NpCreateTtnForm } from "./novaposhta/NpCreateTtnForm.jsx";
import { NpShipmentsTable } from "./novaposhta/NpShipmentsTable.jsx";

// Вкладка «Нова Пошта»: лише порядок частин. Розмітка кожної — у src/tabs/novaposhta/*,
// стан і обробники — у domains/useNovaPoshtaDomain (+ спільне з Dashboard) і приходять пропсами.
export function NovaPoshtaTab(props) {
  const { t } = props;
  return (
    <>
      <p className="page-sub">
        {t("Статуси ТТН синхронізуються автоматично · відмови віднімаються від прибутку")}
      </p>

      <NpSummarySection {...props} />
      <NpLinkTtnForm {...props} />
      <NpCreateTtnForm {...props} />

      <NpShipmentsTable {...props} />
    </>
  );
}
