import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLang } from "./i18n.jsx";

// Обмін каталогом з маркетплейсами — два окремі напрямки (бекенд: services/catalogSync.js,
// services/stockPush.js):
//   «Імпорт з платформ» — платформа → CRM: дозаповнити артикули/ціни/залишки/фото в наших товарах
//     (власник вибирає, ЩО саме), за потреби завести товари, яких у нас нема;
//   «Склад на платформи» — CRM → платформа: звірка залишків, ручний пуш, автопуш.
// Свідомо окремо від старого «Імпортувати з платформ» (Instagram/OLX/Telegram-пости) — там інша
// задача (розпізнати товар із поста), тут — точний обмін структурованими даними каталогу.
const PLATFORMS = [
  { type: "prom", label: "Prom" },
  { type: "rozetka", label: "Rozetka" },
  { type: "kasta", label: "Kasta" },
];
const FIELD_OPTIONS = [
  { key: "article", label: "Артикул" },
  { key: "price", label: "Ціна" },
  { key: "stock", label: "Залишок" },
  { key: "photo", label: "Фото" },
];
// Епіцентр — лише у напрямку «Склад на платформи»: каталог з нього не читається (імпорту й звірки
// нема), а наявність туди йде за артикулом (services/epicentr.js). Той самий список, що
// STOCK_SYNC_SUPPORTED_TYPES у бекенді.
const PUSH_PLATFORMS = [...PLATFORMS, { type: "epicentr", label: "Епіцентр" }];
const PLATFORM_LABEL = Object.fromEntries(PUSH_PLATFORMS.map((p) => [p.type, p.label]));

function PlatformChips({ selected, setSelected, connectedTypes, list = PLATFORMS }) {
  const { t } = useLang();
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
      {list.map(({ type, label }) => {
        const connected = connectedTypes.has(type);
        return (
          <label
            key={type}
            className="nav-item"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              border: "1px solid var(--border)",
              opacity: connected ? 1 : 0.5,
              cursor: connected ? "pointer" : "not-allowed",
            }}
            title={connected ? undefined : t("Не підключено — вкладка «Інтеграції»")}
          >
            <input
              type="checkbox"
              disabled={!connected}
              checked={connected && selected.has(type)}
              onChange={() =>
                setSelected((prev) => {
                  const next = new Set(prev);
                  if (next.has(type)) next.delete(type);
                  else next.add(type);
                  return next;
                })
              }
            />
            {t(label)}
            {!connected && <span style={{ fontSize: 11, color: "var(--text-faint)" }}>({t("не підключено")})</span>}
          </label>
        );
      })}
    </div>
  );
}

function CheckRow({ checked, onChange, children, hint }) {
  return (
    <label style={{ display: "flex", alignItems: "flex-start", gap: 6, fontSize: 12.5, cursor: "pointer", marginBottom: 4 }}>
      <input type="checkbox" checked={checked} onChange={onChange} style={{ marginTop: 2 }} />
      <span>
        {children}
        {hint && <span style={{ display: "block", fontSize: 11, color: "var(--text-faint)" }}>{hint}</span>}
      </span>
    </label>
  );
}

