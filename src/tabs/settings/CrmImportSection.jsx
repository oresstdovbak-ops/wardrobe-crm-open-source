import { Download, FileUp, Package, Sparkles, Users } from "lucide-react";

// Імпорт товарів, клієнтів і замовлень з інших CRM (файли, keyCRM, SalesDrive).
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function CrmImportSection({
  crmClientsFileInputRef, crmImportClientsResult, crmImportingClients, crmImportingOrders, crmImportOrdersResult,
  crmOrdersFileInputRef, importCrmClientsFile, importCrmOrdersFile, importFromKeyCrm, importFromSalesDrive,
  keyCrmApiKeyInput, keyCrmImporting, keyCrmImportResult, salesDriveApiKeyInput, salesDriveDomainInput,
  salesDriveImporting, salesDriveImportResult, setKeyCrmApiKeyInput, setSalesDriveApiKeyInput,
  setSalesDriveDomainInput, setShowCrmImport, setShowImportProducts, setTab, showCrmImport, t,
}) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <Download size={15} /> {t("Імпорт з інших CRM")}
        </div>
      </div>
      <p className="panel-note" style={{ marginBottom: 10, lineHeight: 1.5 }}>
        {t("Переходиш з іншої CRM (KeyCRM, Bitrix24, amoCRM чи будь-якої іншої)? Вивантаж звідти клієнтів і замовлення в Excel/CSV і завантаж тут — назви колонок можуть бути майже будь-якими, розпізнаємо автоматично.")}
      </p>
      {!showCrmImport ? (
        <div
          className="nav-item"
          style={{ display: "inline-flex", border: "1px dashed var(--border)" }}
          onClick={() => setShowCrmImport(true)}
        >
          <Download size={14} /> {t("Налаштувати імпорт")}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6, fontSize: 12.5, fontWeight: 600 }}>
              <Users size={14} /> {t("Клієнти")}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginBottom: 8 }}>
              {t("Очікувані колонки: Ім'я, Телефон, Місто.")}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                ref={crmClientsFileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                style={{ display: "none" }}
                onChange={(e) => importCrmClientsFile(e.target.files?.[0])}
              />
              <div
                className="nav-item"
                style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                onClick={() => crmClientsFileInputRef.current?.click()}
              >
                {t("Обрати файл (.xlsx/.csv)")}
              </div>
              {crmImportingClients && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Імпортую…")}</span>}
            </div>
            {crmImportClientsResult && (
              <div style={{ marginTop: 10, fontSize: 12.5 }}>
                <span style={{ color: "var(--green)" }}>
                  {t("Додано: {{created}} · Вже було в CRM: {{skipped}}", {
                    created: crmImportClientsResult.created,
                    skipped: crmImportClientsResult.skipped,
                  })}
                </span>
                {crmImportClientsResult.errors?.length > 0 && (
                  <div style={{ color: "var(--red)", marginTop: 4 }}>
                    {t("Пропущено рядків: {{n}} (немає ані імені, ані телефону)", { n: crmImportClientsResult.errors.length })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6, fontSize: 12.5, fontWeight: 600 }}>
              <FileUp size={14} /> {t("Замовлення")}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginBottom: 8 }}>
              {t("Очікувані колонки: Клієнт, Телефон, Товар, Кількість, Сума, ТТН, Статус, Дата.")}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                ref={crmOrdersFileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                style={{ display: "none" }}
                onChange={(e) => importCrmOrdersFile(e.target.files?.[0])}
              />
              <div
                className="nav-item"
                style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                onClick={() => crmOrdersFileInputRef.current?.click()}
              >
                {t("Обрати файл (.xlsx/.csv)")}
              </div>
              {crmImportingOrders && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Імпортую…")}</span>}
            </div>
            {crmImportOrdersResult && (
              <div style={{ marginTop: 10, fontSize: 12.5 }}>
                <span style={{ color: "var(--green)" }}>
                  {t("Додано замовлень: {{created}}", { created: crmImportOrdersResult.created })}
                </span>
                {crmImportOrdersResult.skipped > 0 && (
                  <div style={{ color: "var(--text-faint)", marginTop: 4 }}>
                    {t("Вже було в CRM (за номером ТТН): {{n}}", { n: crmImportOrdersResult.skipped })}
                  </div>
                )}
                {crmImportOrdersResult.productsCreated > 0 && (
                  <div style={{ color: "var(--amber)", marginTop: 4 }}>
                    {t("Створено нових товарів: {{n}} — перевір їхню собівартість у розділі «Товари»", { n: crmImportOrdersResult.productsCreated })}
                  </div>
                )}
                {crmImportOrdersResult.errors?.length > 0 && (
                  <div style={{ color: "var(--red)", marginTop: 4 }}>
                    {t("Пропущено рядків: {{n}} (немає товару або суми)", { n: crmImportOrdersResult.errors.length })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px dashed var(--border)", alignSelf: "flex-start" }}
            onClick={() => {
              setTab("products");
              setShowImportProducts(true);
            }}
          >
            <Package size={14} /> {t("Товари імпортуються окремо — перейти в «Товари»")}
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6, fontSize: 12.5, fontWeight: 600 }}>
              <Sparkles size={14} /> {t("Або підключи напряму за API-ключем (без файлу)")}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginBottom: 10, lineHeight: 1.5 }}>
              {t("Ключ використовується лише для цього одного перенесення й ніде не зберігається — не постійне підключення, як Prom/OLX.")}
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>keyCRM</div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 6 }}>
                {t("API-ключ: Налаштування → Основне → «Згенерувати API ключ» у keyCRM.")}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  className="cost-input"
                  style={{ flex: 1, minWidth: 200 }}
                  placeholder={t("API-ключ keyCRM")}
                  type="password"
                  value={keyCrmApiKeyInput}
                  onChange={(e) => setKeyCrmApiKeyInput(e.target.value)}
                />
                <div
                  className="nav-item"
                  style={{
                    display: "inline-flex",
                    border: "1px solid var(--border)",
                    opacity: keyCrmImporting || !keyCrmApiKeyInput.trim() ? 0.5 : 1,
                    pointerEvents: keyCrmImporting || !keyCrmApiKeyInput.trim() ? "none" : "auto",
                  }}
                  onClick={importFromKeyCrm}
                >
                  {keyCrmImporting ? t("Переношу…") : t("Перенести")}
                </div>
              </div>
              {keyCrmImportResult && (
                <div style={{ marginTop: 8, fontSize: 12, color: "var(--green)" }}>
                  {t("Клієнти: додано {{c}}, вже було {{cs}} · Замовлення: додано {{o}}, вже було {{os}}", {
                    c: keyCrmImportResult.clients?.created ?? 0,
                    cs: keyCrmImportResult.clients?.skipped ?? 0,
                    o: keyCrmImportResult.orders?.created ?? 0,
                    os: keyCrmImportResult.orders?.skipped ?? 0,
                  })}
                  {keyCrmImportResult.orders?.productsCreated > 0 && (
                    <div style={{ color: "var(--amber)", marginTop: 4 }}>
                      {t("Створено нових товарів: {{n}} — перевір їхню собівартість у розділі «Товари»", { n: keyCrmImportResult.orders.productsCreated })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>SalesDrive</div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 6 }}>
                {t("API-ключ (з правом «Заявки — читання») і піддомен акаунта: Установки → Загальні налаштування і інтеграції → Інші сервіси → API у SalesDrive.")}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  className="cost-input"
                  style={{ width: 160 }}
                  placeholder={t("магазин.salesdrive.me")}
                  value={salesDriveDomainInput}
                  onChange={(e) => setSalesDriveDomainInput(e.target.value)}
                />
                <input
                  className="cost-input"
                  style={{ flex: 1, minWidth: 160 }}
                  placeholder={t("API-ключ SalesDrive")}
                  type="password"
                  value={salesDriveApiKeyInput}
                  onChange={(e) => setSalesDriveApiKeyInput(e.target.value)}
                />
                <div
                  className="nav-item"
                  style={{
                    display: "inline-flex",
                    border: "1px solid var(--border)",
                    opacity: salesDriveImporting || !salesDriveApiKeyInput.trim() || !salesDriveDomainInput.trim() ? 0.5 : 1,
                    pointerEvents: salesDriveImporting || !salesDriveApiKeyInput.trim() || !salesDriveDomainInput.trim() ? "none" : "auto",
                  }}
                  onClick={importFromSalesDrive}
                >
                  {salesDriveImporting ? t("Переношу…") : t("Перенести")}
                </div>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 4 }}>
                {t("SalesDrive обмежує до ~500 замовлень за один запуск (їхній ліміт запитів) — для більшої історії просто запусти перенесення ще раз, повтори безпечні.")}
              </div>
              {salesDriveImportResult && (
                <div style={{ marginTop: 8, fontSize: 12, color: "var(--green)" }}>
                  {t("Замовлення: додано {{o}}, вже було {{os}}", {
                    o: salesDriveImportResult.orders?.created ?? 0,
                    os: salesDriveImportResult.orders?.skipped ?? 0,
                  })}
                  {salesDriveImportResult.orders?.productsCreated > 0 && (
                    <div style={{ color: "var(--amber)", marginTop: 4 }}>
                      {t("Створено нових товарів: {{n}} — перевір їхню собівартість у розділі «Товари»", { n: salesDriveImportResult.orders.productsCreated })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
