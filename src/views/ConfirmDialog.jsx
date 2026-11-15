

// Розмітка блоку ConfirmDialog — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; ConfirmDialog нічого не зберігає сам.
export function ConfirmDialog({
  confirmDialog, setConfirmDialog, t,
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
      }}
      onClick={() => setConfirmDialog(null)}
    >
      <div
        className="panel"
        style={{ width: 340, padding: 20, textAlign: "left" }}
        onClick={(e) => e.stopPropagation()}
      >
        <p style={{ fontSize: 13.5, color: "var(--text)", margin: "0 0 18px", lineHeight: 1.5 }}>
          {confirmDialog.message}
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button
            className="icon-btn"
            style={{ width: "auto", padding: "6px 14px", fontSize: 12.5 }}
            onClick={() => setConfirmDialog(null)}
          >
            {t("Скасувати")}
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
            onClick={() => {
              confirmDialog.onConfirm();
              setConfirmDialog(null);
            }}
          >
            {t("Так, продовжити")}
          </button>
        </div>
      </div>
    </div>
  );
}