function Button({ children, onClick, disabled, primary }) {
  return (
    <div
      className="nav-item"
      style={{
        display: "inline-flex",
        fontSize: 12,
        padding: "5px 12px",
        border: "1px solid var(--border)",
        opacity: disabled ? 0.5 : 1,
        pointerEvents: disabled ? "none" : "auto",
        ...(primary ? { borderColor: "var(--green)", color: "var(--green)" } : {}),
      }}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────── Імпорт: платформа → CRM ───────────────────────────
function ImportTab({ api, connectedTypes, onChanged }) {
  const { t } = useLang();
  const [platforms, setPlatforms] = useState(() => new Set(PLATFORMS.filter((p) => connectedTypes.has(p.type)).map((p) => p.type)));
  const [fields, setFields] = useState(() => new Set(["article"]));
  const [overwrite, setOverwrite] = useState(false);
  const [createMissing, setCreateMissing] = useState(false);
  const [link, setLink] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [plan, setPlan] = useState(null);
  const [pickedRows, setPickedRows] = useState(new Set());
  const [pickedCreate, setPickedCreate] = useState(new Set());
  const [done, setDone] = useState(null);
  // ШІ-зіставлення товарів, у яких назва в CRM і на платформі різна (DUM-E пропонує, ти підтверджуєш).
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(null); // { done, total, note }
  const [aiMatches, setAiMatches] = useState([]);
  const [aiPicked, setAiPicked] = useState(new Set()); // productId

  const body = () => ({
    platforms: [...platforms],
    fields: [...fields],
    overwrite,
    createMissing,
    link,
    // Підтверджені власником пари ШІ — сервер бере їх першими при зіставленні.
    forcedMatches: aiMatches.filter((m) => aiPicked.has(m.productId)).map((m) => ({ productId: m.productId, platform: m.platform, externalId: m.externalId })),
  });

  const findWithAi = async () => {
    const targets = plan?.unmatched || [];
    if (targets.length === 0) return;
    setAiBusy(true);
    setError(null);
    setAiMatches([]);
    setAiPicked(new Set());
    const found = [];
    try {
      for (let i = 0; i < targets.length; i += 8) {
        const chunk = targets.slice(i, i + 8);
        let res = null;
        // Безкоштовний ШІ має ліміт запитів на хвилину — при відмові чекаємо і повторюємо порцію.
        for (let attempt = 0; attempt < 4; attempt++) {
          res = await api("/api/products/catalog-import/ai-match", {
            method: "POST",
            body: JSON.stringify({ platforms: [...platforms], productIds: chunk.map((c) => c.productId) }),
          });
          if (!res.rateLimited) break;
          const wait = (res.retryAfterSec || 20) + 2;
          for (let s = wait; s > 0; s--) {
            setAiProgress({ done: i, total: targets.length, note: t("ШІ зараз перевантажений, чекаю {{s}} с…", { s }) });
            await new Promise((r) => setTimeout(r, 1000));
          }
        }
        found.push(...(res?.matches || []));
        setAiProgress({ done: Math.min(i + 8, targets.length), total: targets.length, note: null });
        setAiMatches([...found]);
        setAiPicked(new Set(found.filter((m) => m.confidence === "high").map((m) => m.productId)));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setAiBusy(false);
    }
  };

  const preview = async () => {
    setLoading(true);
    setError(null);
    setDone(null);
    setAiMatches([]);
    setAiPicked(new Set());
    setAiProgress(null);
    try {
      const data = await api("/api/products/catalog-import/preview", { method: "POST", body: JSON.stringify({ ...body(), forcedMatches: [] }) });
      setPlan(data);
      setPickedRows(new Set(data.rows.map((r) => r.productId)));
      setPickedCreate(new Set(data.toCreate.map((c) => c.key)));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const apply = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api("/api/products/catalog-import/apply", {
        method: "POST",
        body: JSON.stringify({ ...body(), productIds: [...new Set([...pickedRows, ...aiPicked])], createKeys: [...pickedCreate] }),
      });
      setDone(res);
      setPlan(null);
      setAiMatches([]);
      setAiPicked(new Set());
      setAiProgress(null);
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleSet = (setter, key) =>
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const describe = (changes) => {
    const parts = [];
    if (changes.article) parts.push(`${t("Артикул")}: ${changes.article.from || "—"} → ${changes.article.to}`);
    if (changes.price) parts.push(`${t("Ціна")}: ${changes.price.from ?? 0} → ${changes.price.to}`);
    if (changes.stock) parts.push(`${t("Залишок")}: ${changes.stock.from ?? 0} → ${changes.stock.to}`);
    if (changes.photo) parts.push(changes.photo.from ? t("Фото: замінити") : t("Фото: додати"));
    if (changes.link) parts.push(`${t("Зв'язок")}: ${Object.keys(changes.link).map((p) => PLATFORM_LABEL[p] || p).join(", ")}`);
    return parts.join(" · ");
  };

  const nothingToImport = platforms.size === 0 || (fields.size === 0 && !createMissing && !link);
  const totalPicked = pickedRows.size + pickedCreate.size + aiPicked.size;

  return (
    <div>
      <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>
        {t("Підтягни з платформ дані каталогу в наші товари: дозаповни лише те, що обереш. Спершу побачиш, що саме зміниться, — нічого не запишеться, поки не натиснеш «Застосувати».")}
      </div>

      <PlatformChips selected={platforms} setSelected={setPlatforms} connectedTypes={connectedTypes} />

      <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginBottom: 4 }}>{t("Що дозаповнити:")}</div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 8 }}>
        {FIELD_OPTIONS.map((f) => (
          <label key={f.key} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, cursor: "pointer" }}>
            <input type="checkbox" checked={fields.has(f.key)} onChange={() => toggleSet(setFields, f.key)} />
            {t(f.label)}
          </label>
        ))}
      </div>
      <CheckRow checked={overwrite} onChange={() => setOverwrite((v) => !v)} hint={t("Без цього заповнюємо лише порожні поля, вже введені вручну значення не чіпаємо.")}>
        {t("Перезаписувати вже заповнені значення")}
      </CheckRow>
      <CheckRow checked={createMissing} onChange={() => setCreateMissing((v) => !v)}>
        {t("Створити товари, яких ще нема в каталозі")}
      </CheckRow>
      <CheckRow checked={link} onChange={() => setLink((v) => !v)} hint={t("Потрібно для пуша складу на Rozetka, Kasta і Prom.")}>
        {t("Запам'ятати зв'язок товару з лістингом на платформі")}
      </CheckRow>

      <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}>
        <Button onClick={preview} disabled={loading || nothingToImport}>
          {loading && !plan ? t("Завантажую…") : t("Переглянути зміни")}
        </Button>
      </div>

      {error && <div style={{ color: "var(--red)", fontSize: 12.5, marginTop: 10 }}>{error}</div>}
      {done && (
        <div style={{ color: "var(--green)", fontSize: 12.5, marginTop: 10 }}>
          {t("Готово: оновлено {{u}}, створено {{c}}", { u: done.updated, c: done.created })}
          {done.photoErrors?.length > 0 && <span style={{ color: "var(--red)" }}> · {t("фото не завантажились: {{n}}", { n: done.photoErrors.length })}</span>}
        </div>
      )}

      {plan && (
        <div style={{ marginTop: 14 }}>
          {Object.entries(plan.errors || {}).map(([p, msg]) => (
            <div key={p} style={{ color: "var(--red)", fontSize: 12, marginBottom: 4 }}>
              {PLATFORM_LABEL[p] || p}: {msg}
            </div>
          ))}
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
            {t("На платформах: {{items}}. Зіставлено з нашими товарами: {{m}} із {{n}}.", {
              items: Object.entries(plan.stats.platformItems).map(([p, n]) => `${PLATFORM_LABEL[p] || p} — ${n}`).join(", ") || "0",
              m: plan.stats.matchedProducts,
              n: plan.stats.catalogProducts,
            })}
          </div>

          {plan.rows.length === 0 && plan.toCreate.length === 0 && plan.unmatched?.length === 0 && (
            <div style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{t("Нічого змінювати: усе вже збігається або нема що дозаповнити.")}</div>
          )}

          {plan.unmatched?.length > 0 && (
            <div className="panel" style={{ padding: 10, margin: "8px 0" }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
                {t("Без відповідника на платформі: {{n}}", { n: plan.unmatched.length })}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginBottom: 8 }}>
                {t("Назва в CRM і в оголошенні може відрізнятись (укр/рос, порядок слів). ШІ (DUM-E) спробує впізнати той самий товар за змістом і підкаже артикул із платформи — ти підтвердиш кожну пару.")}
              </div>
              <Button onClick={findWithAi} disabled={aiBusy || loading}>
                {aiBusy ? t("ШІ шукає…") : t("Знайти через ШІ")}
              </Button>
              {aiProgress && (
                <span style={{ marginLeft: 10, fontSize: 12, color: "var(--text-muted)" }}>
                  {aiProgress.note || t("Опрацьовано {{d}} із {{n}}", { d: aiProgress.done, n: aiProgress.total })}
                </span>
              )}
              {aiMatches.length > 0 && (
                <div style={{ marginTop: 10, maxHeight: 260, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 6 }}>
                  {aiMatches.map((m) => (
                    <label key={`${m.platform}:${m.externalId}`} style={{ display: "flex", gap: 8, padding: "6px 8px", borderBottom: "1px solid var(--border)", fontSize: 12, cursor: "pointer" }}>
                      <input type="checkbox" checked={aiPicked.has(m.productId)} onChange={() => toggleSet(setAiPicked, m.productId)} />
                      <span>
                        <strong>{m.name}</strong>
                        <span style={{ display: "block", color: "var(--text-muted)" }}>
                          → {PLATFORM_LABEL[m.platform] || m.platform}: {m.listingName}
                        </span>
                        <span style={{ display: "block", color: m.confidence === "high" ? "var(--green)" : "var(--text-faint)" }}>
                          {m.confidence === "high" ? t("Впевнено") : t("Ймовірно — перевір")}
                          {m.article ? ` · ${t("Артикул")}: ${m.article}` : ` · ${t("на платформі артикула нема")}`}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {!aiBusy && aiProgress && aiProgress.done >= aiProgress.total && aiMatches.length < plan.unmatched.length && (
                <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 6 }}>
                  {t("Для решти ШІ не знайшов певного відповідника — ймовірно, цих товарів нема на платформі.")}
                </div>
              )}
            </div>
          )}

          {plan.rows.length > 0 && (
            <>
              <div style={{ fontSize: 12.5, fontWeight: 600, margin: "8px 0 4px" }}>{t("Оновити наявні товари ({{n}})", { n: plan.rows.length })}</div>
              <div style={{ maxHeight: 240, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 6 }}>
                {plan.rows.map((r) => (
                  <label key={r.productId} style={{ display: "flex", gap: 8, padding: "6px 8px", borderBottom: "1px solid var(--border)", fontSize: 12, cursor: "pointer" }}>
                    <input type="checkbox" checked={pickedRows.has(r.productId)} onChange={() => toggleSet(setPickedRows, r.productId)} />
                    <span>
                      <strong>{r.name}</strong>
                      <span style={{ display: "block", color: "var(--text-muted)" }}>{describe(r.changes)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}

          {plan.toCreate.length > 0 && (
            <>
              <div style={{ fontSize: 12.5, fontWeight: 600, margin: "10px 0 4px" }}>{t("Створити нові товари ({{n}})", { n: plan.toCreate.length })}</div>
              <div style={{ maxHeight: 200, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 6 }}>
                {plan.toCreate.map((c) => (
                  <label key={c.key} style={{ display: "flex", gap: 8, padding: "6px 8px", borderBottom: "1px solid var(--border)", fontSize: 12, cursor: "pointer" }}>
                    <input type="checkbox" checked={pickedCreate.has(c.key)} onChange={() => toggleSet(setPickedCreate, c.key)} />
                    <span>
                      <strong>{c.name}</strong>
                      <span style={{ display: "block", color: "var(--text-muted)" }}>
                        {[c.article && `${t("Артикул")}: ${c.article}`, `${t("Ціна")}: ${c.price}`, `${t("Залишок")}: ${c.stock}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}

          {(plan.rows.length > 0 || plan.toCreate.length > 0 || aiMatches.length > 0) && (
            <div style={{ marginTop: 12 }}>
              <Button primary onClick={apply} disabled={loading || totalPicked === 0}>
                {loading ? t("Застосовую…") : t("Застосувати ({{n}})", { n: totalPicked })}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────── Склад: CRM → платформа ────────────────────────────
function StockTab({ api, connectedTypes, onChanged }) {
  const { t } = useLang();
  const [platforms, setPlatforms] = useState(() => new Set(PUSH_PLATFORMS.filter((p) => connectedTypes.has(p.type)).map((p) => p.type)));
  const [cmp, setCmp] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(null); // "compare" | "push" | "auto"
  const [error, setError] = useState(null);
  const [pushNotice, setPushNotice] = useState(null);
  const [auto, setAuto] = useState({ enabled: false, platforms: [], zeroPresence: "not_available" });
  const [autoSaved, setAutoSaved] = useState(false);

  useEffect(() => {
    api("/api/products/stock-auto-push")
      .then((a) => {
        setAuto(a);
        if (a.platforms?.length) setPlatforms(new Set(a.platforms.filter((p) => connectedTypes.has(p))));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const compare = async () => {
    setBusy("compare");
    setError(null);
    try {
      setCmp(await api("/api/products/stock-compare", { method: "POST", body: JSON.stringify({ platforms: [...platforms] }) }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const push = async () => {
    setBusy("push");
    setError(null);
    setPushNotice(null);
    try {
      const { results, linked } = await api("/api/products/sync-stock", { method: "POST", body: JSON.stringify({ platforms: [...platforms] }) });
      const lines = [];
      // Скільки товарів щойно зв'язано з оголошеннями за артикулом (перед пушем бекенд робить це сам).
      const linkedList = Object.entries(linked || {}).map(([p, n]) => `${PLATFORM_LABEL[p] || p} — ${n}`);
      if (linkedList.length) lines.push(t("Зв'язано за артикулом: {{list}}", { list: linkedList.join(", ") }));
      for (const [type, r] of Object.entries(results)) {
        const name = PLATFORM_LABEL[type] || type;
        if (r.accounts) {
          for (const acc of r.accounts) {
            lines.push(
              acc.ok
                ? `${name} (${acc.label}): ${t("оновлено {{updated}}", { updated: acc.updated })}${acc.changed != null && acc.changed < acc.updated ? ` (${t("з них змінено {{changed}}", { changed: acc.changed })})` : ""}${acc.failed > 0 ? `, ${t("помилок {{failed}}", { failed: acc.failed })}` : ""}${acc.skipped > 0 ? `, ${t("пропущено (не зв'язано) {{skipped}}", { skipped: acc.skipped })}` : ""}`
                : `${name} (${acc.label}): ${acc.error}`
            );
            // Які саме товари платформа не прийняла і чому (поки що це віддає лише Prom).
            for (const fp of acc.failedProducts || []) {
              lines.push(t("Не оновлено — арт. {{article}}: {{reason}}", { article: fp.article || fp.name, reason: fp.reason }));
            }
          }
        } else if (r.error) lines.push(`${name}: ${r.error}`);
      }
      setPushNotice(lines.join(" · "));
      onChanged?.();
      if (cmp) compare();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const saveAuto = async (enabled) => {
    setBusy("auto");
    setError(null);
    setAutoSaved(false);
    try {
      const saved = await api("/api/products/stock-auto-push", { method: "PUT", body: JSON.stringify({ enabled, platforms: [...platforms] }) });
      setAuto(saved);
      setAutoSaved(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  // Що ставити на Prom і Епіцентрі, коли залишок 0: "немає в наявності" чи "під замовлення".
  const saveZeroPresence = async (value) => {
    setBusy("zero");
    setError(null);
    try {
      const saved = await api("/api/products/stock-zero-presence", { method: "PUT", body: JSON.stringify({ value }) });
      setAuto((prev) => ({ ...prev, zeroPresence: saved.zeroPresence }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const rows = cmp ? (showAll ? cmp.rows : cmp.rows.filter((r) => r.mismatch)) : [];
  const shownPlatforms = cmp ? PLATFORMS.filter((p) => platforms.has(p.type) && !cmp.errors?.[p.type]) : [];

  return (
    <div>
      <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>
        {t("Склад у CRM — головний. Тут можна перевірити, де залишки на платформах розходяться з ним, і запушити їх — вручну або автоматично.")}
      </div>

      <PlatformChips selected={platforms} setSelected={setPlatforms} connectedTypes={connectedTypes} list={PUSH_PLATFORMS} />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        <Button onClick={compare} disabled={busy != null || !PLATFORMS.some((p) => platforms.has(p.type))}>
          {busy === "compare" ? t("Звіряю…") : t("Звірити склад")}
        </Button>
        <Button primary onClick={push} disabled={busy != null || platforms.size === 0}>
          {busy === "push" ? t("Пушу…") : t("Запушити склад на платформи")}
        </Button>
      </div>
      <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 8 }}>
        {t("Товари автоматично зв'язуються з оголошеннями за артикулом (Kasta — через Rozetka, у неї артикулів нема), тож артикули в CRM мають збігатися з платформами. На Епіцентрі кількості нема — туди йде лише наявність за артикулом: є залишок — «в наявності», 0 — як вибрано нижче. Звірки для Епіцентру нема.")}
      </div>

      {error && <div style={{ color: "var(--red)", fontSize: 12.5, marginBottom: 8 }}>{error}</div>}
      {pushNotice && <div style={{ color: "var(--green)", fontSize: 12.5, marginBottom: 8 }}>{pushNotice}</div>}

      <div className="panel" style={{ padding: 10, marginBottom: 12 }}>
        <div style={{ fontSize: 12.5, marginBottom: 4 }}>
          <strong>{t("Якщо залишок 0 — на Prom і Епіцентрі ставити:")}</strong>
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 4 }}>
          {[
            ["not_available", t("Немає в наявності")],
            ["order", t("Під замовлення")],
          ].map(([value, label]) => (
            <label key={value} style={{ fontSize: 12.5, display: "inline-flex", gap: 5, alignItems: "center", cursor: busy != null ? "default" : "pointer" }}>
              <input
                type="radio"
                name="stock-zero-presence"
                checked={(auto.zeroPresence || "not_available") === value}
                disabled={busy != null}
                onChange={() => saveZeroPresence(value)}
              />
              {label}
            </label>
          ))}
        </div>
        <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 10 }}>
          {t("«Під замовлення» — товар з нулем лишається доступним для покупки. Діє для Prom і Епіцентру.")}
        </div>
        <CheckRow
          checked={auto.enabled}
          onChange={() => saveAuto(!auto.enabled)}
          hint={t("Зміни залишку (замовлення, повернення, ручна правка) самі підуть на обрані вище платформи протягом кількох хвилин. Першу синхронізацію зроби кнопкою вище.")}
        >
          <strong>{t("Пушити склад автоматично")}</strong>
        </CheckRow>
        {auto.enabled && (
          <div style={{ marginTop: 6, display: "flex", gap: 8, alignItems: "center" }}>
            <Button onClick={() => saveAuto(true)} disabled={busy != null || platforms.size === 0}>
              {t("Зберегти вибір платформ")}
            </Button>
            {autoSaved && <span style={{ fontSize: 12, color: "var(--green)" }}>{t("Збережено")}</span>}
            <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
              {t("Зараз: {{p}}", { p: (auto.platforms || []).map((p) => PLATFORM_LABEL[p] || p).join(", ") || "—" })}
            </span>
          </div>
        )}
      </div>

      {cmp && (
        <div>
          {Object.entries(cmp.errors || {}).map(([p, msg]) => (
            <div key={p} style={{ color: "var(--red)", fontSize: 12, marginBottom: 4 }}>{PLATFORM_LABEL[p] || p}: {msg}</div>
          ))}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {t("Розбіжностей: {{m}} із {{n}} товарів. Не знайдено на жодній платформі: {{x}}.", { m: cmp.stats.mismatched, n: cmp.stats.total, x: cmp.stats.notOnAnyPlatform })}
            </span>
            <label style={{ fontSize: 12, display: "inline-flex", gap: 5, alignItems: "center", cursor: "pointer" }}>
              <input type="checkbox" checked={showAll} onChange={() => setShowAll((v) => !v)} />
              {t("Показати всі")}
            </label>
          </div>
          {rows.length === 0 ? (
            <div style={{ fontSize: 12.5, color: "var(--green)" }}>{t("Розбіжностей нема — залишки збігаються.")}</div>
          ) : (
            <div style={{ maxHeight: 300, overflow: "auto", border: "1px solid var(--border)", borderRadius: 6 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "var(--text-faint)" }}>
                    <th style={{ padding: "6px 8px" }}>{t("Товар")}</th>
                    <th style={{ padding: "6px 8px" }}>CRM</th>
                    {shownPlatforms.map((p) => (
                      <th key={p.type} style={{ padding: "6px 8px" }}>{p.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.productId} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: "5px 8px" }}>{r.name}</td>
                      <td style={{ padding: "5px 8px", fontWeight: 600 }}>{r.crmStock}</td>
                      {shownPlatforms.map((p) => {
                        const v = r.platforms[p.type];
                        const diff = v && v.stock != null && v.stock !== r.crmStock;
                        return (
                          <td key={p.type} style={{ padding: "5px 8px", color: diff ? "var(--red)" : "var(--text-muted)", fontWeight: diff ? 600 : 400 }}>
                            {v ? (v.stock ?? "—") : t("нема")}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CatalogSyncModal({ api, connectedTypes, onClose, onChanged }) {
  const { t } = useLang();
  const [tab, setTab] = useState("import");
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
      onClick={onClose}
    >
      <div className="panel" style={{ boxSizing: "border-box", width: 760, maxWidth: "100%", maxHeight: "88vh", overflowY: "auto", padding: 20 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <strong style={{ fontSize: 13.5 }}>{t("Каталог платформ")}</strong>
          <button className="icon-btn" title={t("Закрити")} onClick={onClose}>
            <X size={14} />
          </button>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {[
            ["import", t("Імпорт з платформ")],
            ["stock", t("Склад на платформи")],
          ].map(([key, label]) => (
            <div
              key={key}
              className={`nav-item ${tab === key ? "active" : ""}`}
              style={{ display: "inline-flex", fontSize: 12, padding: "5px 12px", border: "1px solid var(--border)" }}
              onClick={() => setTab(key)}
            >
              {label}
            </div>
          ))}
        </div>
        {tab === "import" ? (
          <ImportTab api={api} connectedTypes={connectedTypes} onChanged={onChanged} />
        ) : (
          <StockTab api={api} connectedTypes={connectedTypes} onChanged={onChanged} />
        )}
      </div>
    </div>
  );
}
