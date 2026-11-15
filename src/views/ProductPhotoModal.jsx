import { X } from "lucide-react";

// Розмітка блоку ProductPhotoModal — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; ProductPhotoModal нічого не зберігає сам.
export function ProductPhotoModal({
  closeProductPhotoModal, deleteProductPhoto, productPhotoModal, t, triggerProductPhotoUpload,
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
      onClick={closeProductPhotoModal}
    >
      <div
        className="panel"
        style={{ width: 420, maxWidth: "100%", padding: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <strong style={{ fontSize: 13.5 }}>
            {t("Фото товару")} — {productPhotoModal.name}
          </strong>
          <button className="icon-btn" title={t("Закрити")} onClick={closeProductPhotoModal}>
            <X size={14} />
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 220,
            maxHeight: "60vh",
            background: "var(--panel-2)",
            borderRadius: 8,
            overflow: "hidden",
          }}
        >
          {productPhotoModal.loading ? (
            <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Завантаження фото…")}</span>
          ) : productPhotoModal.url ? (
            <img
              src={productPhotoModal.url}
              alt={t("Фото товару")}
              style={{ maxWidth: "100%", maxHeight: "60vh", objectFit: "contain" }}
            />
          ) : (
            <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Не вдалось завантажити фото")}</span>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
          <button
            className="icon-btn"
            style={{ width: "auto", padding: "6px 14px", fontSize: 12.5 }}
            onClick={() => triggerProductPhotoUpload(productPhotoModal.id)}
          >
            {t("Замінити")}
          </button>
          <button
            className="icon-btn"
            style={{
              width: "auto",
              padding: "6px 14px",
              fontSize: 12.5,
              border: "1px solid var(--red)",
              color: "var(--red)",
            }}
            onClick={() => deleteProductPhoto(productPhotoModal.id)}
          >
            {t("Прибрати")}
          </button>
        </div>
      </div>
    </div>
  );
}
