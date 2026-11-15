import { useMemo, useRef, useState } from "react";
import { api, API_BASE, authHeaders } from "../../lib/api.js";
import { parseNonNegativeNumber } from "../../lib/asyncGuards.js";

// Каталог товарів: підсумки, аналіз перезамовлення, таблиця, додавання, імпорт, ШІ-оновлення залишків.
// Стан і дії цієї частини вкладки «Товари» (розмітка — tabs/products/ProductsCatalogSection.jsx).
// Викликається з useProductsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useProductsCatalog({
  askConfirm, dirtyFieldsRef, latest, loadAll, productPhotoInputRef, productPhotoTargetId, products,
  reorderAnalysis, runLocked, serialWrite, setError, setProducts, setWholesaleTiersModal, showNotice, t,
}) {
  const [productSearch, setProductSearch] = useState("");

 // "all" | "outOfStock" | "own" | "drop"
  const [productSort, setProductSort] = useState({ key: null, dir: "asc" });

 // key: "price"|"cost"|"stock"|"margin"|"profit"
  // Точковий пуш складу одного товару (кнопка в рядку "Товари", pushSingleProductStock нижче):
  // pushingProductId — який товар зараз пушиться (спінер/дизейбл кнопки), pushedProductId —
  // короткий зелений "✓" одразу після успіху, сам себе прибирає через 2.5с.
  const [pushingProductId, setPushingProductId] = useState(null);
  const [pushedProductId, setPushedProductId] = useState(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  // Швидкий доступ до аналізу перезамовлення за id товару — використовується для рядків товарів.
  const reorderByProductId = useMemo(() => {
    const map = {};
    (reorderAnalysis?.items || []).forEach((it) => { map[it.productId] = it; });
    return map;
  }, [reorderAnalysis]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: "", price: "", cost: "", stock: "", dropPrice: "", article: "" });
  const [importResult, setImportResult] = useState(null);
  const [stockAssistantInput, setStockAssistantInput] = useState("");
  const [stockAssistantBusy, setStockAssistantBusy] = useState(false);
  const [stockAssistantResult, setStockAssistantResult] = useState(null);
  const [importing, setImporting] = useState(false);
  const [sheetUrl, setSheetUrl] = useState("");
  const fileInputRef = useRef(null);

  // Точкові перезавантаження одного списку. Як і loadAll вище, позначають свій запит через
  // latest — відповідь, яка стартувала раніше за новішу правку чи новіше завантаження,
  // відкидається, а не затирає свіжіші дані на екрані.
  const loadProducts = async () => {
    const token = latest.begin("products");
    try {
      const data = await api("/api/products");
      if (latest.isCurrent("products", token)) setProducts(data);
    } catch (e) {
      setError(e.message);
    }
  };

  // Платформи, з якими працює модалка «Каталог платформ» (CatalogSyncModal.jsx: імпорт, звірка,
  // ручний і автоматичний пуш складу) — кнопку показуємо, лише коли підключено хоч одну з них.
  // Той самий список, що STOCK_SYNC_SUPPORTED_TYPES у бекенді (services/stockPush.js). Епіцентр —
  // лише пуш наявності за артикулом (імпорту й звірки для нього нема). Окрема кнопка
  // «Синхронізувати склад» прибрана — усе (вхідні й вихідні дані) тепер у цій модалці.
  const CATALOG_PLATFORM_TYPES = ["prom", "kasta", "rozetka", "epicentr"];

  const importProductsFile = async (file) => {
    if (!file) return;
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/products/import`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка імпорту"));
      setImportResult(data);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setImporting(false);
    }
  };

  const importProductsFromSheet = async () => {
    if (!sheetUrl) return;
    setImporting(true);
    setImportResult(null);
    try {
      const data = await api("/api/products/import-sheet-url", {
        method: "POST",
        body: JSON.stringify({ url: sheetUrl }),
      });
      setImportResult(data);
      setSheetUrl("");
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setImporting(false);
    }
  };

  const editProductField = (id, field, value) => {
    dirtyFieldsRef.current.add(`product:${id}:${field}`);
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  // Збереження поля товару (blur/Enter у таблиці). Одні правила на всі поля — раніше кожен
  // commit* мав власну копію і власні діри:
  //  - поле не чіпали — нічого не шлемо;
  //  - записи одного товару йдуть на сервер по черзі (serialWrite), швидкі правки не
  //    обганяють одна одну;
  //  - сервер відмовив — перечитуємо товари, щоб на екрані не лишилось значення, якого
  //    насправді немає в базі.
  const saveProductField = async (id, field, toValue) => {
    if (!dirtyFieldsRef.current.delete(`product:${id}:${field}`)) return;
    const value = toValue();
    if (value === undefined) {
      setError(t("Тут має бути число, 0 або більше — зміну не збережено"));
      await loadProducts();
      return;
    }
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
    try {
      await serialWrite(`product:${id}`, () =>
        api(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify({ [field]: value }) })
      );
    } catch (e) {
      setError(e.message);
      await loadProducts();
    }
  };

  // Числове поле: порожньо / не число / від'ємне — НЕ зберігаємо (undefined → saveProductField
  // поверне в поле справжнє значення). Раніше "Number(value) || 0" мовчки робив із цього 0:
  // випадково стерте поле залишку ставало "0 шт" і з автопушем ішло на Prom як "немає в
  // наявності". Усі ці поля в базі цілі (грн / штуки), тож округлюємо.
  const wholeNumber = (value) => parseNonNegativeNumber(value, { integer: true }) ?? undefined;

  const commitCost = (id, value) => saveProductField(id, "cost", () => wholeNumber(value));

  // Лише для дроп-товарів з Ринку (p.sourceListingId) — ціна продажу приходить як рекомендована
  // (РРЦ постачальника при "Взяти на дроп"), але власник продає кінцевому клієнту сам, тож має
  // право її змінити. Для звичайних товарів цей інпут узагалі не рендериться (див. таблицю).
  const commitPrice = (id, value) => saveProductField(id, "price", () => wholeNumber(value));

  const commitStock = (id, value) => saveProductField(id, "stock", () => wholeNumber(value));

  // Артикул/код товару — використовується бекендом (services/prom.js, kasta.js) для
  // зіставлення позиції замовлення з платформи з товаром каталогу, точніше за назву чи
  // внутрішній ID. Текст, не число (артикули бувають з літерами) — порожнє значення = null.
  const commitArticle = (id, value) => saveProductField(id, "article", () => (value.trim() === "" ? null : value.trim()));

  // Опційне поле — не всі власники працюють з дроперами. Порожнє значення = null
  // (не 0 — 0 виглядав би як "віддаю товар дроперу задарма").
  const commitDropPrice = (id, value) => saveProductField(id, "dropPrice", () => (value === "" ? null : wholeNumber(value)));

  const openWholesaleTiersModal = (product) => {
    const tiers = Array.isArray(product.wholesaleTiers) && product.wholesaleTiers.length
      ? product.wholesaleTiers.map((tr) => ({ minQty: String(tr.minQty), price: String(tr.price) }))
      : [{ minQty: "", price: "" }];
    setWholesaleTiersModal({ id: product.id, name: product.name, tiers, saving: false });
  };

  const deleteProduct = (id) => {
    const product = products.find((p) => p.id === id);
    askConfirm(t("Прибрати товар «{{name}}»?", { name: product?.name }), async () => {
      try {
        await api(`/api/products/${id}`, { method: "DELETE" });
        setProducts((prev) => prev.filter((p) => p.id !== id));
      } catch (e) {
        setError(e.message);
      }
    });
  };

  // Точковий пуш складу ОДНОГО товару на платформи (кнопка в рядку таблиці "Товари") — на
  // відміну від великої кнопки "Синхронізувати склад" у «Каталозі платформ» (весь каталог
  // разом), тут менший ризик ненавмисно зачепити щось стороннє. Бекенд сам визначає, на
  // які підключені платформи пушити (routes/products.js POST /:id/push-stock).
  const pushSingleProductStock = async (product) => {
    setPushingProductId(product.id);
    try {
      const { results } = await api(`/api/products/${product.id}/push-stock`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      // Результат по платформах ділимо на три різні ситуації — раніше все летіло в загальний
      // червоний банер "Не вдалось звʼязатись із сервером… localhost:4000", хоча сервер відповів
      // нормально: платформа просто не знає цього товару за артикулом.
      //   pushed    — залишок реально оновлено;
      //   notLinked — бекенд повернув {ok:false} БЕЗ accounts: для одного товару це завжди "нема
      //               зв'язку з оголошенням" (stockPush.js, linked.length === 0), а не збій;
      //   failed    — платформа/акаунт відповіли помилкою або не знайшли товар.
      const platformLabels = { prom: "Prom", kasta: "Kasta", rozetka: "Rozetka", epicentr: t("Епіцентр") };
      const pushed = [];
      const notLinked = [];
      const failed = [];
      for (const [platform, r] of Object.entries(results || {})) {
        const label = platformLabels[platform] || platform;
        if (r.accounts) {
          // updated===0 — завжди погано, незалежно від failed: тут пушиться рівно ОДИН товар,
          // тож "0 оновлено й 0 помилок" не буває при реальному успіху — це ознака, що платформа
          // повернула відповідь у форматі, якого бекенд не впізнав (живий кейс: Kasta API реально
          // віддає "not-found" через дефіс, бекенд читав неіснуюче "not_found" — і показував
          // "все ок" на товар, який насправді не оновився).
          const bad = r.accounts.find((a) => !a.ok || a.updated === 0);
          if (!bad) {
            pushed.push(label);
          } else {
            // Prom може віддати причину відмови по товару і рядком, і об'єктом — не губимо жодну.
            const perProduct = Object.values(bad.errors || {})[0];
            const detail = bad.error || bad.failedProducts?.[0]?.reason || (perProduct && (typeof perProduct === "string" ? perProduct : JSON.stringify(perProduct))) || t("товар не знайдено на платформі");
            failed.push(`${label}: ${detail}`);
          }
        } else if (r.ok === false) {
          notLinked.push(label);
        }
      }
      if (pushed.length) {
        setPushedProductId(product.id);
        setTimeout(() => setPushedProductId((cur) => (cur === product.id ? null : cur)), 2500);
      }
      if (notLinked.length || failed.length) {
        const lines = [];
        if (pushed.length) lines.push(t("Залишок оновлено: {{list}}.", { list: pushed.join(", ") }));
        if (notLinked.length) {
          lines.push(
            t("Не оновлено (товар не зв'язаний з оголошенням): {{list}}. Артикул товару в CRM має збігатися з артикулом на платформі — перевір у вкладці «Імпорт з платформ».", { list: notLinked.join(", ") })
          );
        }
        if (failed.length) lines.push(t("Помилка оновлення залишку: {{list}}", { list: failed.join(" · ") }));
        showNotice(lines.join("\n"));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setPushingProductId(null);
    }
  };

  // Один прихований <input type="file"> на всю таблицю товарів — і для першого завантаження
  // (кнопка "+" в рядку), і для "Замінити" в модалці перегляду. productPhotoTargetId.current
  // каже, для якого товару призначений наступний вибір файлу.
  const triggerProductPhotoUpload = (id) => {
    productPhotoTargetId.current = id;
    productPhotoInputRef.current?.click();
  };

  const runStockAssistant = async () => {
    if (!stockAssistantInput.trim() || stockAssistantBusy) return;
    setStockAssistantBusy(true);
    setStockAssistantResult(null);
    try {
      const result = await api("/api/products/stock-assistant", {
        method: "POST",
        body: JSON.stringify({ message: stockAssistantInput }),
      });
      setStockAssistantResult(result);
      setStockAssistantInput("");
      if (result.applied.length > 0) {
        setProducts((prev) =>
          prev.map((p) => {
            const applied = result.applied.find((a) => a.productId === p.id);
            return applied ? { ...p, stock: applied.newStock } : p;
          })
        );
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setStockAssistantBusy(false);
    }
  };

  const addProduct = () =>
    runLocked("addProduct", async () => {
      if (!newProduct.name || newProduct.price === "" || newProduct.cost === "") return;
      try {
        const created = await api("/api/products", {
          method: "POST",
          body: JSON.stringify(newProduct),
        });
        setProducts((prev) => [...prev, created]);
        setNewProduct({ name: "", price: "", cost: "", stock: "", dropPrice: "", article: "" });
        setShowAddProduct(false);
      } catch (e) {
        setError(e.message);
      }
    });

  return {
    addProduct, CATALOG_PLATFORM_TYPES, commitArticle, commitCost, commitDropPrice, commitPrice, commitStock,
    deleteProduct, editProductField, fileInputRef, importing, importProductsFile, importProductsFromSheet,
    importResult, newProduct, openWholesaleTiersModal, productSearch, productSort, pushedProductId,
    pushingProductId, pushSingleProductStock, reorderByProductId, reorderOpen, runStockAssistant, setImportResult,
    setNewProduct, setProductSearch, setProductSort, setReorderOpen, setSheetUrl, setShowAddProduct,
    setStockAssistantInput, sheetUrl, showAddProduct, stockAssistantBusy, stockAssistantInput,
    stockAssistantResult, triggerProductPhotoUpload,
  };
}
