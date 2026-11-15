// «Мої угоди»: що я взяв на дроп і що взяли в мене, виплати й статуси.
// Частина вкладки «Ринок»: лише розмітка, стан і обробники приходять пропсами.
export function MarketDealsSection({
  advanceDeal, business, DEAL_STATUS_LABEL, dealsAsDropper, dealsAsSupplier, reviewDrafts, setReviewDrafts,
  showDeals, submitReview, t,
}) {
  return (
    <>
      {showDeals && (
        <div className="panel" style={{ padding: 14, marginBottom: 18 }}>
          <h2 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 10px" }}>
            {t("Взято мною на дроп (я — дропер)")}
          </h2>
          {dealsAsDropper.length === 0 && (
            <p style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Ще нічого не взято.")}</p>
          )}
          {dealsAsDropper.map((d) => {
            const st = DEAL_STATUS_LABEL[d.status] || DEAL_STATUS_LABEL.taken;
            const myReview = d.reviews?.find((r) => r.fromBusinessId === business.id);
            const draft = reviewDrafts[d.id] || {};
            return (
              <div key={d.id} style={{ borderBottom: "1px solid var(--border)", padding: "9px 0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 600, fontSize: 12.5 }}>{d.listing?.name}</span>
                  <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
                    {t("постачальник:")} {d.supplierBusiness?.name}
                  </span>
                  <span className="status-pill" style={{ color: st.fg }}>{st.label}</span>
                  {d.status === "taken" && (
                    <>
                      <input
                        className="cost-input"
                        style={{ width: 150 }}
                        placeholder={t("ТТН відправки клієнту")}
                        value={draft.ttn ?? d.ttn ?? ""}
                        onChange={(e) => setReviewDrafts((s) => ({ ...s, [d.id]: { ...s[d.id], ttn: e.target.value } }))}
                      />
                      <div
                        className="nav-item"
                        style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 8px" }}
                        onClick={() => advanceDeal(d.id, { status: "shipped", ttn: draft.ttn ?? d.ttn ?? "" })}
                      >
                        {t("Позначити відправленим")}
                      </div>
                    </>
                  )}
                  {d.status === "paid" && !myReview && (
                    <>
                      <select
                        className="cost-input"
                        style={{ width: 70 }}
                        value={draft.rating || ""}
                        onChange={(e) => setReviewDrafts((s) => ({ ...s, [d.id]: { ...s[d.id], rating: e.target.value } }))}
                      >
                        <option value="">{t("Оцінка…")}</option>
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} ★</option>
                        ))}
                      </select>
                      <input
                        className="cost-input"
                        style={{ width: 180 }}
                        placeholder={t("Коментар про співпрацю")}
                        value={draft.comment || ""}
                        onChange={(e) => setReviewDrafts((s) => ({ ...s, [d.id]: { ...s[d.id], comment: e.target.value } }))}
                      />
                      <div
                        className="nav-item"
                        style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 8px" }}
                        onClick={() => submitReview(d.id)}
                      >
                        {t("Лишити відгук")}
                      </div>
                    </>
                  )}
                  {myReview && (
                    <span style={{ fontSize: 11.5, color: "var(--amber)" }}>
                      {t("Ваш відгук: {{rating}} ★", { rating: myReview.rating })}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          <h2 style={{ fontSize: 13, color: "var(--text-muted)", margin: "16px 0 10px" }}>
            {t("У мене взяли на дроп (я — постачальник)")}
          </h2>
          {dealsAsSupplier.length === 0 && (
            <p style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Ще ніхто не взяв.")}</p>
          )}
          {dealsAsSupplier.map((d) => {
            const st = DEAL_STATUS_LABEL[d.status] || DEAL_STATUS_LABEL.taken;
            const myReview = d.reviews?.find((r) => r.fromBusinessId === business.id);
            const draft = reviewDrafts[d.id] || {};
            return (
              <div key={d.id} style={{ borderBottom: "1px solid var(--border)", padding: "9px 0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 600, fontSize: 12.5 }}>{d.listing?.name}</span>
                  <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
                    {t("дропер:")} {d.dropperBusiness?.name}
                  </span>
                  <span className="status-pill" style={{ color: st.fg }}>{st.label}</span>
                  {d.ttn && <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>{t("ТТН:")} {d.ttn}</span>}
                  {d.status === "shipped" && (
                    <div
                      className="nav-item"
                      style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 8px" }}
                      onClick={() => advanceDeal(d.id, { status: "paid" })}
                    >
                      {t("Позначити оплаченим")}
                    </div>
                  )}
                  {d.status === "paid" && !myReview && (
                    <>
                      <select
                        className="cost-input"
                        style={{ width: 70 }}
                        value={draft.rating || ""}
                        onChange={(e) => setReviewDrafts((s) => ({ ...s, [d.id]: { ...s[d.id], rating: e.target.value } }))}
                      >
                        <option value="">{t("Оцінка…")}</option>
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} ★</option>
                        ))}
                      </select>
                      <input
                        className="cost-input"
                        style={{ width: 180 }}
                        placeholder={t("Коментар про співпрацю")}
                        value={draft.comment || ""}
                        onChange={(e) => setReviewDrafts((s) => ({ ...s, [d.id]: { ...s[d.id], comment: e.target.value } }))}
                      />
                      <div
                        className="nav-item"
                        style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 8px" }}
                        onClick={() => submitReview(d.id)}
                      >
                        {t("Лишити відгук")}
                      </div>
                    </>
                  )}
                  {myReview && (
                    <span style={{ fontSize: 11.5, color: "var(--amber)" }}>
                      {t("Ваш відгук: {{rating}} ★", { rating: myReview.rating })}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
