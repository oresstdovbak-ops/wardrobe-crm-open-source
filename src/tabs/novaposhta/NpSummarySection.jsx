import { Archive, Package, Printer, RotateCcw, Send } from "lucide-react";

// Лічильники за статусами і панель дій над списком (архів, друк усіх, створити / прив'язати ТТН).
// Частина вкладки «Нова Пошта»: лише розмітка, стан і обробники приходять пропсами.
export function NpSummarySection({
  classifyNpShipment, loadNpArchivedOrders, loadSupplyItems, npShipments, npShowArchive, orders, printAllLabels,
  refreshNpTab, setNpCityResults, setNpShowArchive, setNpStreetResults, setNpWarehouseResults, setQuickTtnChatId,
  setQuickTtnError, setShowQuickTtnForm, setTtnLinkChatId, setTtnLinkError, setTtnLinkNeedsProduct,
  setTtnLinkProductId, setTtnLinkValue, supplyItems, t,
}) {
  return (
    <>
      <div className="kpi-row kpi-row-5">
        <div className="kpi-card" style={{ "--accent-c": "#5B9BD1" }}>
          <div className="kpi-label">{t("Створено")}</div>
          <div className="kpi-value" style={{ color: "#5B9BD1" }}>
            {/* npDocRef, не просто ttn — ttn буває й БЕЗ реальної ЕН на Новій Пошті
                (перенесений трек-номер зі старої CRM через "Імпорт з інших CRM"
                keyCRM/SalesDrive, чи з ttn-колонки при Excel/CSV-імпорті). npDocRef
                з'являється лише як результат РЕАЛЬНОГО виклику createInternetDocument
                (той самий принцип, що вже використовує бекенд — orders.js/index.js/
                novaposhta.js фільтрують саме по npDocRef, а не по ttn). Раніше цей
                лічильник рахував такі імпортовані замовлення як "Створено", хоча жодної
                накладної на Новій Пошті не існувало — і показувався навіть тим, хто
                Нову Пошту в CRM узагалі не підключав (живий кейс: FOTONX). */}
            {orders.filter((o) => o.status === "new" && o.npDocRef).length}
          </div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#6FCF7B" }}>
          <div className="kpi-label">{t("Видано")}</div>
          <div className="kpi-value">
            {orders.filter((o) => o.status === "delivered").length +
              npShipments.filter((s) => classifyNpShipment(s) === "delivered").length}
          </div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#E3A542" }}>
          <div className="kpi-label">{t("В дорозі")}</div>
          <div className="kpi-value">
            {orders.filter((o) => o.status === "transit").length +
              npShipments.filter((s) => classifyNpShipment(s) === "transit").length}
          </div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#4FD1C5" }}>
          <div className="kpi-label">{t("У відділенні")}</div>
          <div className="kpi-value" style={{ color: "#4FD1C5" }}>
            {orders.filter((o) => o.status === "arrived").length +
              npShipments.filter((s) => classifyNpShipment(s) === "arrived").length}
          </div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#E5646B" }}>
          <div className="kpi-label">{t("Відмови")}</div>
          <div className="kpi-value" style={{ color: "var(--red)" }}>
            {orders.filter((o) => o.status === "refused").length +
              npShipments.filter((s) => classifyNpShipment(s) === "refused").length}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "4px 0 10px", gap: 8, flexWrap: "wrap" }}>
        <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: 0 }}>
          {t("Тут і твої замовлення з CRM, і те, що реально є в акаунті Нової Пошти (включно з оформленим напряму в кабінеті НП, поза цією CRM).")}
        </p>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="icon-btn" title={t("Оновити")} style={{ cursor: "pointer" }} onClick={refreshNpTab}>
            <RotateCcw size={12} />
          </span>
          <button
            className="icon-btn"
            title={npShowArchive ? t("Показати активні накладні") : t("Архів (отримані/прибрані посилки)")}
            style={{
              width: "auto",
              padding: "2px 8px",
              fontSize: 11,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              ...(npShowArchive ? { color: "var(--accent)", borderColor: "var(--accent)" } : {}),
            }}
            onClick={() => {
              const next = !npShowArchive;
              setNpShowArchive(next);
              if (next) loadNpArchivedOrders();
            }}
          >
            <Archive size={11} /> {npShowArchive ? t("Активні") : t("Архів")}
          </button>
          {!npShowArchive && (
            <>
              <button
                className="icon-btn"
                title={t("Роздрукувати всі створені накладні за цей місяць одним PDF")}
                style={{
                  width: "auto",
                  padding: "2px 8px",
                  fontSize: 11,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
                onClick={printAllLabels}
              >
                <Printer size={11} /> {t("Друкувати всі")}
              </button>
              <button
                className="icon-btn"
                title={t("Створити нове замовлення й одразу ТТН")}
                style={{
                  width: "auto",
                  padding: "2px 8px",
                  fontSize: 11,
                  color: "var(--green)",
                  border: "1px solid var(--green)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
                onClick={() => {
                  setShowQuickTtnForm((v) => !v);
                  setQuickTtnChatId(null);
                  setQuickTtnError(null);
                  setNpCityResults([]);
                  setNpWarehouseResults([]);
                  setNpStreetResults([]);
                  setTtnLinkChatId(null);
                  if (supplyItems.length === 0) loadSupplyItems();
                }}
              >
                <Send size={11} /> {t("Створити ТТН")}
              </button>
              {/* "Прив'язати ТТН" без чату — накладна вже оформлена напряму в кабінеті
                  Нової Пошти (не через CRM), і жодного чату для неї нема (телефонне
                  замовлення, маркетплейс без чат-інтеграції тощо). Той самий механізм,
                  що вже є на рядку чату ("Нове замовлення" → "Прив'язати ТТН") —
                  submitTtnLink з chatId="standalone" просто не прив'язує замовлення до
                  жодного чату й не чіпає тег. */}
              <button
                className="icon-btn"
                title={t("Накладна вже оформлена в кабінеті Нової Пошти без чату — вкажи лише номер")}
                style={{
                  width: "auto",
                  padding: "2px 8px",
                  fontSize: 11,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
                onClick={() => {
                  setShowQuickTtnForm(false);
                  setTtnLinkChatId((v) => (v === "standalone" ? null : "standalone"));
                  setTtnLinkValue("");
                  setTtnLinkError(null);
                  setTtnLinkNeedsProduct(false);
                  setTtnLinkProductId("");
                }}
              >
                <Package size={11} /> {t("Прив'язати ТТН")}
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
