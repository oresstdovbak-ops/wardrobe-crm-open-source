import { X } from "lucide-react";
import { fmt } from "../../lib/domain.js";

// Картка обраного лістингу: опт-знижки, взяти на дроп, написати постачальнику.
// Частина вкладки «Ринок»: лише розмітка, стан і обробники приходять пропсами.
export function MarketListingView({
  askConfirm, business, busyStyle, deleteListing, openConversation, setViewListing, startEditListing, t, takeListing,
  viewListing,
}) {
  return (
    <>
      {viewListing && (() => {
        const isMine = viewListing.businessId === business.id;
        return (
          <div className="panel" style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", gap: 14 }}>
                {viewListing.photos?.[0] && (
                  <img
                    src={viewListing.photos[0]}
                    alt=""
                    style={{
                      width: 96,
                      height: 96,
                      minWidth: 96,
                      flexShrink: 0,
                      objectFit: "cover",
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                    }}
                  />
                )}
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{viewListing.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text-faint)" }}>{t(viewListing.category)}</div>
                  {!isMine && (
                    <div style={{ fontSize: 12, color: "var(--text-faint)" }}>{viewListing.business?.name}</div>
                  )}
                  <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 4 }}>
                    {t("Дроп-ціна: {{price}} ₴/шт", { price: fmt(viewListing.dropPrice) })}
                  </div>
                  {viewListing.suggestedPrice && (
                    <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
                      {t("РРЦ: {{price}} ₴", { price: fmt(viewListing.suggestedPrice) })}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
                    {t("Залишок: {{qty}} шт", { qty: viewListing.qtyAvailable })}
                  </div>
                </div>
              </div>
              <button className="icon-btn" onClick={() => setViewListing(null)}>
                <X size={13} />
              </button>
            </div>

            {viewListing.photos?.length > 1 && (
              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                {viewListing.photos.slice(1).map((p, idx) => (
                  <img
                    key={idx}
                    src={p}
                    alt=""
                    style={{
                      width: 56,
                      height: 56,
                      minWidth: 56,
                      flexShrink: 0,
                      objectFit: "cover",
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                    }}
                  />
                ))}
              </div>
            )}

            {viewListing.description && (
              <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 12 }}>{viewListing.description}</p>
            )}

            {viewListing.priceTiers?.length > 0 && (
              <>
                <h3 style={{ fontSize: 12, color: "var(--text-muted)", margin: "14px 0 6px" }}>
                  {t("Додаткові опт-знижки за обсяг")}
                </h3>
                {/* На вузькому екрані ця таблиця лише з 2 колонок і на 1-4 рядки — замало
                    змісту, щоб виправдати горизонтальний скрол; тому не даємо їй самій
                    ставати ширшою за контейнер (overflow-x:hidden тут окремо, не лише
                    покладаючись на .page), а на мобільному (CSS, .tier-table) просто
                    зменшуємо шрифт/відступи, щоб обидві колонки завжди влазили без скролу. */}
                <div style={{ overflowX: "hidden" }}>
                  <table className="tier-table" style={{ width: "100%", fontSize: 12.5, borderCollapse: "collapse", tableLayout: "fixed" }}>
                    <thead>
                      <tr style={{ color: "var(--text-faint)", textAlign: "left" }}>
                        <th style={{ padding: "4px 0" }}>{t("Від кількості")}</th>
                        <th style={{ padding: "4px 0" }}>{t("Ціна за одиницю")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: "6px 0" }}>{t("1 шт")}</td>
                        <td style={{ padding: "6px 0" }}>{fmt(viewListing.dropPrice)} ₴</td>
                      </tr>
                      {viewListing.priceTiers.map((tier) => (
                        <tr key={tier.id} style={{ borderTop: "1px solid var(--border)" }}>
                          <td style={{ padding: "6px 0" }}>{t("{{qty}} шт і більше", { qty: tier.minQty })}</td>
                          <td style={{ padding: "6px 0" }}>{fmt(tier.price)} ₴</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              {isMine ? (
                <>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 9px" }}
                    onClick={() => {
                      startEditListing(viewListing);
                      setViewListing(null);
                    }}
                  >
                    {t("Редагувати")}
                  </div>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 9px", color: "var(--red)" }}
                    onClick={() => askConfirm(t("Прибрати «{{name}}»?", { name: viewListing.name }), () => deleteListing(viewListing.id))}
                  >
                    {t("Прибрати лістинг")}
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 9px" }}
                    onClick={() => openConversation(viewListing.id, viewListing.businessId, viewListing.business?.name)}
                  >
                    {t("Написати")}
                  </div>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 9px", ...busyStyle(`take:${viewListing.id}`) }}
                    onClick={() => takeListing(viewListing.id)}
                  >
                    {t("Взяти на дроп")}
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
}
