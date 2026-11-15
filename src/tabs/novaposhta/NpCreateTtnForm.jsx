import { Plus, X } from "lucide-react";
import { SupplyShipmentPreview } from "../../components/SupplyShipmentPreview.jsx";
import { buildProductQtyMap } from "../../lib/domain.js";

// Повна форма створення замовлення й накладної: товар, вага, отримувач, оплата.
// Частина вкладки «Нова Пошта»: лише розмітка, стан і обробники приходять пропсами.
export function NpCreateTtnForm({
  business, DELIVERY_TYPES, EMPTY_RECIPIENT_ADDRESS, filterByCategory, npCityResults, npShowArchive, npStreetResults,
  npWarehouseResults, npWarehouseSearchError, products, quickTtnCreating, quickTtnError, quickTtnForm,
  searchNpCities, searchNpStreets, searchNpWarehouses, setNpCityResults, setNpStreetResults, setNpWarehouseResults,
  setQuickTtnChatId, setQuickTtnForm, setShowQuickTtnForm, showQuickTtnForm, submitQuickTtn, supplyItems, t,
}) {
  return (
    <>
      {!npShowArchive && showQuickTtnForm && (
        <div className="panel" style={{ padding: "12px 14px", marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <select
              className="cost-input"
              style={{ width: 140 }}
              value={quickTtnForm.productId}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, productId: e.target.value }))}
            >
              <option value="">{t("Товар…")}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              className="cost-input"
              type="number"
              min="1"
              title={t("Кількість")}
              style={{ width: 48 }}
              value={quickTtnForm.qty}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, qty: e.target.value }))}
            />
            <button
              type="button"
              className="icon-btn"
              title={t("Додати ще один товар у цю накладну")}
              onClick={() => setQuickTtnForm((f) => ({ ...f, extraItems: [...f.extraItems, { productId: "", qty: "1" }] }))}
            >
              <Plus size={13} />
            </button>
            <input
              className="cost-input"
              type="number"
              placeholder={t("Оціночна вартість, ₴")}
              style={{ width: 90 }}
              value={quickTtnForm.amount}
              onChange={(e) => {
                const val = e.target.value;
                setQuickTtnForm((f) => ({
                  ...f,
                  amount: val,
                  // Накладений платіж типово дорівнює оціночній вартості — не змушуємо
                  // вписувати те саме число двічі. Але щойно власник сам поправив накладений
                  // платіж (напр. на 0 при повній передоплаті) — цей рядок більше його не чіпає.
                  codAmount: f.codAmount === "" || f.codAmount === f.amount ? val : f.codAmount,
                }));
              }}
            />
            <input
              className="cost-input"
              placeholder={t("Ім'я отримувача")}
              value={quickTtnForm.firstName}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, firstName: e.target.value }))}
            />
            <input
              className="cost-input"
              placeholder={t("Прізвище")}
              style={{ width: 110 }}
              value={quickTtnForm.lastName}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, lastName: e.target.value }))}
            />
            <input
              className="cost-input"
              placeholder={t("Телефон (380...)")}
              style={{ width: 140 }}
              value={quickTtnForm.phone}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, phone: e.target.value }))}
            />
            <div style={{ position: "relative" }}>
              <input
                className="cost-input"
                placeholder={t("Місто отримувача")}
                style={{ width: 150 }}
                value={quickTtnForm.cityQuery}
                onChange={(e) => {
                  const q = e.target.value;
                  setQuickTtnForm((f) => ({ ...f, cityQuery: q, cityRef: "", cityName: "" }));
                  searchNpCities(q);
                }}
              />
              {npCityResults.length > 0 && !quickTtnForm.cityRef && (
                <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 200, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                  {npCityResults.map((c) => (
                    <div
                      key={c.ref}
                      style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                      onClick={() => {
                        setQuickTtnForm((f) => ({ ...f, cityRef: c.ref, cityName: c.name, cityQuery: c.name, warehouseRef: "", warehouseQuery: "" }));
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
                    border: `1px solid ${quickTtnForm.deliveryType === opt.key ? "var(--green)" : "var(--border)"}`,
                    color: quickTtnForm.deliveryType === opt.key ? "var(--green)" : "var(--text-faint)",
                  }}
                  onClick={() => {
                    setQuickTtnForm((f) => ({ ...f, ...EMPTY_RECIPIENT_ADDRESS, deliveryType: opt.key }));
                    setNpWarehouseResults([]);
                    setNpStreetResults([]);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {quickTtnForm.deliveryType !== "address" ? (
              <div style={{ position: "relative" }}>
                <input
                  className="cost-input"
                  placeholder={
                    quickTtnForm.cityRef
                      ? quickTtnForm.deliveryType === "postomat"
                        ? t("Поштомат (номер або вулиця)")
                        : t("Відділення (номер або вулиця)")
                      : t("Спочатку місто")
                  }
                  style={{ width: 180 }}
                  disabled={!quickTtnForm.cityRef}
                  value={quickTtnForm.warehouseQuery}
                  onChange={(e) => {
                    const q = e.target.value;
                    setQuickTtnForm((f) => ({ ...f, warehouseQuery: q, warehouseRef: "" }));
                    searchNpWarehouses(quickTtnForm.cityRef, q, quickTtnForm.cityName);
                  }}
                />
                {npWarehouseSearchError && !quickTtnForm.warehouseRef && (
                  <p style={{ color: "var(--red)", fontSize: 11, marginTop: 3 }}>
                    {t("Пошук відділень не вдався (Нова Пошта тимчасово не відповідає) — спробуй ще раз за хвилину: {{error}}", {
                      error: npWarehouseSearchError,
                    })}
                  </p>
                )}
                {filterByCategory(npWarehouseResults, quickTtnForm.deliveryType).length > 0 && !quickTtnForm.warehouseRef && (
                  <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 260, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                    {filterByCategory(npWarehouseResults, quickTtnForm.deliveryType).map((w) => (
                      <div
                        key={w.ref}
                        style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                        onClick={() => {
                          setQuickTtnForm((f) => ({ ...f, warehouseRef: w.ref, warehouseDescription: w.description, warehouseQuery: w.description }));
                          setNpWarehouseResults([]);
                        }}
                      >
                        {w.description}
                        {/* cityDescription — заповнено лише коли в самому набраному місті нема
                            жодного власного відділення, і бекенд знайшов те, що фактично в
                            ІНШОМУ місті обслуговує цей населений пункт (див. searchWarehouses) —
                            без цього напису виглядало б, ніби відділення в тому ж місті. */}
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
                    placeholder={quickTtnForm.cityRef ? t("Вулиця") : t("Спочатку місто")}
                    style={{ width: 150 }}
                    disabled={!quickTtnForm.cityRef}
                    value={quickTtnForm.streetQuery}
                    onChange={(e) => {
                      const q = e.target.value;
                      setQuickTtnForm((f) => ({ ...f, streetQuery: q, streetRef: "" }));
                      searchNpStreets(quickTtnForm.cityRef, q);
                    }}
                  />
                  {npStreetResults.length > 0 && !quickTtnForm.streetRef && (
                    <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 200, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                      {npStreetResults.map((s) => (
                        <div
                          key={s.ref}
                          style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                          onClick={() => {
                            setQuickTtnForm((f) => ({ ...f, streetRef: s.ref, streetName: s.name, streetQuery: s.name }));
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
                  value={quickTtnForm.buildingNumber}
                  onChange={(e) => setQuickTtnForm((f) => ({ ...f, buildingNumber: e.target.value }))}
                />
                <input
                  className="cost-input"
                  placeholder={t("Кв. (опц.)")}
                  style={{ width: 80 }}
                  value={quickTtnForm.flat}
                  onChange={(e) => setQuickTtnForm((f) => ({ ...f, flat: e.target.value }))}
                />
              </>
            )}
            <input
              className="cost-input"
              type="number"
              step="0.1"
              placeholder={t("Вага, кг")}
              style={{ width: 90 }}
              value={quickTtnForm.weight}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, weight: e.target.value }))}
            />
            <input
              className="cost-input"
              type="number"
              placeholder={t("Накладений платіж, ₴")}
              style={{ width: 150 }}
              value={quickTtnForm.codAmount}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, codAmount: e.target.value }))}
            />
            <label
              className="nav-item"
              style={{ display: "inline-flex", alignItems: "center", gap: 5, cursor: "pointer" }}
              title={t("Клієнт частину чи всю суму вже переказав напряму (не через накладений платіж) — оціночна вартість рахується як повна ціна продажу")}
            >
              <input
                type="checkbox"
                checked={quickTtnForm.hasPrepay}
                onChange={(e) => setQuickTtnForm((f) => ({ ...f, hasPrepay: e.target.checked }))}
              />
              {t("Була передоплата")}
            </label>
            <input
              className="cost-input"
              placeholder={products.find((p) => p.id === quickTtnForm.productId)?.name || t("Опис")}
              style={{ width: 150 }}
              value={quickTtnForm.description}
              onChange={(e) => setQuickTtnForm((f) => ({ ...f, description: e.target.value }))}
              onBlur={() => {
                if (!quickTtnForm.description.trim()) {
                  const names = [quickTtnForm.productId, ...quickTtnForm.extraItems.map((i) => i.productId)]
                    .map((id) => products.find((p) => p.id === id)?.name)
                    .filter(Boolean);
                  setQuickTtnForm((f) => ({ ...f, description: names.join(" + ") }));
                }
              }}
            />
            {business?.serviceStuffEnabled && supplyItems.length > 0 && (
              <SupplyShipmentPreview
                supplyItems={supplyItems}
                productQty={buildProductQtyMap(quickTtnForm.productId, quickTtnForm.qty, quickTtnForm.extraItems)}
                pick={quickTtnForm.supplyPick}
                onPickChange={(id, on) =>
                  setQuickTtnForm((f) => ({ ...f, supplyPick: { ...(f.supplyPick || {}), [id]: on ? 1 : 0 } }))
                }
                t={t}
              />
            )}
            <div className="nav-item" style={{ display: "inline-flex" }} onClick={() => !quickTtnCreating && submitQuickTtn()}>
              {quickTtnCreating ? t("Створюю…") : t("Створити ТТН")}
            </div>
            <div
              className="nav-item"
              style={{ display: "inline-flex" }}
              onClick={() => {
                setShowQuickTtnForm(false);
                setQuickTtnChatId(null);
              }}
            >
              {t("Скасувати")}
            </div>
          </div>
          {quickTtnForm.extraItems.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
              {quickTtnForm.extraItems.map((item, idx) => (
                <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <select
                    className="cost-input"
                    style={{ width: 140 }}
                    value={item.productId}
                    onChange={(e) => {
                      const productId = e.target.value;
                      setQuickTtnForm((f) => ({
                        ...f,
                        extraItems: f.extraItems.map((it, i) => (i === idx ? { ...it, productId } : it)),
                      }));
                    }}
                  >
                    <option value="">{t("Товар…")}</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="cost-input"
                    type="number"
                    min="1"
                    title={t("Кількість")}
                    style={{ width: 48 }}
                    value={item.qty}
                    onChange={(e) => {
                      const qty = e.target.value;
                      setQuickTtnForm((f) => ({
                        ...f,
                        extraItems: f.extraItems.map((it, i) => (i === idx ? { ...it, qty } : it)),
                      }));
                    }}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    title={t("Прибрати цей товар")}
                    onClick={() => setQuickTtnForm((f) => ({ ...f, extraItems: f.extraItems.filter((_, i) => i !== idx) }))}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {quickTtnForm.hasPrepay &&
            quickTtnForm.amount !== "" &&
            (quickTtnForm.codAmount === "" || Number(quickTtnForm.codAmount) >= Number(quickTtnForm.amount)) && (
              <p style={{ color: "var(--red)", fontSize: 12, marginTop: 6 }}>
                {quickTtnForm.codAmount === ""
                  ? t("При передоплаті вкажи накладений платіж явно (навіть 0 — для повної передоплати) — меншим за оціночну вартість")
                  : t("При передоплаті «Оціночна вартість» має бути БІЛЬШОЮ за «Накладений платіж» (на суму передоплати — повна чи мінімалка на кшталт 100–150 ₴). Зараз накладений платіж не менший за оціночну вартість.")}
              </p>
            )}
          {quickTtnError && <p style={{ color: "var(--red)", fontSize: 12, marginTop: 6 }}>{quickTtnError}</p>}
        </div>
      )}
    </>
  );
}
