import {
  ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Download, Eye, FileUp, Handshake, Layers, Plus, Sparkles,
  TriangleAlert, UploadCloud, X,
} from "lucide-react";
import { fmt } from "../../lib/domain.js";
import { productSearchRank } from "../../productSearch.js";

// Каталог товарів: підсумки, аналіз перезамовлення, таблиця, додавання, імпорт, ШІ-оновлення залишків.
// Частина вкладки «Товари»: лише розмітка, стан і обробники приходять пропсами.
export function ProductsCatalogSection({
  addProduct, business, busyStyle, CATALOG_PLATFORM_TYPES, commitArticle, commitCost, commitDropPrice, commitPrice,
  commitStock, connectedTypes, deleteProduct, editProductField, fileInputRef, importing, importProductsFile,
  importProductsFromSheet, importResult, loadProductPhotoModal, newProduct, openPlatformImportPicker,
  openWholesaleTiersModal, productFilter, products, productSearch, productSort, pushedProductId, pushingProductId,
  pushSingleProductStock, reorderAnalysis, reorderByProductId, reorderOpen, runStockAssistant, setCatalogSyncOpen,
  setImportResult, setNewProduct, setProductFilter, setProductSearch, setProductSort, setReorderOpen, setSheetUrl,
  setShowAddProduct, setShowImportProducts, setStockAssistantInput, sheetUrl, showAddProduct, showImportProducts,
  stockAssistantBusy, stockAssistantInput, stockAssistantResult, t, triggerProductPhotoUpload,
}) {
  return (
    <>
      {productFilter !== "supplies" && (
      <>
      {business?.reorderAnalysisEnabled && reorderAnalysis?.items?.length > 0 && (
        <div className="panel" style={{ marginBottom: 14 }}>
          <div className="panel-head" style={{ cursor: "pointer", alignItems: "center", marginBottom: reorderOpen ? 12 : 0 }} onClick={() => setReorderOpen((v) => !v)}>
            <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7, lineHeight: 1 }}>
              <TriangleAlert size={15} style={{ flexShrink: 0 }} /> <span style={{ lineHeight: 1 }}>{t("Перезамовлення — {{n}} товар(ів) варто перевірити", { n: reorderAnalysis.items.length })}</span>
            </div>
            <ChevronRight
              size={15}
              style={{
                flexShrink: 0,
                color: "var(--text-faint)",
                transform: reorderOpen ? "rotate(90deg)" : "rotate(0deg)",
                transition: "transform 0.15s ease",
              }}
            />
          </div>
          {reorderOpen && (
            <div>
              {reorderAnalysis.items.map((it) => (
                <div
                  key={it.productId}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                    padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5,
                  }}
                >
                  <div>
                    <b>{it.name}</b>
                    {it.supplierName && <span style={{ color: "var(--text-muted)" }}> · {t("постачальник:")} {it.supplierName}</span>}
                    {it.accelerating && (
                      <span style={{ color: "var(--amber)", fontSize: 11, marginLeft: 6 }} title={t("Продажі останнім часом пришвидшились")}>
                        ⚡ {t("прискорилось")}
                      </span>
                    )}
                    <div style={{ color: "var(--text-faint)", fontSize: 11.5 }}>
                      {t("Продано за {{w}} дн.: {{n}} шт · На складі: {{s}}", { w: it.windowDays, n: it.soldInWindow, s: it.currentStock })}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    {it.daysLeft != null ? (
                      <div style={{ color: it.reorderNow ? "var(--red)" : "var(--text)" }}>
                        {t("~{{d}} днів запасу", { d: it.daysLeft })}
                      </div>
                    ) : (
                      <div style={{ color: "var(--text-faint)" }}>{t("немає продажів")}</div>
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

      {(() => {
        const ownProducts = products.filter((p) => !p.sourceListingId);
        const totalQty = ownProducts.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
        const totalCostValue = ownProducts.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.cost) || 0), 0);
        const expectedRevenue = ownProducts.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.price) || 0), 0);
        const expectedProfit = expectedRevenue - totalCostValue;
        // Товар з ціною, але cost===0 — 99% часу це не "справді безкоштовний товар", а
        // собівартість, яку просто ще ніхто не вписав (те саме припущення, що вже
        // озвучене підказкою вище "Вкажи собівартість — маржа рахується автоматично").
        // Найпомітніше це на масовому імпорті з Prom/OLX/Instagram — жодна платформа не
        // віддає собівартість, тож ОДРАЗУ після синку "Очікуваний прибуток" збігається
        // до копійки з "Очікуваним оборотом" (виглядає як 100% маржа на кожному товарі) —
        // не тому, що щось не порахувалось, а тому, що cost для щойно підтягнутих товарів
        // ще ніде не заповнений. Позначаємо це явно, а не лишаємо власника гадати.
        const unsetCostCount = ownProducts.filter((p) => p.cost === 0 && p.price > 0).length;
        return (
          <div className="kpi-row">
            <div className="kpi-card" style={{ "--accent-c": "#5B9BD1" }}>
              <div className="kpi-label">{t("Всього штук")}</div>
              <div className="kpi-value">{fmt(totalQty)}</div>
            </div>
            <div className="kpi-card" style={{ "--accent-c": "#E5646B" }}>
              <div className="kpi-label">{t("Загальна собівартість")}</div>
              <div className="kpi-value">{fmt(totalCostValue)} ₴</div>
            </div>
            <div className="kpi-card" style={{ "--accent-c": "#E3A542" }}>
              <div className="kpi-label">{t("Очікуваний оборот")}</div>
              <div className="kpi-value">{fmt(expectedRevenue)} ₴</div>
            </div>
            <div className="kpi-card" style={{ "--accent-c": "#6FCF7B" }}>
              <div className="kpi-label">{t("Очікуваний прибуток")}</div>
              <div className="kpi-value" style={{ color: "var(--green)" }}>{fmt(expectedProfit)} ₴</div>
              {unsetCostCount > 0 && (
                <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 3 }}>
                  {t("* умовно — собівартість не вказана для {{n}} товарів", { n: unsetCostCount })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
        {[
          ["all", t("Усі")],
          ["outOfStock", t("Немає в наявності")],
          ["own", t("Власні")],
          ["drop", t("Дроп (Ринок)")],
          ...(business?.serviceStuffEnabled ? [["supplies", t("Матеріали")]] : []),
        ].map(([key, label]) => (
          <div
            key={key}
            className={`nav-item ${productFilter === key ? "active" : ""}`}
            style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 10px", border: "1px solid var(--border)" }}
            onClick={() => setProductFilter(key)}
          >
            {label}
          </div>
        ))}
        {CATALOG_PLATFORM_TYPES.some((tp) => connectedTypes.has(tp)) && (
          <div
            className="nav-item"
            style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 10px", border: "1px solid var(--border)", marginLeft: "auto" }}
            onClick={() => setCatalogSyncOpen(true)}
          >
            {t("Каталог платформ")}
          </div>
        )}
        <input
          className="cost-input"
          style={{ marginLeft: CATALOG_PLATFORM_TYPES.some((tp) => connectedTypes.has(tp)) ? undefined : "auto", width: 220, fontSize: 11.5, padding: "5px 10px" }}
          placeholder={t("Пошук за назвою або артикулом…")}
          value={productSearch}
          onChange={(e) => setProductSearch(e.target.value)}
        />
      </div>
      {(() => {
        const query = productSearch.trim();
        // Ранг збігу з пошуком: збіг за артикулом іде вище за збіг у назві (див. productSearch.js).
        const searchRank = new Map();
        const visibleProducts = products.filter((p) => {
          if (query) {
            const rank = productSearchRank(p, query);
            if (rank === null) return false;
            searchRank.set(p, rank);
          }
          if (productFilter === "outOfStock" && Number(p.stock) > 0) return false;
          if (productFilter === "own" && p.sourceListingId) return false;
          if (productFilter === "drop" && !p.sourceListingId) return false;
          return true;
        });

        const SORT_VALUE = {
          price: (p) => Number(p.price) || 0,
          cost: (p) => Number(p.cost) || 0,
          dropPrice: (p) => Number(p.dropPrice) || 0,
          stock: (p) => Number(p.stock) || 0,
          margin: (p) => (p.price ? (p.price - p.cost) / p.price : 0),
          profit: (p) => (Number(p.price) || 0) - (Number(p.cost) || 0),
        };
        const byRank = (a, b) => (searchRank.get(a) ?? 0) - (searchRank.get(b) ?? 0);
        if (productSort.key) {
          const getValue = SORT_VALUE[productSort.key];
          const dirMul = productSort.dir === "asc" ? 1 : -1;
          visibleProducts.sort((a, b) => byRank(a, b) || (getValue(a) - getValue(b)) * dirMul);
        } else if (query) {
          visibleProducts.sort(byRank);
        }

        const toggleSort = (key) =>
          setProductSort((prev) =>
            prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
          );
        const sortIcon = (key) => {
          if (productSort.key !== key) return <ArrowUpDown size={11} style={{ opacity: 0.45 }} />;
          return productSort.dir === "asc" ? (
            <ArrowUp size={11} style={{ color: "var(--amber)" }} />
          ) : (
            <ArrowDown size={11} style={{ color: "var(--amber)" }} />
          );
        };
        const sortableTh = (key, label) => (
          <th
            onClick={() => toggleSort(key)}
            style={{ cursor: "pointer", userSelect: "none" }}
            title={t("Сортувати")}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              {label}
              {sortIcon(key)}
            </span>
          </th>
        );

        const canPushStock = CATALOG_PLATFORM_TYPES.some((tp) => connectedTypes.has(tp));

        return (
          <div className="panel" style={{ padding: "8px 4px" }}>
            {products.length === 0 && (
              <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: "6px 10px" }}>
                {t("Товарів ще немає. Додай перший нижче.")}
              </p>
            )}
            {products.length > 0 && visibleProducts.length === 0 && (
              <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: "6px 10px" }}>
                {t("Нічого не знайдено за цим фільтром/пошуком.")}
              </p>
            )}
            <table>
              <thead>
                <tr>
                  <th>{t("Модель")}</th>
                  {sortableTh("price", t("Ціна продажу"))}
                  {sortableTh("cost", t("Собівартість"))}
                  {sortableTh("dropPrice", t("Дроп ціна"))}
                  <th>{t("Артикул")}</th>
                  {sortableTh("stock", t("На складі"))}
                  {sortableTh("margin", t("Маржа"))}
                  {sortableTh("profit", t("Прибуток / од."))}
                  <th></th>
                  <th></th>
                  <th></th>
                  {canPushStock && <th></th>}
                </tr>
              </thead>
              <tbody>
            {visibleProducts.map((p) => {
              const profit = p.price - p.cost;
              const marginPct = p.price ? (profit / p.price) * 100 : 0;
              const good = marginPct >= 55;
              // Ціна є, собівартість — 0: майже завжди не "справді безкоштовний товар",
              // а ще не вписана (щойно з масового імпорту — Prom/OLX/Instagram жоден не
              // віддає cost). Без цієї позначки рядок показував би зелену "маржа 100%" і
              // прибуток = повній ціні — виглядає як реальний розрахунок, а насправді
              // просто немає з чим порівняти.
              const costUnset = p.cost === 0 && p.price > 0;
              return (
                <tr key={p.id}>
                  <td style={{ fontWeight: 500 }}>
                    {p.name}
                    {p.sourceListingId && (
                      <span
                        title={t("Товар з Ринку — взятий на дроп у іншого власника")}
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
                  <td>
                    {/* Для дроп-товарів (з Ринку) ціна продажу — РЕДАГОВАНА: приходить
                        як рекомендована (suggestedPrice/РРЦ постачальника при "Взяти на
                        дроп"), але власник сам продає кінцевому клієнту, тож має право
                        її змінити. Для звичайних товарів лишається як було — просто текст
                        (ціна там задається інакше, при створенні товару). */}
                    {p.sourceListingId ? (
                      <input
                        className="cost-input"
                        type="number"
                        value={p.price ?? ""}
                        onChange={(e) => editProductField(p.id, "price", e.target.value)}
                        onBlur={(e) => commitPrice(p.id, e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                      />
                    ) : (
                      <span className="num">{fmt(p.price)} ₴</span>
                    )}
                  </td>
                  <td>
                    {/* Собівартість дроп-товару — це дроп-ціна постачальника з Ринку,
                        фіксована умовами угоди, не власником тут вручну — заблоковано
                        (той самий принцип, що вже є для stock/dropPrice цього товару). */}
                    <input
                      className="cost-input"
                      type="number"
                      style={{ opacity: p.sourceListingId ? 0.6 : 1 }}
                      value={p.cost ?? ""}
                      disabled={!!p.sourceListingId}
                      title={p.sourceListingId ? t("Товар з Ринку: собівартість — це дроп-ціна постачальника, фіксована угодою") : undefined}
                      onChange={(e) => editProductField(p.id, "cost", e.target.value)}
                      onBlur={(e) => commitCost(p.id, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                    />
                  </td>
                  <td>
                    <input
                      className="cost-input"
                      type="number"
                      placeholder="—"
                      style={{ opacity: p.sourceListingId ? 0.6 : 1 }}
                      value={p.sourceListingId ? "" : p.dropPrice ?? ""}
                      disabled={!!p.sourceListingId}
                      title={p.sourceListingId ? t("Товар з Ринку: собівартість тут уже і є дроп-ціна постачальника") : undefined}
                      onChange={(e) => editProductField(p.id, "dropPrice", e.target.value)}
                      onBlur={(e) => commitDropPrice(p.id, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                    />
                  </td>
                  <td>
                    {/* Артикул — використовується бекендом для зіставлення позиції
                        замовлення з платформи (Prom sku, Kasta supplier_code) з товаром
                        каталогу, точніше за назву чи внутрішній ID платформи. */}
                    <input
                      className="cost-input"
                      type="text"
                      placeholder="—"
                      value={p.article ?? ""}
                      onChange={(e) => editProductField(p.id, "article", e.target.value)}
                      onBlur={(e) => commitArticle(p.id, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                    />
                  </td>
                  <td>
                    <input
                      className="cost-input"
                      type="number"
                      style={{ color: Number(p.stock) <= 0 ? "var(--red)" : "inherit", opacity: p.stockFromListing ? 0.6 : 1 }}
                      value={p.stock ?? ""}
                      disabled={p.stockFromListing}
                      title={p.stockFromListing ? t("Наявність тягнеться з лістингу постачальника на Ринку") : undefined}
                      onChange={(e) => editProductField(p.id, "stock", e.target.value)}
                      onBlur={(e) => commitStock(p.id, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                    />
                    {business?.reorderAnalysisEnabled && reorderByProductId[p.id]?.daysLeft != null && (
                      <div
                        style={{
                          fontSize: 9.5,
                          marginTop: 2,
                          color: reorderByProductId[p.id].reorderNow ? "var(--red)" : "var(--text-faint)",
                        }}
                      >
                        {t("~{{d}} днів запасу", { d: reorderByProductId[p.id].daysLeft })}
                      </div>
                    )}
                  </td>
                  <td>
                    {costUnset ? (
                      <span
                        className="margin-pill"
                        title={t("Собівартість не вказана — маржа умовна, впиши собівартість для реального розрахунку")}
                        style={{ background: "rgba(255,255,255,0.06)", color: "var(--text-faint)" }}
                      >
                        {t("не вказано")}
                      </span>
                    ) : (
                      <span
                        className="margin-pill"
                        style={{
                          background: good ? "rgba(111,207,123,0.14)" : "rgba(227,165,66,0.14)",
                          color: good ? "var(--green)" : "var(--amber)",
                        }}
                      >
                        {marginPct.toFixed(0)}%
                      </span>
                    )}
                  </td>
                  <td
                    className="num"
                    style={{ color: costUnset ? "var(--text-faint)" : "var(--green)" }}
                    title={costUnset ? t("Умовно — собівартість не вказана, реальний прибуток менший") : undefined}
                  >
                    {fmt(profit)} ₴
                  </td>
                  <td>
                    <button
                      className="icon-btn"
                      title={t("Опт-ціни за кількістю (сходинки) — використовуються при оптовому продажі у Фінансах")}
                      style={{ color: p.wholesaleTiers?.length ? "var(--amber)" : undefined }}
                      onClick={() => openWholesaleTiersModal(p)}
                    >
                      <Layers size={12} />
                    </button>
                  </td>
                  <td>
                    {p.hasPhoto ? (
                      <button
                        className="icon-btn"
                        title={t("Фото товару — для точнішого розпізнавання при імпорті з платформ і в майбутньому для визначення товару з фото в чаті. Не показується в звичайному інтерфейсі.")}
                        onClick={() => loadProductPhotoModal(p.id, p.name)}
                      >
                        <Eye size={12} />
                      </button>
                    ) : (
                      <button
                        className="icon-btn"
                        title={t("Фото товару — для точнішого розпізнавання при імпорті з платформ і в майбутньому для визначення товару з фото в чаті. Не показується в звичайному інтерфейсі.")}
                        onClick={() => triggerProductPhotoUpload(p.id)}
                      >
                        <Plus size={12} />
                      </button>
                    )}
                  </td>
                  <td>
                    <button className="icon-btn" title={t("Прибрати товар")} onClick={() => deleteProduct(p.id)}>
                      <X size={12} />
                    </button>
                  </td>
                  {canPushStock && (
                    <td>
                      {/* Точковий пуш складу ЦЬОГО товару на підключені платформи —
                          на відміну від великої кнопки "Синхронізувати склад" у «Каталозі
                          платформ» (весь каталог разом), менший ризик зачепити щось
                          стороннє через масовий пуш. Дроп-товарам (з Ринку) кнопку не
                          показуємо: їхній залишок тягнеться від постачальника, не наш
                          для пуша. */}
                      {!p.sourceListingId && (
                        <button
                          className="icon-btn"
                          title={t("Запушити залишок цього товару на підключені платформи (Prom/Kasta/Rozetka/Епіцентр)")}
                          disabled={pushingProductId === p.id}
                          style={{ color: pushedProductId === p.id ? "var(--green)" : undefined, opacity: pushingProductId === p.id ? 0.5 : 1 }}
                          onClick={() => pushSingleProductStock(p)}
                        >
                          <UploadCloud size={12} />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
              </tbody>
            </table>
          </div>
        );
      })()}

      {showAddProduct ? (
        <div className="panel" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            className="cost-input"
            style={{ width: 140 }}
            placeholder={t("Назва")}
            value={newProduct.name}
            onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
          />
          <input
            className="cost-input"
            type="number"
            placeholder={t("Ціна")}
            value={newProduct.price}
            onChange={(e) => setNewProduct((p) => ({ ...p, price: e.target.value }))}
          />
          <input
            className="cost-input"
            type="number"
            placeholder={t("Собівартість")}
            value={newProduct.cost}
            onChange={(e) => setNewProduct((p) => ({ ...p, cost: e.target.value }))}
          />
          <input
            className="cost-input"
            type="number"
            placeholder={t("Дроп ціна")}
            value={newProduct.dropPrice}
            onChange={(e) => setNewProduct((p) => ({ ...p, dropPrice: e.target.value }))}
          />
          <input
            className="cost-input"
            style={{ width: 100 }}
            placeholder={t("Артикул")}
            value={newProduct.article}
            onChange={(e) => setNewProduct((p) => ({ ...p, article: e.target.value }))}
          />
          <input
            className="cost-input"
            type="number"
            placeholder={t("На складі")}
            value={newProduct.stock}
            onChange={(e) => setNewProduct((p) => ({ ...p, stock: e.target.value }))}
          />
          <div className="nav-item" style={{ display: "inline-flex", ...busyStyle("addProduct") }} onClick={addProduct}>
            {t("Зберегти")}
          </div>
          <div
            className="nav-item"
            style={{ display: "inline-flex" }}
            onClick={() => setShowAddProduct(false)}
          >
            {t("Скасувати")}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px dashed var(--border)" }}
            onClick={() => setShowAddProduct(true)}
          >
            <Plus size={14} /> {t("Додати товар")}
          </div>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px dashed var(--border)" }}
            onClick={() => {
              setShowImportProducts((v) => !v);
              setImportResult(null);
            }}
          >
            <FileUp size={14} /> {t("Імпортувати з Excel/Sheets")}
          </div>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px dashed var(--border)" }}
            onClick={openPlatformImportPicker}
          >
            <Download size={14} /> {t("Імпортувати з платформ")}
          </div>
        </div>
      )}

      {showImportProducts && (
        <div className="panel" style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>
            {t("Файл або таблиця мають містити колонки: Назва, Ціна, Собівартість.")}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              style={{ display: "none" }}
              onChange={(e) => importProductsFile(e.target.files?.[0])}
            />
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)" }}
              onClick={() => fileInputRef.current?.click()}
            >
              {t("Обрати файл (.xlsx/.csv)")}
            </div>
            {importing && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Імпортую…")}</span>}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              className="cost-input"
              style={{ width: 320 }}
              placeholder={t("Посилання на Google Sheets (доступ: 'усі, у кого є посилання')")}
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
            />
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)" }}
              onClick={importProductsFromSheet}
            >
              {t("Імпортувати за посиланням")}
            </div>
          </div>

          {importResult && (
            <div style={{ marginTop: 12, fontSize: 12.5 }}>
              <span style={{ color: "var(--green)" }}>
                {t("Створено: {{created}} · Оновлено: {{updated}}", {
                  created: importResult.created,
                  updated: importResult.updated,
                })}
              </span>
              {importResult.errors?.length > 0 && (
                <div style={{ color: "var(--red)", marginTop: 4 }}>
                  {t("Пропущено рядків: {{n}} (перевір назви колонок)", { n: importResult.errors.length })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="panel" style={{ marginTop: 14, padding: "10px 14px" }}>
        <p style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8, display: "flex", alignItems: "center", gap: 5 }}>
          <Sparkles size={12} /> {t("Напиши, скільки якого товару прийшло чи списалось — залишки на складі оновляться самі.")}
        </p>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            className="cost-input"
            style={{ flex: 1 }}
            placeholder={t("Напр.: прийшло 20 AirPods Pro 2, 5 звичайних зламані")}
            value={stockAssistantInput}
            disabled={stockAssistantBusy}
            onChange={(e) => setStockAssistantInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runStockAssistant()}
          />
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: stockAssistantBusy || !stockAssistantInput.trim() ? 0.5 : 1,
              pointerEvents: stockAssistantBusy ? "none" : "auto",
            }}
            onClick={runStockAssistant}
          >
            {stockAssistantBusy ? t("Думаю…") : t("Застосувати")}
          </div>
        </div>

        {stockAssistantResult && (
          <div style={{ marginTop: 10, fontSize: 12.5 }}>
            {stockAssistantResult.applied.map((a) => (
              <div key={a.productId} style={{ color: a.delta >= 0 ? "var(--green)" : "var(--red)" }}>
                {a.productName}: {a.delta >= 0 ? "+" : ""}
                {a.delta} ({a.reason}) → {t("На складі")} {a.newStock}
              </div>
            ))}
            {stockAssistantResult.skipped.map((s, i) => (
              <div key={i} style={{ color: "var(--text-faint)" }}>
                {s.productName}: {s.reason}
              </div>
            ))}
            {stockAssistantResult.note && <div style={{ color: "var(--amber)", marginTop: 4 }}>{stockAssistantResult.note}</div>}
            {stockAssistantResult.applied.length === 0 && stockAssistantResult.skipped.length === 0 && !stockAssistantResult.note && (
              <div style={{ color: "var(--text-faint)" }}>{t("Нічого не розпізнано в цьому повідомленні.")}</div>
            )}
          </div>
        )}
      </div>
      </>
      )}
    </>
  );
}
