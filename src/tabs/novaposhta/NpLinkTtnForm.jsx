import { Send } from "lucide-react";

// Форма «Прив'язати ТТН»: накладна вже є в Новій Пошті, вказується лише номер.
// Частина вкладки «Нова Пошта»: лише розмітка, стан і обробники приходять пропсами.
export function NpLinkTtnForm({
  npShowArchive, products, setTtnLinkChatId, setTtnLinkError, setTtnLinkNeedsProduct, setTtnLinkProductId,
  setTtnLinkValue, submitTtnLink, t, ttnLinkChatId, ttnLinkError, ttnLinkNeedsProduct, ttnLinkProductId,
  ttnLinkSaving, ttnLinkValue,
}) {
  return (
    <>
      {!npShowArchive && ttnLinkChatId === "standalone" && (
        <div className="panel" style={{ padding: "12px 14px", marginBottom: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            className="cost-input"
            style={{ width: 200 }}
            placeholder={t("Номер ТТН")}
            autoFocus
            value={ttnLinkValue}
            onChange={(e) => setTtnLinkValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !ttnLinkSaving && submitTtnLink("standalone")}
            disabled={ttnLinkSaving}
          />
          {ttnLinkNeedsProduct && (
            <select
              className="cost-input"
              style={{ width: 160 }}
              value={ttnLinkProductId}
              onChange={(e) => setTtnLinkProductId(e.target.value)}
            >
              <option value="">{t("Не вдалось визначити товар — обери сам")}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              color: "var(--green)",
              opacity: ttnLinkSaving || (ttnLinkNeedsProduct && !ttnLinkProductId) ? 0.5 : 1,
              pointerEvents: ttnLinkSaving || (ttnLinkNeedsProduct && !ttnLinkProductId) ? "none" : "auto",
            }}
            onClick={() => submitTtnLink("standalone")}
          >
            <Send size={12} style={{ marginRight: 4 }} /> {ttnLinkSaving ? t("Прив'язую…") : t("Прив'язати")}
          </div>
          <div
            className="nav-item"
            style={{ display: "inline-flex" }}
            onClick={() => {
              setTtnLinkChatId(null);
              setTtnLinkValue("");
              setTtnLinkError(null);
              setTtnLinkNeedsProduct(false);
              setTtnLinkProductId("");
            }}
          >
            {t("Скасувати")}
          </div>
          {ttnLinkError && <span style={{ fontSize: 12, color: "var(--red)" }}>{ttnLinkError}</span>}
        </div>
      )}
    </>
  );
}
