import { ChevronRight, Link2, Plus, TriangleAlert, X } from "lucide-react";

// Сторінка «Матеріали»: коробки, подарунки, стікери — категорії, прив'язка до товарів, залишки.
// Частина вкладки «Товари»: лише розмітка, стан і обробники приходять пропсами.
export function SuppliesSection({
  addSupplyCategory, addSupplyItem, business, commitSupplyProduct, commitSupplyQtyPerShipment, commitSupplyStock,
  deleteSupplyItem, editSupplyStock, newSupplyCategory, newSupplyCategoryName, newSupplyCost, newSupplyName,
  newSupplyProductId, newSupplyQtyPerShipment, newSupplyStock, newSupplyVariant, productFilter, products,
  removeSupplyCategory, reorderBySupplyItemId, setNewSupplyCategory, setNewSupplyCategoryName, setNewSupplyCost,
  setNewSupplyName, setNewSupplyProductId, setNewSupplyQtyPerShipment, setNewSupplyStock, setNewSupplyVariant,
  setProductFilter, setSupplyItemsCategoryFilter, setSupplyItemsOutOfStockOnly, setSupplyItemsSearch,
  setSupplyReorderOpen, supplyBindableCategories, supplyCategories, supplyItems, supplyItemsCategoryFilter,
  supplyItemsOutOfStockOnly, supplyItemsSearch, supplyReorderAnalysis, supplyReorderOpen, t, toggleCategoryBinding,
}) {
  return (
    <>
      {productFilter === "supplies" && (
                    <>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <div
                      className="nav-item"
                      style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                      onClick={() => setProductFilter("all")}
                    >
                      ← {t("До товарів")}
                    </div>
                  </div>
                  <p className="page-sub">
        {t("Коробки, чохли-подарунки, стікери тощо — окремо від основного каталогу товарів.")}
      </p>

      {business?.reorderAnalysisEnabled && supplyReorderAnalysis?.items?.length > 0 && (
        <div className="panel" style={{ marginBottom: 14 }}>
          <div
            className="panel-head"
            style={{ cursor: "pointer", alignItems: "center", marginBottom: supplyReorderOpen ? 12 : 0 }}
            onClick={() => setSupplyReorderOpen((v) => !v)}
          >
            <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7, lineHeight: 1 }}>
              <TriangleAlert size={15} style={{ flexShrink: 0 }} />{" "}
              <span style={{ lineHeight: 1 }}>{t("Перезамовлення матеріалів — {{n}} матеріал(ів) варто перевірити", { n: supplyReorderAnalysis.items.length })}</span>
            </div>
            <ChevronRight
              size={15}
              style={{
                flexShrink: 0,
                color: "var(--text-faint)",
                transform: supplyReorderOpen ? "rotate(90deg)" : "rotate(0deg)",
                transition: "transform 0.15s ease",
              }}
            />
          </div>
          {supplyReorderOpen && (
            <div>
              {supplyReorderAnalysis.items.map((it) => (
                <div
                  key={it.supplyItemId}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                    padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5,
                  }}
                >
                  <div>
                    <b>{it.name}</b>
                    <span style={{ color: "var(--text-muted)" }}> · {t(it.category)}</span>
                    {it.variant && <span style={{ color: "var(--text-faint)" }}> · {it.variant}</span>}
                    {it.productName && <span style={{ color: "var(--text-muted)" }}> · {t("лише для")} {it.productName}</span>}
                    {it.approximate && (
                      <span style={{ color: "var(--text-faint)", fontSize: 11 }} title={t("«Вибирати із категорії» — точно невідомо, який саме варіант береться в кожну посилку, тож витрату ділимо порівну між варіантами цієї категорії")}>
                        {" "}({t("оцінка")})
                      </span>
                    )}
                    {it.accelerating && (
                      <span style={{ color: "var(--amber)", fontSize: 11, marginLeft: 6 }} title={t("Продажі останнім часом пришвидшились")}>
                        ⚡ {t("прискорилось")}
                      </span>
                    )}
                    <div style={{ color: "var(--text-faint)", fontSize: 11.5 }}>
                      {t("Витрачено за {{w}} дн.: {{n}} шт · На складі: {{s}}", { w: it.windowDays, n: it.usedInWindow, s: it.currentStock })}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    {it.daysLeft != null ? (
                      <div style={{ color: it.reorderNow ? "var(--red)" : "var(--text)" }}>
                        {t("~{{d}} днів запасу", { d: it.daysLeft })}
                      </div>
                    ) : (
                      <div style={{ color: "var(--text-faint)" }}>{t("немає витрати")}</div>
                    )}
                    {it.reorderNow && (
                      <div style={{ color: "var(--amber)", fontWeight: 600 }}>
                        {t("замовити ~{{q}} шт зараз", { q: it.recommendedQty })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="panel" style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 3 }}>{t("Категорії матеріалів")}</div>
        <p className="panel-note" style={{ margin: "0 0 8px", lineHeight: 1.5 }}>
          {t("Значок 🔗 біля категорії — дозволити прив'язку матеріалу цієї категорії до конкретного товару (напр. «цей чохол — лише під AirPods Pro 2», він спишеться лише в накладних саме з цим товаром). Не всім категоріям це потрібно — за замовчуванням вимкнено для кожної.")}
        </p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          {supplyCategories.map((c) => {
            const bindable = supplyBindableCategories.includes(c);
            return (
              <div
                key={c}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 2,
                  padding: "4px 6px 4px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--border)",
                  fontSize: 12.5,
                }}
              >
                {t(c)}
                <button
                  title={
                    bindable
                      ? t("Прив'язка до товару увімкнена для цієї категорії — натисни, щоб вимкнути")
                      : t("Дозволити прив'язку матеріалу цієї категорії до конкретного товару")
                  }
                  onClick={() => toggleCategoryBinding(c, !bindable)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 18,
                    height: 18,
                    marginLeft: 4,
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    color: bindable ? "var(--green)" : "var(--text-faint)",
                    opacity: bindable ? 1 : 0.45,
                    cursor: "pointer",
                  }}
                >
                  <Link2 size={12} />
                </button>
                <button
                  title={t("Прибрати категорію")}
                  disabled={supplyCategories.length <= 1}
                  onClick={() => removeSupplyCategory(c)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 18,
                    height: 18,
                    marginLeft: 2,
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    color: "var(--text-faint)",
                    cursor: supplyCategories.length <= 1 ? "default" : "pointer",
                    opacity: supplyCategories.length <= 1 ? 0.35 : 1,
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="cost-input"
            style={{ width: 200 }}
            placeholder={t("Нова категорія")}
            value={newSupplyCategoryName}
            onChange={(e) => setNewSupplyCategoryName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addSupplyCategory()}
          />
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: newSupplyCategoryName.trim() ? 1 : 0.5 }}
            onClick={addSupplyCategory}
          >
            <Plus size={13} style={{ marginRight: 4 }} /> {t("Додати")}
          </div>
        </div>
      </div>

      <div className="panel">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <input
            className="cost-input"
            style={{ width: 150 }}
            placeholder={t("Назва")}
            value={newSupplyName}
            onChange={(e) => setNewSupplyName(e.target.value)}
          />
          <select
            className="cost-input"
            style={{ width: "auto" }}
            value={newSupplyCategory}
            onChange={(e) => {
              setNewSupplyCategory(e.target.value);
              // Прив'язка до товару могла бути дозволена лише в попередній категорії —
              // не тягнемо вибраний товар у категорію, де прив'язка вимкнена.
              if (!supplyBindableCategories.includes(e.target.value)) setNewSupplyProductId("");
            }}
          >
            {supplyCategories.map((c) => (
              <option key={c} value={c}>{t(c)}</option>
            ))}
          </select>
          <input
            className="cost-input"
            style={{ width: 150 }}
            placeholder={t("Варіант (колір/модель)")}
            value={newSupplyVariant}
            onChange={(e) => setNewSupplyVariant(e.target.value)}
          />
          <input
            className="cost-input"
            type="number"
            style={{ width: 80 }}
            placeholder={t("На складі")}
            value={newSupplyStock}
            onChange={(e) => setNewSupplyStock(e.target.value)}
          />
          <input
            className="cost-input"
            type="number"
            style={{ width: 110 }}
            placeholder={t("Собівартість, грн")}
            title={t("Собівартість однієї штуки матеріалу — віднімається від прибутку посилок")}
            value={newSupplyCost}
            onChange={(e) => setNewSupplyCost(e.target.value)}
          />
          {supplyBindableCategories.includes(newSupplyCategory) && (
            <select
              className="cost-input"
              style={{ width: 170 }}
              value={newSupplyProductId}
              onChange={(e) => setNewSupplyProductId(e.target.value)}
            >
              <option value="">{t("Будь-який товар")}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: newSupplyName.trim() ? 1 : 0.5 }}
            onClick={addSupplyItem}
          >
            <Plus size={13} style={{ marginRight: 4 }} /> {t("Додати")}
          </div>
        </div>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center", marginTop: 8, paddingLeft: 2 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer" }}>
            <input
              type="radio"
              name="qps-new"
              checked={newSupplyQtyPerShipment === "" || Number(newSupplyQtyPerShipment) === 0}
              onChange={() => setNewSupplyQtyPerShipment(0)}
            />
            {t("Не списувати")}
          </label>
          <label
            style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer" }}
            title={
              newSupplyProductId
                ? t("Списується стільки разів, скільки одиниць цього товару в накладній (2-3 пари — 2-3 рази)")
                : undefined
            }
          >
            <input
              type="radio"
              name="qps-new"
              checked={Number(newSupplyQtyPerShipment) > 0}
              onChange={() => setNewSupplyQtyPerShipment(1)}
            />
            {t("Обов'язково:")}
            <input
              className="cost-input"
              type="number"
              min={1}
              style={{ width: 48, padding: "1px 4px", fontSize: 11.5 }}
              value={Number(newSupplyQtyPerShipment) > 0 ? newSupplyQtyPerShipment : 1}
              disabled={!(Number(newSupplyQtyPerShipment) > 0)}
              onChange={(e) => setNewSupplyQtyPerShipment(Math.max(1, Math.round(Number(e.target.value) || 1)))}
            />
            {newSupplyProductId ? t("шт на одиницю товару") : t("шт/посилку")}
          </label>
          <label
            style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer" }}
            title={t("У посилку йде рівно одна штука цієї категорії (чохол, наклейка…), а який саме варіант — обирається при створенні накладної")}
          >
            <input
              type="radio"
              name="qps-new"
              checked={Number(newSupplyQtyPerShipment) === -1}
              onChange={() => setNewSupplyQtyPerShipment(-1)}
            />
            {t("Вибирати із категорії")}
          </label>
        </div>

        {supplyItems.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0 4px" }}>
            <input
              className="cost-input"
              style={{ width: 220 }}
              placeholder={t("Пошук за назвою, варіантом, товаром…")}
              value={supplyItemsSearch}
              onChange={(e) => setSupplyItemsSearch(e.target.value)}
            />
            <select
              className="cost-input"
              style={{ width: "auto" }}
              value={supplyItemsCategoryFilter}
              onChange={(e) => setSupplyItemsCategoryFilter(e.target.value)}
            >
              <option value="">{t("Усі категорії")}</option>
              {supplyCategories.map((c) => (
                <option key={c} value={c}>{t(c)}</option>
              ))}
            </select>
            <div
              className={`nav-item ${supplyItemsOutOfStockOnly ? "active" : ""}`}
              style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 10px", border: "1px solid var(--border)" }}
              onClick={() => setSupplyItemsOutOfStockOnly((v) => !v)}
            >
              {t("Немає в наявності")}
            </div>
            {(supplyItemsSearch || supplyItemsCategoryFilter || supplyItemsOutOfStockOnly) && (
              <div
                className="nav-item"
                style={{ display: "inline-flex" }}
                onClick={() => {
                  setSupplyItemsSearch("");
                  setSupplyItemsCategoryFilter("");
                  setSupplyItemsOutOfStockOnly(false);
                }}
              >
                <X size={12} style={{ marginRight: 4 }} /> {t("Скинути")}
              </div>
            )}
          </div>
        )}

        {(() => {
          const q = supplyItemsSearch.trim().toLowerCase();
          const filteredSupplyItems = supplyItems.filter((s) => {
            if (supplyItemsCategoryFilter && s.category !== supplyItemsCategoryFilter) return false;
            if (supplyItemsOutOfStockOnly && Number(s.stock) > 0) return false;
            if (!q) return true;
            const haystack = [s.name, s.variant, t(s.category), s.product?.name].filter(Boolean).join(" ").toLowerCase();
            return haystack.includes(q);
          });
          if (supplyItems.length === 0) return <p className="panel-note">{t("Ще нічого не додано.")}</p>;
          if (filteredSupplyItems.length === 0) return <p className="panel-note">{t("Нічого не знайдено за цим фільтром.")}</p>;
          return filteredSupplyItems.map((s) => {
            // "Днів запасу" для рядка — з того самого reorder-аналізу матеріалів (бекенд:
            // /api/supply-items/reorder-analysis), що й розгорнута панель вище. Там же
            // й фільтр "лише те, що справді пора перезамовляти" — тож текст з'являється
            // не для кожного матеріалу, а так само вибірково, як і для товарів.
            const supplyReorder = reorderBySupplyItemId[s.id];
            const supplyDaysLeft = supplyReorder?.daysLeft ?? null;
            return (
            <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5, gap: 10, flexWrap: "wrap" }}>
              <div>
                <b>{s.name}</b>{" "}
                <span style={{ color: "var(--text-muted)" }}>· {t(s.category)}</span>
                {s.variant && <span style={{ color: "var(--text-faint)" }}> · {s.variant}</span>}
                {s.qtyPerShipment > 0 && (
                  <div style={{ color: "var(--text-faint)", fontSize: 11 }}>
                    {t("{{n}} шт. на кожну посилку", { n: s.qtyPerShipment })}
                    {s.product?.name ? ` · ${t("лише для")} ${s.product.name}` : ""}
                  </div>
                )}
                {supplyDaysLeft != null && (
                  <div style={{ fontSize: 11, color: supplyReorder.reorderNow ? "var(--red)" : "var(--text-faint)" }}>
                    {t("~{{d}} днів запасу", { d: supplyDaysLeft })}
                  </div>
                )}
                {s.cost > 0 && (
                  <span style={{ color: "var(--text-faint)", fontSize: 11, marginLeft: 6 }}>
                    {s.cost} ₴/шт
                  </span>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <input
                    className="cost-input"
                    type="number"
                    style={{ width: 70 }}
                    value={s.stock}
                    onChange={(e) => editSupplyStock(s.id, e.target.value)}
                    onBlur={(e) => commitSupplyStock(s.id, e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                  />
                  <span style={{ fontSize: 9.5, color: "var(--text-faint)" }}>{t("склад")}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, cursor: "pointer" }}>
                    <input
                      type="radio"
                      name={`qps-${s.id}`}
                      checked={s.qtyPerShipment === 0}
                      onChange={() => commitSupplyQtyPerShipment(s.id, 0)}
                    />
                    {t("Не списувати")}
                  </label>
                  <label
                    style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, cursor: "pointer" }}
                    title={
                      s.productId
                        ? t("Списується стільки разів, скільки одиниць цього товару в накладній (2-3 пари — 2-3 рази)")
                        : undefined
                    }
                  >
                    <input
                      type="radio"
                      name={`qps-${s.id}`}
                      checked={s.qtyPerShipment > 0}
                      onChange={() => commitSupplyQtyPerShipment(s.id, s.qtyPerShipment > 0 ? s.qtyPerShipment : 1)}
                    />
                    {t("Обов'язково:")}
                    <input
                      className="cost-input"
                      type="number"
                      min={1}
                      style={{ width: 46, padding: "1px 4px", fontSize: 11 }}
                      value={s.qtyPerShipment > 0 ? s.qtyPerShipment : 1}
                      disabled={s.qtyPerShipment <= 0}
                      onChange={(e) => {
                        const n = Math.max(1, Math.round(Number(e.target.value) || 1));
                        commitSupplyQtyPerShipment(s.id, n);
                      }}
                    />
                    {s.productId ? t("шт на одиницю товару") : t("шт/посилку")}
                  </label>
                  <label
                    style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, cursor: "pointer" }}
                    title={t("У посилку йде рівно одна штука цієї категорії (чохол, наклейка…), а який саме варіант — обирається при створенні накладної")}
                  >
                    <input
                      type="radio"
                      name={`qps-${s.id}`}
                      checked={s.qtyPerShipment === -1}
                      onChange={() => commitSupplyQtyPerShipment(s.id, -1)}
                    />
                    {t("Вибирати із категорії")}
                  </label>
                </div>
                {supplyBindableCategories.includes(s.category) && (
                  <select
                    className="cost-input"
                    style={{ width: 150 }}
                    value={s.productId || ""}
                    onChange={(e) => commitSupplyProduct(s.id, e.target.value)}
                  >
                    <option value="">{t("Будь-який товар")}</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
                <button className="icon-btn" title={t("Прибрати")} onClick={() => deleteSupplyItem(s.id)}>
                  <X size={12} />
                </button>
              </div>
            </div>
            );
          });
        })()}
      </div>
        </>
      )}
    </>
  );
}
