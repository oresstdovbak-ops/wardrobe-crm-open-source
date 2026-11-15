import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmt, PLATFORM_DISPLAY_LABEL } from "../lib/domain.js";

// Розмітка вкладки "detailedstats" — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; DetailedStatsTab нічого не зберігає сам.
export function DetailedStatsTab({
  detailedStats, detailedStatsPeriod, loadingDetailedStats, setDetailedStatsPeriod, t,
}) {
  return (
    <>
      <p className="page-sub">{t("Топ товарів, порівняння місяців і платформ — окремо від Огляду.")}</p>

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Період:")}</span>
        {[
          { value: "1w", label: t("Останній тиждень") },
          { value: "1m", label: t("Останній місяць") },
          { value: "3m", label: t("Останні 3 місяці") },
          { value: "6m", label: t("Останні 6 місяців") },
          { value: "12m", label: t("Останній рік") },
          { value: "all", label: t("Увесь час") },
        ].map(({ value, label }) => (
          <div
            key={value}
            className={`nav-item ${detailedStatsPeriod === value ? "active" : ""}`}
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={() => setDetailedStatsPeriod(value)}
          >
            {label}
          </div>
        ))}
      </div>

      {loadingDetailedStats && !detailedStats && <p className="panel-note">{t("Завантаження…")}</p>}

      {detailedStats && (
        <>
          <div className="two-col">
            <div className="panel">
              <div className="panel-head">
                <div className="panel-title">{t("Найчастіше замовляють")}</div>
              </div>
              {detailedStats.topProducts.mostOrdered.length === 0 ? (
                <p className="panel-note">{t("Немає даних за цей період")}</p>
              ) : (
                detailedStats.topProducts.mostOrdered.map((p, i) => (
                  <div
                    key={p.productId}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 2px", borderBottom: "1px solid var(--border)" }}
                  >
                    <span style={{ fontSize: 12.5 }}>
                      {i + 1}. {p.name}
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>
                      {t("{{n}} замовлень", { n: p.timesOrdered })}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="panel">
              <div className="panel-head">
                <div className="panel-title">{t("Найприбутковіший")}</div>
              </div>
              {detailedStats.topProducts.mostProfitable.length === 0 ? (
                <p className="panel-note">{t("Немає даних за цей період")}</p>
              ) : (
                detailedStats.topProducts.mostProfitable.map((p, i) => (
                  <div
                    key={p.productId}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 2px", borderBottom: "1px solid var(--border)" }}
                  >
                    <span style={{ fontSize: 12.5 }}>
                      {i + 1}. {p.name}
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--green)" }}>
                      {fmt(p.profit)} ₴ · {p.marginPercent}%
                    </span>
                  </div>
                ))
              )}
              <p className="panel-note" style={{ marginTop: 10, lineHeight: 1.5 }}>
                {t(
                  "Якщо в замовленні кілька товарів («+»), сума ділиться між ними пропорційно до ціни в каталозі — приблизно, без урахування знижок на все замовлення."
                )}
              </p>
            </div>
          </div>

          <div className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <div className="panel-title">
                {detailedStatsPeriod === "1w" || detailedStatsPeriod === "1m"
                  ? t("Оборот і прибуток по днях")
                  : t("Оборот і прибуток по місяцях")}
              </div>
            </div>
            {detailedStats.monthly.length === 0 ? (
              <p className="panel-note">{t("Немає даних за цей період")}</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={detailedStats.monthly} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dsRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E3A542" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#E3A542" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dsProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6FCF97" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#6FCF97" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#262B20" vertical={false} />
                  <XAxis dataKey="label" stroke="#565C4E" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#565C4E" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "#1B1F16",
                      border: "1px solid #262B20",
                      borderRadius: 8,
                      fontSize: 12,
                      fontFamily: "'Onest', sans-serif",
                    }}
                    labelStyle={{ color: "#868C7C" }}
                  />
                  <Area type="monotone" dataKey="revenue" name={t("Оборот")} stroke="#E3A542" strokeWidth={2} fill="url(#dsRev)" />
                  <Area type="monotone" dataKey="netProfit" name={t("Чистий прибуток")} stroke="#6FCF97" strokeWidth={2} fill="url(#dsProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <div className="panel-title">{t("Ліди по платформах")}</div>
            </div>
            {detailedStats.platforms.rows.length === 0 ? (
              <p className="panel-note">{t("Немає даних за цей період")}</p>
            ) : (
              detailedStats.platforms.rows.map((r) => (
                <div
                  key={r.platform}
                  style={{ padding: "8px 2px", borderBottom: "1px solid var(--border)" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 12.5 }}>
                      {r.platform === "unknown" ? t("Без платформи (вручну)") : PLATFORM_DISPLAY_LABEL[r.platform] || r.platform}
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>
                      {t("{{wrote}} написали · {{bought}} купили · {{rate}}%", {
                        wrote: r.wrote,
                        bought: r.bought,
                        rate: r.conversionRate,
                      })}
                    </span>
                  </div>
                  {r.revenue > 0 && (
                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 2 }}>
                      <span style={{ fontSize: 12, color: "var(--green)" }}>
                        {t("{{revenue}} ₴ оборот · {{profit}} ₴ прибуток · {{margin}}%", {
                          revenue: fmt(r.revenue),
                          profit: fmt(r.profit),
                          margin: r.marginPercent,
                        })}
                      </span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}
    </>
  );
}
