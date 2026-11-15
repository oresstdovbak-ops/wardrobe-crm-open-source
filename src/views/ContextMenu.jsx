

// Розмітка блоку ContextMenu — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; ContextMenu нічого не зберігає сам.
export function ContextMenu({
  contextMenu, contextMenuCopy, contextMenuCut, contextMenuPaste, contextMenuSelectAll, setContextMenu, t,
}) {
  return (
    (() => {
      const items = [
        { key: "copy", label: t("Копіювати"), onClick: contextMenuCopy, disabled: !contextMenu.hasSelection },
        ...(contextMenu.isEditable
          ? [
              { key: "cut", label: t("Вирізати"), onClick: contextMenuCut, disabled: !contextMenu.hasSelection },
              { key: "paste", label: t("Вставити"), onClick: contextMenuPaste },
              { key: "sep", separator: true },
            ]
          : []),
        { key: "selectAll", label: t("Виділити все"), onClick: contextMenuSelectAll },
      ];
      const menuWidth = 168;
      const menuHeight = items.reduce((h, it) => h + (it.separator ? 9 : 30), 8);
      const left = Math.min(contextMenu.x, window.innerWidth - menuWidth - 8);
      const top = Math.min(contextMenu.y, window.innerHeight - menuHeight - 8);
      return (
        <div
          className="panel"
          style={{
            position: "fixed",
            left,
            top,
            width: menuWidth,
            padding: 4,
            margin: 0,
            zIndex: 2000,
            boxShadow: "rgba(0,0,0,0.45) 0 10px 24px -6px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {items.map((it) =>
            it.separator ? (
              <div key={it.key} style={{ borderTop: "1px solid var(--border)", margin: "4px 2px" }} />
            ) : (
              <div
                key={it.key}
                className="nav-item"
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  opacity: it.disabled ? 0.4 : 1,
                  pointerEvents: it.disabled ? "none" : "auto",
                }}
                onClick={() => {
                  it.onClick();
                  setContextMenu(null);
                }}
              >
                {it.label}
              </div>
            )
          )}
        </div>
      );
    })()
  );
}
