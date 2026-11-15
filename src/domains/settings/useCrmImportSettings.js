import { useRef, useState } from "react";
import { api, API_BASE, authHeaders } from "../../lib/api.js";

// Імпорт товарів, клієнтів і замовлень з інших CRM (файли, keyCRM, SalesDrive).
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/CrmImportSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useCrmImportSettings({
  loadAll, setError, t,
}) {
  // Імпорт з інших CRM (Налаштування → "Імпорт з інших CRM") — власник, що переходить з
  // KeyCRM/Bitrix24/amoCRM/будь-якої іншої CRM, вивантажує звідти Excel/CSV і завантажує тут.
  // Клієнти й замовлення — окремі ендпоінти/стан; товари імпортуються вже існуючим потоком
  // (showImportProducts вище, кнопка нижче лише перемикає на вкладку "Товари" й відкриває його).
  const [showCrmImport, setShowCrmImport] = useState(false);
  const [crmImportClientsResult, setCrmImportClientsResult] = useState(null);
  const [crmImportOrdersResult, setCrmImportOrdersResult] = useState(null);
  const [crmImportingClients, setCrmImportingClients] = useState(false);
  const [crmImportingOrders, setCrmImportingOrders] = useState(false);

  // Пряме API-підключення до keyCRM/SalesDrive (замість ручного Excel/CSV) — ключ вводиться
  // лише тут, у полі, і НЕ зберігається (одноразова міграція, не постійна інтеграція, тому
  // немає окремого рядка в "Інтеграціях" з кнопкою "відключити"). SalesDrive додатково просить
  // піддомен акаунта — немає спільного API-хоста, як у keyCRM.
  const [keyCrmApiKeyInput, setKeyCrmApiKeyInput] = useState("");
  const [keyCrmImporting, setKeyCrmImporting] = useState(false);
  const [keyCrmImportResult, setKeyCrmImportResult] = useState(null);
  const [salesDriveApiKeyInput, setSalesDriveApiKeyInput] = useState("");
  const [salesDriveDomainInput, setSalesDriveDomainInput] = useState("");
  const [salesDriveImporting, setSalesDriveImporting] = useState(false);
  const [salesDriveImportResult, setSalesDriveImportResult] = useState(null);
  const crmClientsFileInputRef = useRef(null);
  const crmOrdersFileInputRef = useRef(null);

  // Імпорт КЛІЄНТІВ з іншої CRM (Налаштування) — файл стає Chat-записами (source:"imported"),
  // бо в цій CRM немає окремої моделі "Клієнт". Дублі за телефоном бекенд сам не створює.
  const importCrmClientsFile = async (file) => {
    if (!file) return;
    setCrmImportingClients(true);
    setCrmImportClientsResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/import/clients`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка імпорту клієнтів"));
      setCrmImportClientsResult(data);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setCrmImportingClients(false);
    }
  };

  // Імпорт ЗАМОВЛЕНЬ з іншої CRM (Налаштування) — товари без збігу за назвою створюються
  // автоматично (з cost:0 — бекенд не знає собівартості з чужого файлу), тому власника
  // попереджаємо окремо перевірити їх у "Товари" (productsCreated у відповіді).
  const importCrmOrdersFile = async (file) => {
    if (!file) return;
    setCrmImportingOrders(true);
    setCrmImportOrdersResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/import/orders`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка імпорту замовлень"));
      setCrmImportOrdersResult(data);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setCrmImportingOrders(false);
    }
  };

  // Пряма міграція з keyCRM за API-ключем — тягне клієнтів+замовлення на бекенді
  // (services/crmMigration.js) і одразу імпортує, без проміжного Excel/CSV.
  const importFromKeyCrm = async () => {
    if (!keyCrmApiKeyInput.trim()) return;
    setKeyCrmImporting(true);
    setKeyCrmImportResult(null);
    try {
      const data = await api("/api/import/keycrm", {
        method: "POST",
        body: JSON.stringify({ apiKey: keyCrmApiKeyInput.trim() }),
      });
      setKeyCrmImportResult(data);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setKeyCrmImporting(false);
    }
  };

  // Пряма міграція з SalesDrive за API-ключем + піддоменом акаунта — те саме, що keyCRM вище,
  // але SalesDrive не має "список контактів" в цьому розділі API, тому переносить лише
  // замовлення (клієнти витягуються з них самих, chatMessaging.js дедублює за телефоном).
  const importFromSalesDrive = async () => {
    if (!salesDriveApiKeyInput.trim() || !salesDriveDomainInput.trim()) return;
    setSalesDriveImporting(true);
    setSalesDriveImportResult(null);
    try {
      const data = await api("/api/import/salesdrive", {
        method: "POST",
        body: JSON.stringify({ apiKey: salesDriveApiKeyInput.trim(), domain: salesDriveDomainInput.trim() }),
      });
      setSalesDriveImportResult(data);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setSalesDriveImporting(false);
    }
  };

  return {
    crmClientsFileInputRef, crmImportClientsResult, crmImportingClients, crmImportingOrders, crmImportOrdersResult,
    crmOrdersFileInputRef, importCrmClientsFile, importCrmOrdersFile, importFromKeyCrm, importFromSalesDrive,
    keyCrmApiKeyInput, keyCrmImporting, keyCrmImportResult, salesDriveApiKeyInput, salesDriveDomainInput,
    salesDriveImporting, salesDriveImportResult, setKeyCrmApiKeyInput, setSalesDriveApiKeyInput,
    setSalesDriveDomainInput, setShowCrmImport, showCrmImport,
  };
}
