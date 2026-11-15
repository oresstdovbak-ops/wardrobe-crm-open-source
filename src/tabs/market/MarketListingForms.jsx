import { Plus, X } from "lucide-react";

// Форма нового / редагованого лістингу та імпорт лістингів з файлу чи таблиці.
// Частина вкладки «Ринок»: лише розмітка, стан і обробники приходять пропсами.
export function MarketListingForms({
  addTierRow, busyStyle, cancelListingForm, editingListingId, handleListingPhotos, importListingsFile,
  importListingsFromSheet, listingFileInputRef, listingImporting, listingImportResult, listingSheetUrl,
  MARKET_CATEGORIES, MAX_LISTING_PHOTOS, newListing, products, removeListingPhoto, removeTierRow, saveListing,
  setListingSheetUrl, setNewListing, showListingImport, showNewListing, t, updateTierRow,
}) {
  return (
    <>
      {showNewListing && (
        <div className="panel" style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ fontSize: 13.5 }}>
              {editingListingId ? t("Редагувати лістинг") : t("Новий лістинг")}
            </strong>
            <button className="icon-btn" title={t("Закрити")} onClick={cancelListingForm}>
              <X size={14} />
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Назва товару")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                placeholder={t("Наприклад: Навушники TWS X1")}
                value={newListing.name}
                onChange={(e) => setNewListing({ ...newListing, name: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Категорія")}
              </label>
              <select
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                value={newListing.category}
                onChange={(e) => setNewListing({ ...newListing, category: e.target.value })}
              >
                {MARKET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{t(c)}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 28 }}>
              {t("Прив'язати залишок до товару (необов'язково)")}
            </label>
            <select
              className="cost-input"
              style={{ width: "100%", marginTop: 4 }}
              value={newListing.stockProductId}
              onChange={(e) => setNewListing({ ...newListing, stockProductId: e.target.value })}
            >
              <option value="">{t("Без прив'язки — вписати кількість вручну")}</option>
              {products
                .filter((p) => !p.sourceListingId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({t("на складі")}: {p.stock})
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 28 }}>
                {t("Дроп-ціна за 1 шт, грн")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                type="number"
                placeholder={t("Напр. 500")}
                value={newListing.dropPrice}
                onChange={(e) => setNewListing({ ...newListing, dropPrice: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 28 }}>
                {t("РРЦ, грн (необов'язково)")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                type="number"
                placeholder={t("Напр. 800")}
                value={newListing.suggestedPrice}
                onChange={(e) => setNewListing({ ...newListing, suggestedPrice: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 28 }}>
                {t("Кількість у наявності")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4, opacity: newListing.stockProductId ? 0.6 : 1 }}
                type="number"
                placeholder={t("Напр. 20")}
                disabled={!!newListing.stockProductId}
                title={newListing.stockProductId ? t("Береться автоматично зі складу прив'язаного товару") : undefined}
                value={
                  newListing.stockProductId
                    ? products.find((p) => p.id === newListing.stockProductId)?.stock ?? ""
                    : newListing.qtyAvailable
                }
                onChange={(e) => setNewListing({ ...newListing, qtyAvailable: e.target.value })}
              />
            </div>
          </div>

          <label style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
            {t("Фото товару ({{count}}/{{max}})", { count: newListing.photos.length, max: MAX_LISTING_PHOTOS })}
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6, marginBottom: 10 }}>
            {newListing.photos.map((p, idx) => (
              <div key={idx} style={{ position: "relative", flexShrink: 0 }}>
                <img
                  src={p}
                  alt=""
                  style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }}
                />
                <button
                  className="icon-btn"
                  style={{ position: "absolute", top: -6, right: -6, width: 18, height: 18, padding: 0, background: "var(--panel)" }}
                  onClick={() => removeListingPhoto(idx)}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
            {newListing.photos.length < MAX_LISTING_PHOTOS && (
              <label
                className="nav-item"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 56,
                  height: 56,
                  flexShrink: 0,
                  border: "1px dashed var(--border)",
                  borderRadius: 8,
                  cursor: "pointer",
                  margin: 0,
                }}
              >
                <Plus size={16} />
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    handleListingPhotos(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>

          <label style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
            {t("Додаткові опт-знижки за обсяг понад 1 шт — необов'язково (дроп-ціна вище вже покриває 1 шт)")}
          </label>
          <div style={{ marginTop: 6, marginBottom: 6 }}>
            {newListing.priceTiers.map((tier, idx) => (
              <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                <input
                  className="cost-input"
                  style={{ width: 140 }}
                  type="number"
                  placeholder={t("Від скільки штук (>1)")}
                  value={tier.minQty}
                  onChange={(e) => updateTierRow(idx, "minQty", e.target.value)}
                />
                <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("шт → ціна за од.:")}</span>
                <input
                  className="cost-input"
                  style={{ width: 120 }}
                  type="number"
                  placeholder={t("Грн/шт")}
                  value={tier.price}
                  onChange={(e) => updateTierRow(idx, "price", e.target.value)}
                />
                <button className="icon-btn" onClick={() => removeTierRow(idx)}>
                  <X size={12} />
                </button>
              </div>
            ))}
            <div
              className="nav-item"
              style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 9px", border: "1px dashed var(--border)" }}
              onClick={addTierRow}
            >
              <Plus size={12} style={{ marginRight: 4 }} /> {t("Додати ще одну сходинку ціни")}
            </div>
          </div>

          <label style={{ fontSize: 11.5, color: "var(--text-faint)" }}>{t("Опис (необов'язково)")}</label>
          <textarea
            className="cost-input"
            placeholder={t("Особливості товару, умови співпраці тощо")}
            style={{ width: "100%", marginTop: 4, minHeight: 60 }}
            value={newListing.description}
            onChange={(e) => setNewListing({ ...newListing, description: e.target.value })}
          />
          <div
            className="nav-item"
            style={{ display: "inline-flex", marginTop: 10, ...busyStyle("saveListing") }}
            onClick={saveListing}
          >
            {editingListingId ? t("Зберегти зміни") : t("Опублікувати")}
          </div>
        </div>
      )}

      {showListingImport && (
        <div className="panel" style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>
            {t("Файл або таблиця мають містити колонки: Назва, Опис, Фото (посилання, можна кілька через кому), Від кількості, Ціна. Рядки з однаковою назвою об'єднаються в один товар: рядок \"від 1 шт\" (або без цієї колонки) стає дроп-ціною, решта — додатковими опт-знижками (наприклад, окремий рядок \"від 10 шт\").")}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
            <input
              ref={listingFileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              style={{ display: "none" }}
              onChange={(e) => importListingsFile(e.target.files?.[0])}
            />
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)" }}
              onClick={() => listingFileInputRef.current?.click()}
            >
              {t("Обрати файл (.xlsx/.csv)")}
            </div>
            {listingImporting && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Імпортую…")}</span>}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              className="cost-input"
              style={{ width: 320 }}
              placeholder={t("Посилання на Google Sheets")}
              value={listingSheetUrl}
              onChange={(e) => setListingSheetUrl(e.target.value)}
            />
            <div
              className="nav-item"
              style={{ display: "inline-flex", border: "1px solid var(--border)" }}
              onClick={importListingsFromSheet}
            >
              {t("Імпортувати за посиланням")}
            </div>
          </div>
          {listingImportResult && (
            <p style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 10 }}>
              {t("Створено: {{n}}", { n: listingImportResult.created })}
              {listingImportResult.errors?.length > 0 ? `, ${t("помилок: {{n}}", { n: listingImportResult.errors.length })}` : ""}
            </p>
          )}
        </div>
      )}
    </>
  );
}
