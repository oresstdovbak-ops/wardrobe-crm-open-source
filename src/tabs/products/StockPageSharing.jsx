import { useState } from "react";
import { api } from "../../lib/api.js";

const path = "/api/stock-page";

export function StockPageSharing({ t }) {
  const [link, setLink] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function updateLink(method) {
    setBusy(true);
    setMessage("");
    try {
      const result = await api(path, { method });
      setLink(result?.url ?? null);
      setLoaded(true);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage(t("Посилання скопійовано"));
    } catch {
      setMessage(t("Скопіюй посилання з поля вручну."));
    }
  }

  return (
    <div className="panel" style={{ marginBottom: 14 }}>
      {!loaded ? (
        <button type="button" className="btn" disabled={busy} onClick={() => updateLink("GET")}>
          {t("Посилання на наявність")}
        </button>
      ) : link ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input className="cost-input" style={{ flex: "1 1 240px" }} readOnly value={link}
            aria-label={t("Посилання на наявність")} onFocus={(event) => event.target.select()} />
          <a href={link} target="_blank" rel="noreferrer">{t("Відкрити сторінку")}</a>
          <button type="button" className="btn" disabled={busy} onClick={copyLink}>{t("Скопіювати")}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => updateLink("DELETE")}>
            {t("Вимкнути посилання")}
          </button>
        </div>
      ) : (
        <>
          <p>{t("Кожен, хто має посилання, зможе переглянути залишки власних товарів.")}</p>
          <button type="button" className="btn" disabled={busy} onClick={() => updateLink("PUT")}>
            {t("Створити посилання")}
          </button>
        </>
      )}
      <div role="status">{busy ? t("Завантаження…") : message}</div>
    </div>
  );
}
