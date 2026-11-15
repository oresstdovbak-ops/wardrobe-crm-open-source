import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SourceIcon } from "../components/SourceIcon.jsx";
import { fmt, TAG_STYLES } from "../lib/domain.js";

// Розмітка вкладки "overview" — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; OverviewTab нічого не зберігає сам.
export function OverviewTab({
  chats, loading, monthLabel, stats, t, weekData,
}) {
  return (
    <>
      <p className="page-sub" style={{ textTransform: "capitalize" }}>
        {monthLabel} · {t("автоматичний розрахунок за замовленнями")}
        {loading ? ` · ${t("завантаження…")}` : ""}
      </p>

      <div className="kpi-row">
        <div className="kpi-card" style={{ "--accent-c": "#E3A542" }}>
          <div className="kpi-label">{t("Оборот")}</div>
          <div className="kpi-value">{fmt(stats.revenue)} ₴</div>
          {/* revenueChangePercent === null — попередній місяць порожній (свіжий акаунт чи
              перший робочий місяць), нема з чим коректно порівняти — ховаємо дельту
              замість оманливого "+0%"/"+Infinity%". Раніше тут був захардкоджений
              "+12% до тижня" завжди, незалежно від реальних даних. */}
          {stats.revenueChangePercent !== null && (
            <div className="kpi-delta" style={{ color: stats.revenueChangePercent >= 0 ? "var(--green)" : "var(--red)" }}>
              {stats.revenueChangePercent >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{" "}
              {t("{{p}}% до минулого місяця", { p: stats.revenueChangePercent >= 0 ? `+${stats.revenueChangePercent}` : stats.revenueChangePercent })}
            </div>
          )}
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#6FCF7B" }}>
          <div className="kpi-label">{t("Чистий прибуток")}</div>
          <div className="kpi-value" style={{ color: "var(--green)" }}>
            {fmt(stats.netProfit)} ₴
          </div>
          <div className="kpi-delta" style={{ color: "var(--text-faint)" }}>
            {t("собівартість, доставка й виплати дроперам враховані")}
          </div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#5B9BD1" }}>
          <div className="kpi-label">{t("Загальні витрати")}</div>
          <div className="kpi-value">{fmt(stats.totalExpenses)} ₴</div>
          <div className="kpi-delta" style={{ color: "var(--text-faint)" }}>
            {stats.fopTax > 0
              ? t("доставка, виплати дроперам, податок ФОП, інші витрати")
              : t("доставка, виплати дроперам, інші витрати")}
          </div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#E5646B" }}>
          <div className="kpi-label">{t("Відмови")}</div>
          <div className="kpi-value" style={{ color: "var(--red)" }}>
            {stats.refusalRate.toFixed(1)}%
          </div>
          <div className="kpi-delta" style={{ color: "var(--text-faint)" }}>
            {t("{{refused}} з {{total}} замовлень", { refused: stats.refusedCount, total: stats.ordersCount })}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title">{t("Оборот за тиждень")}</div>
            <div className="panel-note">{t("пн–нд, ₴")}</div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={weekData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E3A542" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#E3A542" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#262B20" vertical={false} />
              <XAxis
                dataKey="day"
                tickFormatter={(d) => t(d)}
                stroke="#565C4E"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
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
              <Area type="monotone" dataKey="revenue" stroke="#E3A542" strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div className="panel-title">{t("Останні теги з чатів")}</div>
            <div className="panel-note">IG + TG</div>
          </div>
          {chats.length === 0 && (
            <p style={{ fontSize: 12, color: "var(--text-faint)" }}>
              {t("Чатів ще немає — з'являться після підключення Telegram/Instagram.")}
            </p>
          )}
          {chats.slice(0, 5).map((c) => {
            const tagStyle = TAG_STYLES[c.tag];
            return (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 2px",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <SourceIcon source={c.source} size={13} />
                  <span style={{ fontSize: 12.5 }}>{c.name}</span>
                </div>
                <span
                  className="tag-pill"
                  style={{ background: tagStyle.bg, color: tagStyle.fg }}
                >
                  <span className="dot" style={{ background: tagStyle.dot }} />
                  {t(c.tag)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
