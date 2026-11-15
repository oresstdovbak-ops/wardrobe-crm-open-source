import { Archive, CircleDot, Handshake, Receipt, RotateCcw, Send, Undo2, X } from "lucide-react";
import { SupplyShipmentPreview } from "../../components/SupplyShipmentPreview.jsx";
import { LOCALE_BY_LANG } from "../../i18n.jsx";
import { buildProductQtyMap, fmt, orderProductLabel, STATUS_LABEL } from "../../lib/domain.js";

// Список посилок (активні й архів) з діями в рядку: чек, архів, видалення, доставка при відмові.
// Частина вкладки «Нова Пошта»: лише розмітка, стан і обробники приходять пропсами.
export function NpShipmentsTable({
  archiveOrder, askConfirm, business, busyStyle, classifyNpShipment, confirmOrderReturn, connectedTypes,
  createCheckboxReceipt, deleteOrder, DELIVERY_TYPES, dismissNpShipment, EMPTY_RECIPIENT_ADDRESS, filterByCategory,
  lang, npArchivedOrders, npArchivedShipments, npArchiveLoading, npCityResults, npShipments, npShowArchive,
  npStreetResults, npWarehouseResults, npWarehouseSearchError, openTtnForm, orders, receiptBusyOrderId,
  restoreNpOrder, restoreNpShipment, searchNpCities, searchNpStreets, searchNpWarehouses, setNpCityResults,
  setNpStreetResults, setNpWarehouseResults, setTtnForm, setTtnFormOrderId, submitCreateTtn, supplyItems, t,
  ttnCreating, ttnError, ttnForm, ttnFormOrderId, updateDeliveryFee, viewCheckboxReceipt,
}) {
  return (
    <>
      {npShowArchive ? (
        <div className="panel" style={{ padding: "8px 4px" }}>
          {npArchiveLoading && (
            <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: "6px 10px" }}>{t("Завантаження…")}</p>
          )}
          {!npArchiveLoading && npArchivedOrders.length === 0 && npArchivedShipments.length === 0 && (
            <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: "6px 10px" }}>
              {t("В архіві поки що нічого немає.")}
            </p>
          )}
          {(npArchivedOrders.length > 0 || npArchivedShipments.length > 0) && (
            <table>
              <thead>
                <tr>
                  <th>{t("ТТН")}</th>
                  <th>{t("Товар")}</th>
                  <th>{t("Місто")}</th>
                  <th>{t("Накладений платіж")}</th>
                  <th>{t("Статус")}</th>
                  <th>{t("Отримано")}</th>
                </tr>
              </thead>
              <tbody>
                {npArchivedOrders.map((o) => {
                  const s = STATUS_LABEL[o.status] || STATUS_LABEL.new;
                  return (
                    <tr key={`order-${o.id}`}>
                      <td className="num" style={{ color: "var(--text-muted)" }}>
                        {o.ttn || "—"}
                        <button
                          className="icon-btn"
                          title={t("Розархівувати")}
                          style={{ marginLeft: 5, verticalAlign: "middle" }}
                          onClick={() => restoreNpOrder(o.id)}
                        >
                          <Undo2 size={11} />
                        </button>
                      </td>
                      <td>{orderProductLabel(o)}</td>
                      <td style={{ color: "var(--text-muted)" }}>{o.city || "—"}</td>
                      {/* codAmount — реальний накладений платіж (0 при повній передоплаті),
                          НЕ те саме, що amount (сума продажу) — ?? лишає явний 0, а не
                          підміняє його amount, як зробив би "||". null (ще не відомо, старе
                          замовлення без цього поля) — фолбек на amount, як і раніше. */}
                      <td className="num">{fmt(o.codAmount ?? o.amount)} ₴</td>
                      <td>
                        <span className="status-pill" style={{ color: s.fg }}>
                          <CircleDot size={11} /> {t(s.label)}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
                        {o.resolvedAt ? new Date(o.resolvedAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA") : "—"}
                      </td>
                    </tr>
                  );
                })}
                {npArchivedShipments.map((s) => {
                  const npStatus = classifyNpShipment(s);
                  const stateColor =
                    npStatus === "refused" ? "var(--red)" : npStatus === "delivered" ? "var(--green)" : npStatus === "arrived" ? "#4FD1C5" : "var(--text-faint)";
                  return (
                    <tr key={`shipment-${s.ttn}`}>
                      <td className="num" style={{ color: "var(--text-muted)" }}>
                        {s.ttn}
                        <button
                          className="icon-btn"
                          title={t("Розархівувати")}
                          style={{ marginLeft: 5, verticalAlign: "middle" }}
                          onClick={() => restoreNpShipment(s.ttn)}
                        >
                          <Undo2 size={11} />
                        </button>
                      </td>
                      <td>{s.description || "—"}</td>
                      <td style={{ color: "var(--text-muted)" }}>{s.cityRecipient || "—"}</td>
                      <td className="num">{fmt(s.cost)} ₴</td>
                      <td>
                        <span className="status-pill" style={{ color: stateColor }}>
                          <CircleDot size={11} /> {s.stateName || "—"}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
                        {s.receivedAt ? new Date(s.receivedAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA") : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
      <div className="panel" style={{ padding: "8px 4px" }}>
        {orders.length === 0 && npShipments.length === 0 && (
          <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: "6px 10px" }}>
            {t("Накладних ще немає — з'являться після перших замовлень.")}
          </p>
        )}
        <table>
          <thead>
            <tr>
              <th>{t("ТТН")}</th>
              <th>{t("Товар")}</th>
              <th>{t("Місто")}</th>
              <th>{t("Накладений платіж")}</th>
              <th>{t("Доставка")}</th>
              <th>{t("Статус")}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const s = STATUS_LABEL[o.status] || STATUS_LABEL.new;
              return (
                <tr key={o.id}>
                  <td className="num" style={{ color: "var(--text-muted)" }}>
                    {o.ttn ? (
                      <>
                        {o.ttn}
                        <button
                          className="icon-btn"
                          title={t("Видалити (спроба скасувати ЕН і на Новій Пошті — якщо вже здано перевізнику, НП відхилить це, але тут все одно видалиться повністю, включно з обліком в обороті/прибутку)")}
                          style={{ marginLeft: 5, verticalAlign: "middle" }}
                          onClick={() =>
                            askConfirm(
                              o.status === "new"
                                ? t("Видалити цю ТТН? Її буде скасовано і на Новій Пошті. Дію не можна скасувати.")
                                : t("Видалити це замовлення повністю? На Новій Пошті цю ЕН уже не скасувати (здано/видано), а тут воно пропаде і з обороту/прибутку в «Огляді». Дію не можна скасувати."),
                              () => deleteOrder(o.id)
                            )
                          }
                        >
                          <X size={11} />
                        </button>
                        <button
                          className="icon-btn"
                          title={t("В архів (оборот і прибуток лишаються враховані в Огляді, можна повернути)")}
                          style={{
                            marginLeft: 5,
                            verticalAlign: "middle",
                            width: "auto",
                            padding: "2px 6px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            fontSize: 10.5,
                          }}
                          onClick={() => archiveOrder(o.id)}
                        >
                          <Archive size={11} /> {t("в архів")}
                        </button>
                        {connectedTypes.has("checkbox") && (
                          <button
                            className="icon-btn"
                            title={o.checkboxReceipt ? t("Чек уже створено — переглянути") : t("Створити фіскальний чек через Checkbox (картка/безготівка)")}
                            style={{ marginLeft: 5, verticalAlign: "middle", width: "auto", padding: "2px 6px", display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, opacity: receiptBusyOrderId === o.id ? 0.5 : 1, pointerEvents: receiptBusyOrderId === o.id ? "none" : "auto" }}
                            onClick={() => (o.checkboxReceipt ? viewCheckboxReceipt(o.id) : createCheckboxReceipt(o.id))}
                          >
                            <Receipt size={11} /> {o.checkboxReceipt ? t("чек") : t("Чек")}
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <button
                          className="icon-btn"
                          title={t("Створити ЕН напряму через Нову Пошту — не через відділення")}
                          style={{ fontSize: 11, color: "var(--amber)", display: "inline-flex", alignItems: "center", gap: 3, width: "auto", padding: "2px 6px" }}
                          onClick={() => openTtnForm(o)}
                        >
                          <Send size={10} /> {t("Створити ТТН")}
                        </button>
                        <button
                          className="icon-btn"
                          title={t("Видалити замовлення (напр. тестове/помилкове)")}
                          style={{ marginLeft: 5, verticalAlign: "middle" }}
                          onClick={() =>
                            askConfirm(t("Видалити це замовлення повністю? Дію не можна скасувати."), () => deleteOrder(o.id))
                          }
                        >
                          <X size={11} />
                        </button>
                      </>
                    )}
                  </td>
                  <td>
                    {orderProductLabel(o)}
                    {o.chat?.category === "partner" && (
                      <span
                        title={t("Замовлення від дропера")}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          marginLeft: 6,
                          fontSize: 10,
                          color: "var(--amber)",
                          border: "1px solid var(--amber)",
                          borderRadius: 4,
                          padding: "1px 4px",
                          verticalAlign: "middle",
                        }}
                      >
                        <Handshake size={9} style={{ marginRight: 2 }} /> {t("дроп")}
                      </span>
                    )}
                  </td>
                  <td style={{ color: "var(--text-muted)" }}>{o.city || "—"}</td>
                  {/* codAmount — реальний накладений платіж, не сума продажу (amount) —
                      той самий фікс, що й у таблиці архіву вище. */}
                  <td className="num">{fmt(o.codAmount ?? o.amount)} ₴</td>
                  <td className="num" style={{ color: "var(--text-faint)" }}>
                    {o.status === "refused" ? (
                      <input
                        className="cost-input"
                        type="number"
                        style={{ width: 80, textAlign: "right" }}
                        title={t("Скільки фактично коштувала доставка туди-назад (0 — якщо доставку оплатив хтось інший, напр. дропер)")}
                        value={o.deliveryFee ?? ""}
                        placeholder="0"
                        onChange={(e) => updateDeliveryFee(o.id, e.target.value === "" ? 0 : Number(e.target.value))}
                      />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <span className="status-pill" style={{ color: s.fg }}>
                      {o.status === "refused" ? (
                        <RotateCcw size={11} />
                      ) : (
                        <CircleDot size={11} />
                      )}
                      {/* "Нове" стосується замовлення без РЕАЛЬНОЇ ЕН — якщо є, показуємо
                          "Створено" (код статусу 1/2 — ще не в дорозі). Раніше перевіряли
                          лише o.ttn — але ttn буває й БЕЗ реальної накладної на Новій Пошті
                          (перенесений трек-номер зі старої CRM через "Імпорт з інших CRM",
                          чи з ttn-колонки Excel/CSV-імпорту). npDocRef з'являється лише як
                          результат РЕАЛЬНОГО createInternetDocument — той самий принцип,
                          що вже на бекенді (orders.js/index.js/novaposhta.js фільтрують
                          саме по npDocRef). Живий кейс: FOTONX бачив "Створено" на
                          замовленнях, хоча Нову Пошту в CRM узагалі не підключав. */}
                      {o.status === "new" && o.npDocRef ? t("Створено") : t(s.label)}
                    </span>
                    {/* Склад: при відмові товар повертається не одразу, а коли відправник
                        фактично забрав посилку назад (нове правило складу — stockOnCreate). */}
                    {o.status === "refused" && o.stockOnCreate && (
                      o.stockReturnedAt ? (
                        <div style={{ fontSize: 10.5, color: "var(--green)", marginTop: 3 }}>{t("Товар повернуто на склад")}</div>
                      ) : (
                        <div
                          className="nav-item"
                          style={{ display: "inline-flex", fontSize: 10.5, padding: "2px 7px", marginTop: 3, border: "1px solid var(--border)", ...busyStyle(`return:${o.id}`) }}
                          title={t("Посилку повернули тобі й вона в тебе на руках — поверни товар на склад. Якщо Нова Пошта покаже отримання сама, це станеться автоматично.")}
                          onClick={() => confirmOrderReturn(o.id)}
                        >
                          {t("Повернення отримано")}
                        </div>
                      )
                    )}
                  </td>
                </tr>
              );
            })}
            {orders.filter((o) => o.id === ttnFormOrderId).map((o) => (
              <tr key={`ttn-form-${o.id}`}>
                <td colSpan={6} style={{ background: "var(--panel-2)", padding: "12px 14px" }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                      className="cost-input"
                      placeholder={t("Ім'я отримувача")}
                      value={ttnForm.firstName}
                      onChange={(e) => setTtnForm((f) => ({ ...f, firstName: e.target.value }))}
                    />
                    <input
                      className="cost-input"
                      placeholder={t("Прізвище")}
                      style={{ width: 110 }}
                      value={ttnForm.lastName}
                      onChange={(e) => setTtnForm((f) => ({ ...f, lastName: e.target.value }))}
                    />
                    <input
                      className="cost-input"
                      placeholder={t("Телефон (380...)")}
                      style={{ width: 140 }}
                      value={ttnForm.phone}
                      onChange={(e) => setTtnForm((f) => ({ ...f, phone: e.target.value }))}
                    />
                    <div style={{ position: "relative" }}>
                      <input
                        className="cost-input"
                        placeholder={t("Місто отримувача")}
                        style={{ width: 150 }}
                        value={ttnForm.cityQuery}
                        onChange={(e) => {
                          const q = e.target.value;
                          setTtnForm((f) => ({ ...f, cityQuery: q, cityRef: "", cityName: "" }));
                          searchNpCities(q);
                        }}
                      />
                      {npCityResults.length > 0 && !ttnForm.cityRef && (
                        <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 200, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                          {npCityResults.map((c) => (
                            <div
                              key={c.ref}
                              style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                              onClick={() => {
                                setTtnForm((f) => ({ ...f, cityRef: c.ref, cityName: c.name, cityQuery: c.name, warehouseRef: "", warehouseQuery: "" }));
                                setNpCityResults([]);
                                setNpWarehouseResults([]);
                              }}
                            >
                              {c.name} <span style={{ color: "var(--text-faint)" }}>{c.area}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      {DELIVERY_TYPES.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          className="icon-btn"
                          style={{
                            width: "auto",
                            padding: "3px 8px",
                            fontSize: 11,
                            border: `1px solid ${ttnForm.deliveryType === opt.key ? "var(--amber)" : "var(--border)"}`,
                            color: ttnForm.deliveryType === opt.key ? "var(--amber)" : "var(--text-faint)",
                          }}
                          onClick={() => {
                            setTtnForm((f) => ({ ...f, ...EMPTY_RECIPIENT_ADDRESS, deliveryType: opt.key }));
                            setNpWarehouseResults([]);
                            setNpStreetResults([]);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {ttnForm.deliveryType !== "address" ? (
                      <div style={{ position: "relative" }}>
                        <input
                          className="cost-input"
                          placeholder={
                            ttnForm.cityRef
                              ? ttnForm.deliveryType === "postomat"
                                ? t("Поштомат (номер або вулиця)")
                                : t("Відділення (номер або вулиця)")
                              : t("Спочатку місто")
                          }
                          style={{ width: 180 }}
                          disabled={!ttnForm.cityRef}
                          value={ttnForm.warehouseQuery}
                          onChange={(e) => {
                            const q = e.target.value;
                            setTtnForm((f) => ({ ...f, warehouseQuery: q, warehouseRef: "" }));
                            searchNpWarehouses(ttnForm.cityRef, q, ttnForm.cityName);
                          }}
                        />
                        {npWarehouseSearchError && !ttnForm.warehouseRef && (
                          <p style={{ color: "var(--red)", fontSize: 11, marginTop: 3 }}>
                            {t("Пошук відділень не вдався (Нова Пошта тимчасово не відповідає) — спробуй ще раз за хвилину: {{error}}", {
                              error: npWarehouseSearchError,
                            })}
                          </p>
                        )}
                        {filterByCategory(npWarehouseResults, ttnForm.deliveryType).length > 0 && !ttnForm.warehouseRef && (
                          <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 260, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                            {filterByCategory(npWarehouseResults, ttnForm.deliveryType).map((w) => (
                              <div
                                key={w.ref}
                                style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                                onClick={() => {
                                  setTtnForm((f) => ({ ...f, warehouseRef: w.ref, warehouseDescription: w.description, warehouseQuery: w.description }));
                                  setNpWarehouseResults([]);
                                }}
                              >
                                {w.description}
                                {w.cityDescription && (
                                  <span style={{ color: "var(--amber)", marginLeft: 4 }}>({w.cityDescription})</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <div style={{ position: "relative" }}>
                          <input
                            className="cost-input"
                            placeholder={ttnForm.cityRef ? t("Вулиця") : t("Спочатку місто")}
                            style={{ width: 150 }}
                            disabled={!ttnForm.cityRef}
                            value={ttnForm.streetQuery}
                            onChange={(e) => {
                              const q = e.target.value;
                              setTtnForm((f) => ({ ...f, streetQuery: q, streetRef: "" }));
                              searchNpStreets(ttnForm.cityRef, q);
                            }}
                          />
                          {npStreetResults.length > 0 && !ttnForm.streetRef && (
                            <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 200, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                              {npStreetResults.map((s) => (
                                <div
                                  key={s.ref}
                                  style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                                  onClick={() => {
                                    setTtnForm((f) => ({ ...f, streetRef: s.ref, streetName: s.name, streetQuery: s.name }));
                                    setNpStreetResults([]);
                                  }}
                                >
                                  {s.name}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <input
                          className="cost-input"
                          placeholder={t("Буд.")}
                          style={{ width: 60 }}
                          value={ttnForm.buildingNumber}
                          onChange={(e) => setTtnForm((f) => ({ ...f, buildingNumber: e.target.value }))}
                        />
                        <input
                          className="cost-input"
                          placeholder={t("Кв. (опц.)")}
                          style={{ width: 80 }}
                          value={ttnForm.flat}
                          onChange={(e) => setTtnForm((f) => ({ ...f, flat: e.target.value }))}
                        />
                      </>
                    )}
                    <input
                      className="cost-input"
                      type="number"
                      step="0.1"
                      placeholder={t("Вага, кг")}
                      style={{ width: 90 }}
                      value={ttnForm.weight}
                      onChange={(e) => setTtnForm((f) => ({ ...f, weight: e.target.value }))}
                    />
                    <input
                      className="cost-input"
                      type="number"
                      placeholder={t("Накладений платіж, ₴")}
                      style={{ width: 150 }}
                      value={ttnForm.codAmount}
                      onChange={(e) => setTtnForm((f) => ({ ...f, codAmount: e.target.value }))}
                    />
                    <label
                      className="nav-item"
                      style={{ display: "inline-flex", alignItems: "center", gap: 5, cursor: "pointer" }}
                      title={t("Клієнт частину чи всю суму вже переказав напряму (не через накладений платіж) — оціночна вартість рахується як повна ціна продажу")}
                    >
                      <input
                        type="checkbox"
                        checked={ttnForm.hasPrepay}
                        onChange={(e) => setTtnForm((f) => ({ ...f, hasPrepay: e.target.checked }))}
                      />
                      {t("Була передоплата")}
                    </label>
                    <input
                      className="cost-input"
                      placeholder={o.product?.name || t("Опис")}
                      style={{ width: 150 }}
                      value={ttnForm.description}
                      onChange={(e) => setTtnForm((f) => ({ ...f, description: e.target.value }))}
                      onBlur={() => {
                        if (!ttnForm.description.trim()) {
                          setTtnForm((f) => ({ ...f, description: o.product?.name || "" }));
                        }
                      }}
                    />
                    {business?.serviceStuffEnabled && supplyItems.length > 0 && (
                      <SupplyShipmentPreview
                        supplyItems={supplyItems}
                        productQty={buildProductQtyMap(o.productId, o.qty, o.extraItems)}
                        pick={ttnForm.supplyPick}
                        onPickChange={(id, on) =>
                          setTtnForm((f) => ({ ...f, supplyPick: { ...(f.supplyPick || {}), [id]: on ? 1 : 0 } }))
                        }
                        t={t}
                      />
                    )}
                    <div className="nav-item" style={{ display: "inline-flex" }} onClick={() => !ttnCreating && submitCreateTtn(o.id)}>
                      {ttnCreating ? t("Створюю…") : t("Створити ТТН")}
                    </div>
                    <div className="nav-item" style={{ display: "inline-flex" }} onClick={() => setTtnFormOrderId(null)}>
                      {t("Скасувати")}
                    </div>
                  </div>
                  {ttnForm.hasPrepay && (ttnForm.codAmount === "" || Number(ttnForm.codAmount) >= Number(o.amount)) && (
                    <p style={{ color: "var(--red)", fontSize: 12, marginTop: 6 }}>
                      {ttnForm.codAmount === ""
                        ? t("При передоплаті вкажи накладений платіж явно (навіть 0 — для повної передоплати) — меншим за оціночну вартість")
                        : t("При передоплаті «Оціночна вартість» має бути БІЛЬШОЮ за «Накладений платіж» (на суму передоплати — повна чи мінімалка на кшталт 100–150 ₴). Зараз накладений платіж не менший за оціночну вартість.")}
                    </p>
                  )}
                  {ttnError && <p style={{ color: "var(--red)", fontSize: 12, marginTop: 6 }}>{ttnError}</p>}
                </td>
              </tr>
            ))}
            {npShipments.map((s) => {
              const npStatus = classifyNpShipment(s);
              const stateColor =
                npStatus === "refused" ? "var(--red)" : npStatus === "delivered" ? "var(--green)" : npStatus === "arrived" ? "#4FD1C5" : "var(--text-faint)";
              return (
                <tr key={s.ttn}>
                  <td className="num" style={{ color: "var(--text-muted)" }}>
                    {s.ttn}
                    {/* Раніше тут була лише ОДНА кнопка (спочатку "×", потім я замінив її
                        на "в архів") — але в таблиці замовлень (вище) це завжди ДВІ окремі
                        кнопки поспіль (X, потім Archive), і власник очікував той самий
                        вигляд тут для консистентності. Обидві тут ведуть до того самого
                        dismissNpShipment — для НП-накладних без Order у CRM нема окремої
                        дії "видалити назавжди" (є лише єдиний бекенд-ендпоінт, що переносить
                        у npDismissedShipment і повертається кнопкою "Розархівувати" у вкладці
                        "Архів") — тож обидві кнопки просто виконують ту саму архівацію, лише
                        візуально повторюють знайомий власнику стек з таблиці замовлень. */}
                    <button
                      className="icon-btn"
                      title={t("Прибрати зі списку (переносить у «Архів», звідки можна повернути)")}
                      style={{ marginLeft: 5, verticalAlign: "middle" }}
                      onClick={() => dismissNpShipment(s.ttn)}
                    >
                      <X size={11} />
                    </button>
                    <button
                      className="icon-btn"
                      title={t("В архів (можна повернути назад у вкладці «Архів»)")}
                      style={{
                        marginLeft: 5,
                        verticalAlign: "middle",
                        width: "auto",
                        padding: "2px 6px",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        fontSize: 10.5,
                      }}
                      onClick={() => dismissNpShipment(s.ttn)}
                    >
                      <Archive size={11} /> {t("в архів")}
                    </button>
                  </td>
                  <td>{s.description || "—"}</td>
                  <td style={{ color: "var(--text-muted)" }}>
                    {s.cityRecipient || "—"}
                    {s.recipientName && (
                      <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{s.recipientName}</div>
                    )}
                  </td>
                  <td className="num">{fmt(s.cost)} ₴</td>
                  <td className="num" style={{ color: "var(--text-faint)" }}>—</td>
                  <td>
                    <span className="status-pill" style={{ color: stateColor }}>
                      <CircleDot size={11} /> {s.stateName || "—"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </>
  );
}
