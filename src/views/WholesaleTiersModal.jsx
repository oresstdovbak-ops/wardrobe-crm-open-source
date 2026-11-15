import { Plus, X } from "lucide-react";

// Розмітка блоку WholesaleTiersModal — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; WholesaleTiersModal нічого не зберігає сам.
export function WholesaleTiersModal({
  addWholesaleTierRow, removeWholesaleTierRow, saveWholesaleTiers, setWholesaleTiersModal, t, updateWholesaleTierRow,
  wholesaleTiersModal,
}) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
      onClick={() => setWholesaleTiersModal(null)}
    >
      <div
        className="panel"
        style={{ width: 420, maxWidth: "100%", padding: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <strong style={{ fontSize: 13.5 }}>
            {t("Опт-ціни")} — {wholesaleTiersModal.name}
          </strong>
          <button className="icon-btn" title={t("Закрити")} onClick={() => setWholesaleTiersModal(null)}>
            <X size={14} />
          </button>
        </div>
        <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "4px 0 12px", lineHeight: 1.5 }}>
          {t("Ціна за 1 шт від певної кількості («сходинки») — використовується для автопідстановки при оптовому продажі у Фінансах. Той самий принцип, що й опт-ціни лістингу на Ринку.")}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
          {wholesaleTiersModal.tiers.map((tier, idx) => (
            <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                className="cost-input"
                style={{ flex: 1 }}
                type="number"
                min={1}
                placeholder={t("Від, шт")}
                value={tier.minQty}
                onChange={(e) => updateWholesaleTierRow(idx, "minQty", e.target.value)}
              />
              <input
                className="cost-input"
                style={{ flex: 1 }}
                type="number"
                min={0}
                placeholder={t("Ціна за шт, грн")}
                value={tier.price}
                onChange={(e) => updateWholesaleTierRow(idx, "price", e.target.value)}
              />
              <button
                className="icon-btn"
                title={t("Прибрати сходинку")}
                onClick={() => removeWholesaleTierRow(idx)}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px dashed var(--border)" }}
            onClick={addWholesaleTierRow}
          >
            <Plus size={13} /> {t("Додати сходинку")}
          </div>
          <button
            className="icon-btn"
            style={{ width: "auto", padding: "6px 14px", fontSize: 12.5 }}
            disabled={wholesaleTiersModal.saving}
            onClick={saveWholesaleTiers}
          >
            {wholesaleTiersModal.saving ? t("Зберігаю…") : t("Зберегти")}
          </button>
        </div>
      </div>
    </div>
  );
}
