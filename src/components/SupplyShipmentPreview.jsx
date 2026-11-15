

// Прев'ю матеріалів, які підуть у цю конкретну посилку — показується у формах створення
// ТТН (Нова Пошта: "Створити ТТН" і швидка форма з чату/панелі, обидві ведуть сюди), щоб
// власник бачив ДО відправки, що саме спишеться зі складу матеріалів разом із товаром, а не
// лише постфактум. Два типи матеріалів:
//  - фіксовані (qtyPerShipment > 0) — універсальні (без товару) списуються завжди рівно
//    qtyPerShipment; прив'язані до товару — qtyPerShipment ЗА КОЖНУ одиницю цього товару в
//    накладній (2-3 пари в одній посилці — 2-3 списання, не одне);
//  - "1 на модель" (qtyPerShipment === -1) — власник сам вибирає чекбоксом, який саме
//    варіант (колір/модель) покласти (напр. чорний чи білий чохол до AirPods Pro 2);
//    якщо жоден не позначено, бекенд при списанні бере перший наявний на складі сам.
// productQty — див. buildProductQtyMap вище.
export function SupplyShipmentPreview({ supplyItems, productQty, pick, onPickChange, t }) {
  const relevant = (s) => s.productId === null || productQty[s.productId] != null;
  const fixed = supplyItems.filter((s) => s.qtyPerShipment > 0 && relevant(s));
  const pickable = supplyItems.filter((s) => s.qtyPerShipment === -1 && relevant(s));
  if (fixed.length === 0 && pickable.length === 0) return null;
  const amountFor = (s) => (s.productId ? s.qtyPerShipment * (productQty[s.productId] || 1) : s.qtyPerShipment);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, width: "100%" }}>
      {fixed.length > 0 && (
        <div style={{ fontSize: 11, color: "var(--text-faint)" }}>
          {t("Матеріали в посилці:")}{" "}
          {fixed.map((s) => `${t(s.name)}${s.variant ? ` (${s.variant})` : ""} ×${amountFor(s)}`).join(", ")}
        </div>
      )}
      {pickable.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{t("Обери варіант у посилку:")}</span>
          {pickable.map((s) => {
            const checked = (pick?.[s.id] || 0) > 0;
            return (
              <label
                key={s.id}
                style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11.5, cursor: "pointer" }}
              >
                <input type="checkbox" checked={checked} onChange={(e) => onPickChange(s.id, e.target.checked)} />
                {t(s.name)}
                {s.variant ? ` (${s.variant})` : ""}
                {s.stock > 0 ? ` · ${t("є {{n}} шт", { n: s.stock })}` : ` · ${t("немає")}`}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
