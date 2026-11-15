import { Download, FileUp, Handshake, Plus } from "lucide-react";
import { MarketDealsSection } from "./market/MarketDealsSection.jsx";
import { MarketListingForms } from "./market/MarketListingForms.jsx";
import { MarketListingsSection } from "./market/MarketListingsSection.jsx";
import { MarketListingView } from "./market/MarketListingView.jsx";
import { MarketConversations } from "./market/MarketConversations.jsx";

// Вкладка «Ринок»: порядок частин і фільтр категорій. Розмітка частин — у src/tabs/market/*,
// стан і обробники — у domains/useMarketDomain (+ спільне з Dashboard) і приходять пропсами.
export function MarketTab(props) {
  const { MARKET_CATEGORIES, cancelListingForm, dealsAsDropper, dealsAsSupplier, emptyNewListing, marketCategory, marketSearch, openPlatformImportPicker, setEditingListingId, setListingImportResult, setMarketCategory, setMarketSearch, setNewListing, setShowDeals, setShowListingImport, setShowNewListing, showDeals, showNewListing, t } = props;
  return (
    <>
      <p className="page-sub">
        {t("Спільний ринок дропу/опту — виставляй свій товар для інших власників CRM або бери чужий товар на реалізацію")}
      </p>

      <div className="market-toolbar">
        <div
          className="nav-item market-toolbar-btn"
          style={{ border: "1px solid var(--border)" }}
          onClick={() => {
            if (showNewListing) {
              cancelListingForm();
            } else {
              setEditingListingId(null);
              setNewListing(emptyNewListing());
              setShowNewListing(true);
            }
          }}
        >
          <Plus size={14} style={{ marginRight: 5 }} /> {t("Виставити товар")}
        </div>
        <div
          className="nav-item market-toolbar-btn"
          style={{ border: "1px dashed var(--border)" }}
          onClick={() => {
            setShowListingImport((v) => !v);
            setListingImportResult(null);
          }}
        >
          <FileUp size={14} style={{ marginRight: 5 }} /> {t("Імпортувати з Excel/Sheets")}
        </div>
        <div
          className="nav-item market-toolbar-btn"
          style={{ border: "1px dashed var(--border)" }}
          onClick={openPlatformImportPicker}
        >
          <Download size={14} style={{ marginRight: 5 }} /> {t("Імпортувати з платформ")}
        </div>
        <div
          className={`nav-item market-toolbar-btn ${showDeals ? "active" : ""}`}
          style={{ border: "1px solid var(--border)" }}
          onClick={() => setShowDeals((v) => !v)}
        >
          <Handshake size={14} style={{ marginRight: 5 }} /> {t("Мої угоди")}
          {dealsAsDropper.length + dealsAsSupplier.length > 0 && (
            <span style={{ marginLeft: 5, color: "var(--text-faint)" }}>
              ({dealsAsDropper.length + dealsAsSupplier.length})
            </span>
          )}
        </div>
      </div>

      <MarketDealsSection {...props} />

      <div className="market-filter-row">
        <div className="market-filter-pills">
          <div
            className={`nav-item ${marketCategory === "all" ? "active" : ""}`}
            style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 10px", border: "1px solid var(--border)" }}
            onClick={() => setMarketCategory("all")}
          >
            {t("Усі")}
          </div>
          {MARKET_CATEGORIES.map((c) => (
            <div
              key={c}
              className={`nav-item ${marketCategory === c ? "active" : ""}`}
              style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 10px", border: "1px solid var(--border)" }}
              onClick={() => setMarketCategory(c)}
            >
              {t(c)}
            </div>
          ))}
        </div>
        <input
          className="cost-input market-search-input"
          placeholder={t("Пошук за назвою…")}
          value={marketSearch}
          onChange={(e) => setMarketSearch(e.target.value)}
        />
      </div>

      <MarketListingForms {...props} />

      <MarketListingsSection {...props} />

      <MarketListingView {...props} />

      <MarketConversations {...props} />
    </>
  );
}
