import { useState, useEffect } from "react";
import { Plus, FileUp, X, Wallet } from "lucide-react";
import { useLang, LOCALE_BY_LANG } from "../i18n.jsx";
import { api, API_BASE, authHeaders } from "../lib/api.js";
import { fmt } from "../lib/domain.js";
import { useAsyncGuards } from "../lib/useAsyncGuards.js";

// Вкладка "Фінанси": ручні витрати/доходи, ручний продаж, експорт і чернетка декларації ФОП.
// Власний стан і обробники живуть тут, а не в Dashboard — вкладка не потребує нічого, крім
// кількох спільних списків і дій, які приходять пропсами.
export function FinanceTab({ business, stats, products, chats, supplyItems, loadSupplyItems, loadAll, setError, askConfirm }) {
  const { t, lang } = useLang();
  const { runLocked, isBusy, requestIds } = useAsyncGuards();
  const busyStyle = (key) => (isBusy(key) ? { opacity: 0.5, pointerEvents: "none" } : null);
  const [transactions, setTransactions] = useState([]);
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [newTransaction, setNewTransaction] = useState({ type: "expense", amount: "", description: "" });
  const [showAddSale, setShowAddSale] = useState(false);
  const [newSale, setNewSale] = useState({
    productId: "",
    qty: 1,
    saleAmount: "",
    taxEnabled: false,
    saleType: "regular",
    dropSoldPrice: "",
    chatId: "", // лише для saleType "drop" — прив'язка до партнерського чату (дропера)
    wholesaleUnitPrice: "", // лише для saleType "wholesale" — ціна за 1 шт (зі сходинок товару або вручну)
    materials: [], // [{ id, qty }] — розхідники, що пішли на цю продажу
  });

  const loadTransactions = async () => {
    try {
      const data = await api("/api/transactions?period=month");
      setTransactions(data);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, []);

  // Прямо з вкладки "Фінанси" — лише ручні записи за період (на відміну від повного
  // бізнес-звіту в Налаштуваннях вище).
  const downloadFinanceExport = async (period = "month") => {
    const res = await fetch(`${API_BASE}/api/transactions/export?period=${period}`, { headers: authHeaders() });
    if (!res.ok) {
      // Раніше тут був голий return: кнопка "Експорт" при помилці просто нічого не робила.
      const body = await res.json().catch(() => ({}));
      setError(body.error || t("Помилка запиту {{path}}: {{status}}", { path: "/api/transactions/export", status: res.status }));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "finansy.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  const [taxDeclaration, setTaxDeclaration] = useState(null);
  const [taxDeclarationPeriod, setTaxDeclarationPeriod] = useState("quarter");
  const [taxDeclarationLoading, setTaxDeclarationLoading] = useState(false);
  const loadTaxDeclaration = async (period = taxDeclarationPeriod) => {
    setTaxDeclarationLoading(true);
    setError(null);
    try {
      setTaxDeclaration(await api(`/api/transactions/tax-declaration?period=${period}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setTaxDeclarationLoading(false);
    }
  };

  const createTransaction = () =>
    runLocked("createTransaction", async () => {
      if (!newTransaction.description || newTransaction.amount === "") return;
      try {
        await api("/api/transactions", {
          method: "POST",
          body: JSON.stringify({ ...newTransaction, clientRequestId: requestIds.for("transaction", newTransaction) }),
        });
        requestIds.done("transaction");
        setNewTransaction({ type: "expense", amount: "", description: "" });
        setShowAddTransaction(false);
        await Promise.all([loadTransactions(), loadAll()]);
      } catch (e) {
        setError(e.message);
      }
    });

  const deleteTransaction = (id) =>
    runLocked(`transaction:${id}`, async () => {
      try {
        await api(`/api/transactions/${id}`, { method: "DELETE" });
        await Promise.all([loadTransactions(), loadAll()]);
      } catch (e) {
        setError(e.message);
      }
    });

  // Ручний продаж: дохід + витрати (собівартість товару, пакування, чохол, податок)
  const createSale = () =>
    runLocked("createSale", async () => {
      const s = newSale;
      if (!s.productId || s.saleAmount === "") return;
      try {
        const sale = {
          productId: s.productId,
          qty: Number(s.qty) || 1,
          saleAmount: Number(s.saleAmount),
          taxEnabled: !!s.taxEnabled,
          saleType: s.saleType,
          dropSoldPrice: s.dropSoldPrice === "" ? undefined : Number(s.dropSoldPrice),
          chatId: s.saleType === "drop" && s.chatId ? s.chatId : undefined,
          materials: s.materials.filter((m) => m.id).map((m) => ({ id: m.id, qty: Number(m.qty) || 1 })),
        };
        // clientRequestId: якщо цей самий продаж уже дійшов до сервера (запит "завис", а
        // насправді записався), повтор поверне його ж, а не створить другий і не спише
        // склад ще раз.
        await api("/api/transactions/sale", {
          method: "POST",
          body: JSON.stringify({ ...sale, clientRequestId: requestIds.for("sale", sale) }),
        });
        requestIds.done("sale");
        setNewSale({
          productId: "", qty: 1, saleAmount: "", taxEnabled: false, saleType: "regular",
          dropSoldPrice: "", chatId: "", wholesaleUnitPrice: "", materials: [],
        });
        setShowAddSale(false);
        await Promise.all([loadTransactions(), loadAll()]);
      } catch (e) {
        setError(e.message);
      }
    });

  // Оптова ціна за 1 шт для заданої кількості зі сходинок товару (wholesaleTiers:
  // [{ minQty, price }]) — бере найвищу сходинку, чий minQty ще влазить у qty. null, якщо
  // сходинок немає або жодна не підходить (qty менший за найменший minQty) — тоді власник
  // вписує ціну вручну.
  const wholesaleTierPrice = (product, qty) => {
    const tiers = product?.wholesaleTiers;
    if (!Array.isArray(tiers) || tiers.length === 0) return null;
    const applicable = tiers.filter((tr) => qty >= Number(tr.minQty)).sort((a, b) => Number(b.minQty) - Number(a.minQty))[0];
    return applicable ? Number(applicable.price) : null;
  };

  // Вибір товару в формі продажу: підставляємо суму залежно від типу продажу — звичайна
  // ціна (price) для "regular", дроп-ціна товару (dropPrice) для "drop", ціна зі сходинки
  // під поточну кількість (wholesaleTiers) для "wholesale".
  const onSaleProductChange = (productId) => {
    const product = products.find((p) => p.id === productId);
    setNewSale((prev) => {
      const qty = Number(prev.qty) || 1;
      if (prev.saleType === "drop") {
        return { ...prev, productId, saleAmount: product?.dropPrice != null ? String(product.dropPrice) : "" };
      }
      if (prev.saleType === "wholesale") {
        const tierPrice = wholesaleTierPrice(product, qty);
        return {
          ...prev,
          productId,
          wholesaleUnitPrice: tierPrice != null ? String(tierPrice) : "",
          saleAmount: tierPrice != null ? String(tierPrice * qty) : "",
        };
      }
      return {
        ...prev,
        productId,
        saleAmount: product && prev.saleAmount === "" ? String(product.price ?? "") : prev.saleAmount,
      };
    });
  };

  // Перемикання типу продажу — перераховуємо суму під уже обраний товар/кількість,
  // так само як при виборі товару вище.
  const onSaleTypeChange = (saleType) => {
    setNewSale((prev) => {
      const product = products.find((p) => p.id === prev.productId);
      const qty = Number(prev.qty) || 1;
      if (saleType === "drop") {
        return { ...prev, saleType, saleAmount: product?.dropPrice != null ? String(product.dropPrice) : "" };
      }
      if (saleType === "wholesale") {
        const tierPrice = wholesaleTierPrice(product, qty);
        return {
          ...prev,
          saleType,
          wholesaleUnitPrice: tierPrice != null ? String(tierPrice) : prev.wholesaleUnitPrice,
          saleAmount: tierPrice != null ? String(tierPrice * qty) : prev.saleAmount,
        };
      }
      return { ...prev, saleType, saleAmount: product ? String(product.price ?? "") : prev.saleAmount };
    });
  };

  // Кількість у формі продажу — для "wholesale" одразу підтягує ціну під нову сходинку
  // (якщо власник ще не вписав ціну за штуку вручну) і перераховує суму продажу.
  const onSaleQtyChange = (value) => {
    setNewSale((prev) => {
      if (prev.saleType !== "wholesale") return { ...prev, qty: value };
      const product = products.find((p) => p.id === prev.productId);
      const qty = Number(value) || 1;
      const tierPrice = wholesaleTierPrice(product, qty);
      const unitPrice = tierPrice != null ? tierPrice : Number(prev.wholesaleUnitPrice) || 0;
      return {
        ...prev,
        qty: value,
        wholesaleUnitPrice: tierPrice != null ? String(tierPrice) : prev.wholesaleUnitPrice,
        saleAmount: unitPrice ? String(unitPrice * qty) : prev.saleAmount,
      };
    });
  };

  // Ручна ціна за 1 шт (опт) — перераховує суму продажу як qty × ціна; сама сума лишається
  // й далі окремо редагованою (власник може її перевизначити напряму).
  const onWholesaleUnitPriceChange = (value) => {
    setNewSale((prev) => {
      const qty = Number(prev.qty) || 1;
      const unitPrice = Number(value) || 0;
      return { ...prev, wholesaleUnitPrice: value, saleAmount: unitPrice ? String(unitPrice * qty) : prev.saleAmount };
    });
  };

  const expenses = transactions.filter((tx) => tx.type === "expense");
  const income = transactions.filter((tx) => tx.type === "income");
  const expensesTotal = expenses.reduce((s, tx) => s + tx.amount, 0);
  const incomeTotal = income.reduce((s, tx) => s + tx.amount, 0);
  return (
    <>
      <p className="page-sub">
        {t("Витрати й доходи, які не рахуються автоматично із замовлень — пакування, реклама, оренда, прямі оплати на реквізити тощо. Цей місяць.")}
      </p>

      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        <div
          className="nav-item"
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => setShowAddTransaction((v) => !v)}
        >
          <Plus size={14} style={{ marginRight: 5 }} /> {t("Додати запис")}
        </div>
        <div
          className="nav-item"
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => {
            setShowAddSale((v) => !v);
            if (supplyItems.length === 0) loadSupplyItems();
          }}
        >
          <Plus size={14} style={{ marginRight: 5 }} /> {t("Додати продаж")}
        </div>
        <div
          className="nav-item"
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => downloadFinanceExport("month")}
        >
          <FileUp size={14} style={{ marginRight: 5 }} /> {t("Експорт (.xlsx)")}
        </div>
      </div>

      {showAddTransaction && (
        <div className="panel" style={{ marginBottom: 14, position: "relative" }}>
          <button
            className="icon-btn"
            title={t("Закрити")}
            style={{ position: "absolute", top: 10, right: 10 }}
            onClick={() => setShowAddTransaction(false)}
          >
            <X size={13} />
          </button>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", gap: 12, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Тип")}
              </label>
              <select
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                value={newTransaction.type}
                onChange={(e) => setNewTransaction({ ...newTransaction, type: e.target.value })}
              >
                <option value="expense">{t("Витрата")}</option>
                <option value="income">{t("Дохід")}</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Сума, грн")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                type="number"
                placeholder={t("Напр. 80")}
                value={newTransaction.amount}
                onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Опис")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                placeholder={t("Напр. Пакування, Реклама Instagram, Оплата на реквізити")}
                value={newTransaction.description}
                onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
              />
            </div>
          </div>
          <div className="nav-item" style={{ display: "inline-flex", ...busyStyle("createTransaction") }} onClick={createTransaction}>
            {t("Зберегти")}
          </div>
        </div>
      )}

      {showAddSale && (
        <div className="panel" style={{ marginBottom: 14, position: "relative" }}>
          <button
            className="icon-btn"
            title={t("Закрити")}
            style={{ position: "absolute", top: 10, right: 10 }}
            onClick={() => setShowAddSale(false)}
          >
            <X size={13} />
          </button>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 10 }}>
            {newSale.saleType === "drop"
              ? t("Ручний продаж (дроп): дроп-ціна товару мінус собівартість")
              : newSale.saleType === "wholesale"
              ? t("Ручний продаж (опт): сума опт-продажу мінус собівартість")
              : t("Ручний продаж: дохід мінус собівартість, пакування, чохол і податок")}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Тип продажу")}
              </label>
              <select
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                value={newSale.saleType}
                onChange={(e) => onSaleTypeChange(e.target.value)}
              >
                <option value="regular">{t("Звичайний продаж")}</option>
                <option value="wholesale">{t("Оптовий продаж")}</option>
                <option value="drop">{t("Продаж по дропу")}</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Товар")}
              </label>
              <select
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                value={newSale.productId}
                onChange={(e) => onSaleProductChange(e.target.value)}
              >
                <option value="">{t("— вибери товар —")}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.price} ₴{p.cost ? ` (собів. ${p.cost} ₴)` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {t("Кількість")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                type="number"
                min={1}
                value={newSale.qty}
                onChange={(e) => onSaleQtyChange(e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 4 }}>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                {newSale.saleType === "drop"
                  ? t("Дроп-ціна (дохід), грн")
                  : newSale.saleType === "wholesale"
                  ? t("Сума продажу (опт), грн")
                  : t("Сума продажу, грн")}
              </label>
              <input
                className="cost-input"
                style={{ width: "100%", marginTop: 4 }}
                type="number"
                placeholder={t("Напр. 1500")}
                value={newSale.saleAmount}
                onChange={(e) => setNewSale({ ...newSale, saleAmount: e.target.value })}
              />
            </div>
            {newSale.saleType === "drop" ? (
              <div>
                <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                  {t("Дропер (чат співпраці)")}
                </label>
                <select
                  className="cost-input"
                  style={{ width: "100%", marginTop: 4 }}
                  value={newSale.chatId}
                  onChange={(e) => setNewSale({ ...newSale, chatId: e.target.value })}
                >
                  <option value="">{t("— без прив'язки —")}</option>
                  {chats.filter((c) => c.category === "partner").map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : newSale.saleType === "wholesale" ? (
              <div>
                <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
                  {t("Ціна за 1 шт (опт), грн")}
                </label>
                <input
                  className="cost-input"
                  style={{ width: "100%", marginTop: 4 }}
                  type="number"
                  placeholder={t("Напр. 450")}
                  value={newSale.wholesaleUnitPrice}
                  onChange={(e) => onWholesaleUnitPriceChange(e.target.value)}
                />
              </div>
            ) : (
              <div></div>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 22 }}>
              <input
                type="checkbox"
                checked={!!newSale.taxEnabled}
                onChange={(e) => setNewSale({ ...newSale, taxEnabled: e.target.checked })}
              />
              <span style={{ fontSize: 12.5 }}>
                {t("Враховувати податок")}
                <span style={{ display: "block", color: "var(--text-faint)", fontSize: 11 }}>
                  {t("рахується автоматично за ставкою з налаштувань ФОП")}
                </span>
              </span>
            </div>
          </div>
          {newSale.saleType === "drop" && newSale.productId && products.find((p) => p.id === newSale.productId)?.dropPrice == null && (
            <p style={{ fontSize: 11.5, color: "var(--amber)", marginBottom: 10, marginTop: -4 }}>
              {t("У цього товару не вказана дроп-ціна — задай її у вкладці «Товари» (стовпчик «Дроп ціна») або впиши суму вручну тут.")}
            </p>
          )}
          {newSale.saleType === "wholesale" && newSale.productId && !products.find((p) => p.id === newSale.productId)?.wholesaleTiers?.length && (
            <p style={{ fontSize: 11.5, color: "var(--amber)", marginBottom: 10, marginTop: -4 }}>
              {t("У цього товару не задані опт-сходинки — вкажи ціну за штуку вручну, або задай сходинки у вкладці «Товари» (іконка шарів біля товару).")}
            </p>
          )}
          <div style={{ marginBottom: 10 }}>
            <label style={{ fontSize: 11.5, color: "var(--text-faint)", display: "block", minHeight: 16 }}>
              {t("Розхідники, що пішли на продажу (із вкладки «Матеріали»)")}
            </label>
            {supplyItems.length === 0 ? (
              <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 4 }}>
                {t("Спершу додай розхідники у вкладці «Матеріали» — тоді їх можна буде обрати тут")}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
                {supplyItems.map((m) => {
                  const sel = newSale.materials.find((x) => x.id === m.id);
                  return (
                    <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={!!sel}
                        onChange={(e) => {
                          const on = e.target.checked;
                          setNewSale((prev) => ({
                            ...prev,
                            materials: on
                              ? [...prev.materials, { id: m.id, qty: 1 }]
                              : prev.materials.filter((x) => x.id !== m.id),
                          }));
                        }}
                      />
                      <span style={{ fontSize: 12.5, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {m.name}{m.variant ? ` · ${m.variant}` : ""}
                        <span style={{ color: "var(--text-faint)", marginLeft: 6 }}>
                          ({m.cost ? `${m.cost} ₴/шт` : t("собівартість не вказана")})
                        </span>
                      </span>
                      <input
                        className="cost-input"
                        style={{ width: 64 }}
                        type="number"
                        min={1}
                        disabled={!sel}
                        value={sel?.qty ?? 1}
                        onChange={(e) =>
                          setNewSale((prev) => ({
                            ...prev,
                            materials: prev.materials.map((x) =>
                              x.id === m.id ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="nav-item" style={{ display: "inline-flex", ...busyStyle("createSale") }} onClick={createSale}>
            {t("Зберегти продаж")}
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: business?.fopEnabled ? "1fr 1fr 1fr" : "1fr 1fr", gap: 14, marginBottom: 20 }}>
        <div className="kpi-card" style={{ "--accent-c": "#E5646B" }}>
          <div className="kpi-label">{t("Витрати (ручні)")}</div>
          <div className="kpi-value">{fmt(expensesTotal)} ₴</div>
        </div>
        <div className="kpi-card" style={{ "--accent-c": "#6FCF7B" }}>
          <div className="kpi-label">{t("Дохід (ручний)")}</div>
          <div className="kpi-value">{fmt(incomeTotal)} ₴</div>
        </div>
        {business?.fopEnabled && (
          <div className="kpi-card" style={{ "--accent-c": "#E3A542" }}>
            <div className="kpi-label">{t("Податок (ФОП)")}</div>
            <div className="kpi-value">{fmt(stats.fopTax)} ₴</div>
            <div className="kpi-delta" style={{ color: "var(--text-faint)" }}>
              {t("рахується автоматично за твоєю ставкою — не ручний запис")}
            </div>
          </div>
        )}
      </div>

      <div className="panel" style={{ padding: 0, marginBottom: business?.fopEnabled ? 14 : 0 }}>
        {transactions.length === 0 && (
          <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: 14 }}>
            {t("Записів ще немає. Додай витрату чи дохід, який не пов'язаний напряму із замовленням — наприклад, пакування, рекламу чи оплату, яку клієнт зробив прямо на реквізити.")}
          </p>
        )}
        {(() => {
          // Групуємо пару income+expense одного ручного продажу (saleGroupId)
          // в один рядок: показуємо дохід і прибуток. Решта — звичайні записи.
          const groups = new Map();
          for (const tx of transactions) {
            if (tx.saleGroupId) {
              if (!groups.has(tx.saleGroupId)) groups.set(tx.saleGroupId, { income: null, expense: null, occurredAt: tx.occurredAt, saleType: tx.saleType, productName: tx.productName, qty: tx.qty, chatName: tx.chatName });
              const g = groups.get(tx.saleGroupId);
              if (tx.type === "income") g.income = tx;
              else g.expense = tx;
            } else {
              groups.set(`single_${tx.id}`, { single: tx });
            }
          }
          const items = Array.from(groups.values()).sort((a, b) => {
            const da = a.income?.occurredAt || a.single?.occurredAt || a.occurredAt;
            const db = b.income?.occurredAt || b.single?.occurredAt || b.occurredAt;
            return new Date(db) - new Date(da);
          });
          return items.map((g) => {
            if (g.single) {
              const tx = g.single;
              return (
                <div key={tx.id} className="chat-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="chat-name">{tx.description}</div>
                    <div className="chat-msg">
                      {new Date(tx.occurredAt).toLocaleDateString(LOCALE_BY_LANG[lang])}
                    </div>
                  </div>
                  <div
                    className="num"
                    style={{ color: tx.type === "income" ? "var(--green)" : "var(--red)", fontWeight: 600 }}
                  >
                    {tx.type === "income" ? "+" : "−"}
                    {fmt(tx.amount)} ₴
                  </div>
                  <button
                    className="icon-btn"
                    title={t("Видалити")}
                    onClick={() =>
                      askConfirm(
                        tx.type === "income"
                          ? t("Прибрати дохід «{{name}}»?", { name: tx.description })
                          : t("Прибрати витрату «{{name}}»?", { name: tx.description }),
                        () => deleteTransaction(tx.id)
                      )
                    }
                  >
                    <X size={13} />
                  </button>
                </div>
              );
            }
            // Ручний продаж: пара income+expense
            const inc = g.income;
            const exp = g.expense;
            const profit = (inc?.amount || 0) - (exp?.amount || 0);
            const isDrop = g.saleType === "drop";
            const isWholesale = g.saleType === "wholesale";
            const label = isDrop ? t("Продаж по дропу") : isWholesale ? t("Оптовий продаж") : t("Продаж");
            const title = `${label}: ${g.productName || ""} ×${g.qty || 1}`;
            return (
              <div key={inc?.id || g.saleGroupId} className="chat-item">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="chat-name">{title}</div>
                  <div className="chat-msg">
                    {new Date(g.occurredAt).toLocaleDateString(LOCALE_BY_LANG[lang])}
                    {isDrop && g.chatName && (
                      <span style={{ marginLeft: 8, color: "var(--text-faint)" }}>
                        {t("дропер:")} {g.chatName}
                      </span>
                    )}
                    {isDrop && !!g.income?.dropSoldPrice && (
                      <span style={{ marginLeft: 8, color: "var(--text-faint)" }}>
                        {t("дропер продав за")} {fmt(g.income.dropSoldPrice)} ₴
                      </span>
                    )}
                    {g.income?.notes && (
                      <span style={{ marginLeft: 8, color: "var(--text-faint)" }}>{g.income.notes}</span>
                    )}
                  </div>
                </div>
                <div className="num" style={{ color: profit >= 0 ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                  {profit >= 0 ? "+" : ""}{fmt(profit)} ₴
                </div>
                <button
                  className="icon-btn"
                  title={t("Видалити")}
                  onClick={() =>
                    askConfirm(
                      t("Прибрати продаж «{{name}}» ×{{qty}}?", { name: g.productName || "", qty: g.qty || 1 }),
                      () => deleteTransaction(inc?.id || exp?.id)
                    )
                  }
                >
                  <X size={13} />
                </button>
              </div>
            );
          });
        })()}
      </div>

      {business?.fopEnabled && (
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Wallet size={15} /> {t("Чернетка податкової декларації (ФОП)")}
            </div>
          </div>
          <p className="panel-note" style={{ marginBottom: 10, lineHeight: 1.5 }}>
            {t("Цифри рахуються з реальних даних CRM за твоїми ставками з Налаштувань. Подання декларації — вручну, у кабінеті платника податків.")}
          </p>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
            <select
              className="cost-input"
              style={{ width: "auto" }}
              value={taxDeclarationPeriod}
              onChange={(e) => { setTaxDeclarationPeriod(e.target.value); loadTaxDeclaration(e.target.value); }}
            >
              <option value="month">{t("Місяць")}</option>
              <option value="quarter">{t("Квартал")}</option>
              <option value="year">{t("Рік")}</option>
            </select>
            <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={() => loadTaxDeclaration()}>
              {taxDeclarationLoading ? t("Рахую…") : t("Сформувати")}
            </div>
          </div>
          {taxDeclaration && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
                <div className="kpi-card" style={{ "--accent-c": "#5B9BD1" }}>
                  <div className="kpi-label">{t("Дохід ({{p}})", { p: taxDeclaration.periodLabel })}</div>
                  <div className="kpi-value">{fmt(taxDeclaration.revenue)} ₴</div>
                </div>
                <div className="kpi-card" style={{ "--accent-c": "#E3A542" }}>
                  <div className="kpi-label">{t("ЄСВ + єдиний податок")}</div>
                  <div className="kpi-value">{fmt(taxDeclaration.totalTax)} ₴</div>
                </div>
                <div className="kpi-card" style={{ "--accent-c": "#E5646B" }}>
                  <div className="kpi-label">{t("Замовлень у періоді")}</div>
                  <div className="kpi-value">{fmt(taxDeclaration.ordersCount)}</div>
                </div>
              </div>
              {taxDeclaration.summary && (
                <p style={{ fontSize: 12.5, lineHeight: 1.6, marginBottom: 10 }}>{taxDeclaration.summary}</p>
              )}
              {taxDeclaration.checklist?.length > 0 && (
                <ul style={{ fontSize: 12, lineHeight: 1.6, paddingLeft: 18, color: "var(--text-muted)" }}>
                  {taxDeclaration.checklist.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
