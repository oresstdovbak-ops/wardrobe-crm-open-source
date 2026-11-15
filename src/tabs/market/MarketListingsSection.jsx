import { Package, Pencil, Star, X } from "lucide-react";
import { fmt } from "../../lib/domain.js";

// Сітки лістингів: мої та інших власників.
// Частина вкладки «Ринок»: лише розмітка, стан і обробники приходять пропсами.
export function MarketListingsSection({
  askConfirm, deleteListing, filteredMarketListings, filteredMyListings, followingIds, marketListings,
  openConversation, setViewListing, startEditListing, t, takeListing, toggleFollowSupplier,
}) {
  return (
    <>
      {filteredMyListings.length > 0 && (
        <>
          <h2 className="section-label">
            {t("Мої лістинги")} <span className="section-count">{filteredMyListings.length}</span>
          </h2>
          <div className="market-grid" style={{ marginBottom: 8 }}>
            {filteredMyListings.map((l) => (
              <div key={l.id} className="market-card" onClick={() => setViewListing(l)}>
                <div className="market-card-photo-wrap">
                  {l.photos?.[0] ? (
                    <img className="market-card-photo" src={l.photos[0]} alt="" />
                  ) : (
                    <div className="market-card-photo-empty">
                      <Package size={22} />
                    </div>
                  )}
                  <div className="market-card-owner-actions">
                    <button
                      className="icon-btn"
                      title={t("Редагувати")}
                      onClick={(e) => { e.stopPropagation(); startEditListing(l); }}
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      className="icon-btn"
                      title={t("Прибрати лістинг")}
                      onClick={(e) => { e.stopPropagation(); askConfirm(t("Прибрати «{{name}}»?", { name: l.name }), () => deleteListing(l.id)); }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
                <div className="market-card-body">
                  <div className="market-card-title">{l.name}</div>
                  <div className="market-card-meta">{t(l.category)} · {t("залишок {{qty}} шт", { qty: l.qtyAvailable })}</div>
                  <div className="market-card-price">
                    {fmt(l.dropPrice)} {t("₴/шт")}
                    {l.suggestedPrice && <span className="rrp">{t("РРЦ {{price}} ₴", { price: fmt(l.suggestedPrice) })}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="section-label">
        {t("Лістинги інших власників")}
        {filteredMarketListings.length > 0 && (
          <span className="section-count">{filteredMarketListings.length}</span>
        )}
      </h2>
      {filteredMarketListings.length === 0 ? (
        <div className="panel">
          <p style={{ fontSize: 12.5, color: "var(--text-faint)", margin: 0 }}>
            {marketListings.length === 0
              ? t("Поки що ніхто інший не виставив товар на ринок. Коли інші власники Wardrobe CRM приєднаються і опублікують свої лістинги — вони зʼявляться тут.")
              : t("Нічого не знайдено за цим фільтром/пошуком.")}
          </p>
        </div>
      ) : (
        <div className="market-grid">
          {filteredMarketListings.map((l) => (
            <div key={l.id} className="market-card" onClick={() => setViewListing(l)}>
              <div className="market-card-photo-wrap">
                {l.photos?.[0] ? (
                  <img className="market-card-photo" src={l.photos[0]} alt="" />
                ) : (
                  <div className="market-card-photo-empty">
                    <Package size={22} />
                  </div>
                )}
              </div>
              <div className="market-card-body">
                <div className="market-card-title">{l.name}</div>
                <div className="market-card-meta">
                  <span className="market-card-owner">{l.business?.name}</span>
                  {l.business?.verified && (
                    <span className="market-card-rating" title={t("Перевірений бізнес")} style={{ color: "var(--blue)" }}>
                      <Star size={10} fill="currentColor" /> {t("Перевірено")}
                    </span>
                  )}
                  {l.reputation?.avgRating != null && (
                    <span
                      className="market-card-rating"
                      title={t("Середня оцінка {{rating}} з {{count}} відгуків", { rating: l.reputation.avgRating, count: l.reputation.reviewCount })}
                    >
                      <Star size={10} fill="currentColor" /> {l.reputation.avgRating} ({l.reputation.reviewCount})
                    </span>
                  )}
                </div>
                <div className="market-card-meta">{t(l.category)} · {t("залишок {{qty}} шт", { qty: l.qtyAvailable })}</div>
                <div className="market-card-price">
                  {fmt(l.dropPrice)} ₴/шт
                  {l.suggestedPrice && <span className="rrp">{t("РРЦ {{price}} ₴", { price: fmt(l.suggestedPrice) })}</span>}
                </div>
                <div className="market-card-actions">
                  <div className="market-card-actions-row">
                    <button
                      className="btn btn-block"
                      title={followingIds.has(l.businessId) ? t("Відписатись від постачальника") : t("Підписатись на нові лістинги цього постачальника")}
                      onClick={(e) => { e.stopPropagation(); toggleFollowSupplier(l.businessId); }}
                    >
                      {followingIds.has(l.businessId) ? t("Підписано ✓") : t("Підписатись")}
                    </button>
                    <button
                      className="btn btn-block"
                      onClick={(e) => { e.stopPropagation(); openConversation(l.id, l.businessId, l.business?.name); }}
                    >
                      {t("Написати")}
                    </button>
                  </div>
                  <button
                    className="btn btn-primary btn-block"
                    onClick={(e) => { e.stopPropagation(); takeListing(l.id); }}
                  >
                    {t("Взяти на дроп")}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
