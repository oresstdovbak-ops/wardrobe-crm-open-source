import { useEffect, useRef, useState } from "react";
import { api, API_BASE, authHeaders } from "../lib/api.js";
import { useProductsCatalog } from "./products/useProductsCatalog.js";
import { useSupplies } from "./products/useSupplies.js";

// Домен вкладки «Товари» та її вікон (імпорт з платформ, фото товару, опт-ціни). Каталог і матеріали
// мають власні під-хуки (domains/products/useProductsCatalog, useSupplies); тут — спільне для обох
// сторінок і логіка вікон. Викликається в Dashboard, тому стан живе стільки ж, скільки застосунок.
export function useProductsDomain({
  askConfirm, business, connectedTypes, emptyNewListing, latest, loadAll, loadSupplyItems, onBusinessUpdate,
  platformImportResult, productPhotoInputRef, productPhotoTargetId, products, reorderAnalysis, runLocked,
  serialWrite, setEditingListingId, setError, setNewListing, setPlatformImportApplyResult,
  setPlatformImportLinkError, setPlatformImportResult, setProductPhotoModal, setProducts, setShowNewListing,
  setShowPlatformImport, setSupplyItems, setTab, setWholesaleTiersModal, showNotice, supplyItems, t, tab,
  wholesaleTiersModal,
}) {
  // Які поля таблиць власник реально правив з моменту останнього збереження — щоб blur без
  // правки (просто перехід Tab-ом по рядку) не слав зайвий PATCH.
  const dirtyFieldsRef = useRef(new Set());
  const [productFilter, setProductFilter] = useState("all");

  const [supplyReorderAnalysis, setSupplyReorderAnalysis] = useState(null);

  const [platformImportSelection, setPlatformImportSelection] = useState(new Set(["prom", "instagram", "olx"]));
  const [platformImportLoading, setPlatformImportLoading] = useState(false);
  const [platformImportApplying, setPlatformImportApplying] = useState(false);
  const [platformImportLinkUrl, setPlatformImportLinkUrl] = useState("");
  const [platformImportLinkLoading, setPlatformImportLinkLoading] = useState(false);

  const togglePlatformImportSelection = (platform) => {
    setPlatformImportSelection((prev) => {
      const next = new Set(prev);
      next.has(platform) ? next.delete(platform) : next.add(platform);
      return next;
    });
  };

  const runPlatformImport = async () => {
    // Фільтруємо на непідключені платформи ТУТ, а не лише в чекбоксах нижче: чекбокс
    // непідключеної платформи виглядає неактивним/сірим (isConnected у рендері), але сам
    // platformImportSelection і так містив "instagram"/"olx" з початкового стану, а зняти
    // позначку з вимкненого чекбоксу неможливо. Живий баг, знайдений власником: клієнт
    // підключив лише Prom, натиснув "Синхронізувати" — товари з Prom підтягнулись нормально,
    // але бекенд однаково отримував instagram+olx у списку платформ і повертав по них реальну
    // (хоч і не критичну) помилку "не підключено", яка червоним лягала в панель помилок.
    const platforms = [...platformImportSelection].filter((p) => connectedTypes.has(p));
    if (platforms.length === 0) return;
    setPlatformImportLoading(true);
    setPlatformImportResult(null);
    setPlatformImportApplyResult(null);
    try {
      const data = await api("/api/products/import-from-platforms", {
        method: "POST",
        body: JSON.stringify({ platforms }),
      });
      setPlatformImportResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setPlatformImportLoading(false);
    }
  };

  // Вставка окремого посилання на Telegram-пост чи канал — на відміну від runPlatformImport
  // вище (одна ПІДКЛЮЧЕНА платформа = усі товари одразу), тут одна дія = одне посилання, тож
  // додає результат ДО вже наявного списку кандидатів, а не замінює його — власник міг уже
  // синхронізувати Prom/Instagram/OLX і хоче доточити ще й конкретний TG-пост, не втрачаючи
  // те, що вже знайшлось.
  const runPlatformImportFromLink = async () => {
    if (!platformImportLinkUrl.trim()) return;
    setPlatformImportLinkLoading(true);
    setPlatformImportLinkError(null);
    try {
      const data = await api("/api/products/import-from-link", {
        method: "POST",
        body: JSON.stringify({ url: platformImportLinkUrl.trim() }),
      });
      setPlatformImportResult((prev) => {
        const base = prev || { candidates: [], errors: {} };
        const byId = new Map(base.candidates.map((c) => [c.id, c]));
        for (const c of data.candidates) {
          // cost/dropPrice/stock — ЛИШЕ те, що власник сам вписав рядком вище
          // (setPlatformCandidateField); жодна платформа їх не віддає, тож у свіжому "c" з
          // бекенду цих полів просто нема. Раніше цей merge повністю ЗАМІНЯВ старий кандидат
          // новим — якщо той самий товар (той самий normalizeName-id) прийшов ще раз через
          // повторний імпорт за посиланням, уже вписані значення мовчки обнулялись, і власник
          // міг цього не помітити перед "Додати обрані в Товари". price лишаємо свіжим —
          // це реальні дані з платформи, можуть бути точнішими за попередній збіг.
          const old = byId.get(c.id);
          byId.set(c.id, old ? { ...c, cost: old.cost, dropPrice: old.dropPrice, stock: old.stock } : c);
        }
        return { ...base, candidates: [...byId.values()] };
      });
      setPlatformImportLinkUrl("");
    } catch (e) {
      setPlatformImportLinkError(e.message);
    } finally {
      setPlatformImportLinkLoading(false);
    }
  };

  // Ціну для Prom/OLX бекенд уже підставив з реальних даних платформи, для Instagram/Telegram —
  // розпарсив з тексту поста (parsePriceFromText, бекенд). Собівартість і дроп-ціну не віддає
  // ЖОДНА платформа — власник дописує їх сам прямо в цьому ж рядку перед "Додати в Товари",
  // разом з можливістю поправити підтягнуту ціну, якщо парсинг помилився.
  const setPlatformCandidateField = (id, field, value) => {
    setPlatformImportResult((prev) =>
      prev ? { ...prev, candidates: prev.candidates.map((c) => (c.id === id ? { ...c, [field]: value } : c)) } : prev
    );
  };
  const closePlatformImportModal = () => {
    setShowPlatformImport(false);
    setPlatformImportResult(null);
    setPlatformImportApplyResult(null);
    setPlatformImportLinkError(null);
    setPlatformImportLinkUrl("");
  };

  // Без ручного вибору чекбоксами (власник попросив прибрати цей крок) — додаються ВСІ
  // підтягнуті кандидати одним кліком, окрім тих, що модалка вже позначила "вже в Товарах"
  // (alreadyInCatalog, звірка по normalizeName). Бекенд (routes/products.js apply-хендлер)
  // усе одно звіряє ще раз по тій самій normalizeName перед створенням — друга лінія захисту
  // від дубля, якщо каталог змінився між "Синхронізувати" і цим кліком.
  const applyPlatformImportToProducts = async () => {
    const items = (platformImportResult?.candidates || [])
      .filter((c) => !c.alreadyInCatalog)
      .map((c) => ({ name: c.name, price: c.price, cost: c.cost, dropPrice: c.dropPrice, stock: c.stock, sources: c.sources }));
    if (items.length === 0) return;
    setPlatformImportApplying(true);
    try {
      const data = await api("/api/products/import-from-platforms/apply", {
        method: "POST",
        body: JSON.stringify({ items }),
      });
      setPlatformImportApplyResult(data);
      // Додані товари зникають зі списку кандидатів (щоб не додати вдруге випадковим
      // повторним кліком) — лишається те, що пропущено (вже було в каталозі) чи не позначено.
      const addedNames = new Set(items.map((i) => i.name.toLowerCase()));
      setPlatformImportResult((prev) =>
        prev ? { ...prev, candidates: prev.candidates.filter((c) => !addedNames.has(c.name.toLowerCase())) } : prev
      );
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setPlatformImportApplying(false);
    }
  };

  // "Виставити на Ринок" з конкретного кандидата — навмисно НЕ публікує напряму: дроп-ціна
  // (dropPrice) для інших власників CRM — це чужа гроша, яку жодна платформа не віддає й
  // вгадувати не можна, власник має підтвердити її сам у звичайній формі лістингу (та сама,
  // що й "Виставити товар" вручну), лише попередньо заповненій назвою/описом.
  const publishPlatformCandidateToMarket = (candidate) => {
    setNewListing({
      ...emptyNewListing(),
      name: candidate.name,
      description: candidate.description || "",
    });
    setEditingListingId(null);
    setShowNewListing(true);
    setTab("marketplace");
  };

  // "Зв'язати" — для кандидата, чия назва вже збіглась з товаром у Товарах (alreadyInCatalog),
  // і який прийшов із платформи, що ВМІЄ пушити склад по власному ID товару (зараз лише Kasta,
  // routes/products.js STOCK_SYNC_SUPPORTED_TYPES). На відміну від "Додати в Товари" (та лише
  // СТВОРЮЄ нові товари) — тут навпаки: товар уже є, просто зберігаємо на ньому
  // Product.externalIds[platform] = зовнішній ID з цього кандидата, щоб "Синхронізувати
  // склад" знала, у який саме лістинг на платформі писати. Без цього кроку Kasta REST API не
  // має способу оновити залишок товару, чий unique_sku_id вона не знає (докладніше — коментар
  // біля pushStockToKasta, services/kasta.js).
  const [linkingCandidateId, setLinkingCandidateId] = useState(null);
  const linkPlatformCandidateToProduct = async (candidate, platform) => {
    if (!candidate.existingProductId) return;
    const source = candidate.sources.find((s) => s.platform === platform);
    if (!source?.externalId) return;
    setLinkingCandidateId(candidate.id);
    try {
      await api(`/api/products/${candidate.existingProductId}/link-external`, {
        method: "POST",
        body: JSON.stringify({ platform, externalId: source.externalId }),
      });
      await loadAll();
      setPlatformImportResult((prev) =>
        prev
          ? { ...prev, candidates: prev.candidates.map((c) => (c.id === candidate.id ? { ...c, linkedPlatforms: [...(c.linkedPlatforms || []), platform] } : c)) }
          : prev
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setLinkingCandidateId(null);
    }
  };

  const addWholesaleTierRow = () => {
    setWholesaleTiersModal((prev) => (prev ? { ...prev, tiers: [...prev.tiers, { minQty: "", price: "" }] } : prev));
  };
  const removeWholesaleTierRow = (idx) => {
    setWholesaleTiersModal((prev) => (prev ? { ...prev, tiers: prev.tiers.filter((_, i) => i !== idx) } : prev));
  };
  const updateWholesaleTierRow = (idx, field, value) => {
    setWholesaleTiersModal((prev) =>
      prev ? { ...prev, tiers: prev.tiers.map((tr, i) => (i === idx ? { ...tr, [field]: value } : tr)) } : prev
    );
  };
  const saveWholesaleTiers = async () => {
    if (!wholesaleTiersModal) return;
    const { id, tiers } = wholesaleTiersModal;
    const payload = tiers.filter((tr) => tr.minQty !== "" && tr.price !== "");
    setWholesaleTiersModal((prev) => (prev ? { ...prev, saving: true } : prev));
    try {
      const updated = await api(`/api/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ wholesaleTiers: payload }),
      });
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, wholesaleTiers: updated.wholesaleTiers } : p)));
      setWholesaleTiersModal(null);
    } catch (e) {
      setError(e.message);
      setWholesaleTiersModal((prev) => (prev ? { ...prev, saving: false } : prev));
    }
  };

  const closeProductPhotoModal = () => {
    setProductPhotoModal((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  };

  const deleteProductPhoto = (id) => {
    askConfirm(t("Прибрати фото товару?"), async () => {
      try {
        const res = await fetch(`${API_BASE}/api/products/${id}/photo`, { method: "DELETE", headers: authHeaders() });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || t("Помилка запиту {{path}}: {{status}}", { path: `/api/products/${id}/photo`, status: res.status }));
        }
        setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, hasPhoto: false } : p)));
        closeProductPhotoModal();
      } catch (e) {
        setError(e.message);
      }
    });
  };

  // --- Матеріали → той самий аналіз перезамовлення, лише за витратою матеріалу ---
  const loadSupplyReorderAnalysis = async () => {
    try {
      setSupplyReorderAnalysis(await api("/api/supply-items/reorder-analysis"));
    } catch {
      setSupplyReorderAnalysis(null);
    }
  };

  useEffect(() => {
    if (tab === "products" && productFilter === "supplies" && business?.serviceStuffEnabled) loadSupplyItems();
    if (tab === "products" && productFilter === "supplies" && business?.reorderAnalysisEnabled) loadSupplyReorderAnalysis();
  }, [tab, productFilter]);

  const productsCatalog = useProductsCatalog({
    askConfirm, dirtyFieldsRef, latest, loadAll, productPhotoInputRef, productPhotoTargetId, products,
    reorderAnalysis, runLocked, serialWrite, setError, setProducts, setWholesaleTiersModal, showNotice, t,
  });
  const supplies = useSupplies({
    askConfirm, business, dirtyFieldsRef, loadSupplyItems, onBusinessUpdate, products, runLocked, serialWrite,
    setError, setSupplyItems, supplyItems, supplyReorderAnalysis, t,
  });

  return {
    ...productsCatalog,
    ...supplies,
    addWholesaleTierRow, applyPlatformImportToProducts, closePlatformImportModal, closeProductPhotoModal,
    deleteProductPhoto, linkingCandidateId, linkPlatformCandidateToProduct, platformImportApplying,
    platformImportLinkLoading, platformImportLinkUrl, platformImportLoading, platformImportSelection,
    productFilter, publishPlatformCandidateToMarket, removeWholesaleTierRow, runPlatformImport,
    runPlatformImportFromLink, saveWholesaleTiers, setPlatformCandidateField, setPlatformImportLinkUrl,
    setProductFilter, supplyReorderAnalysis, togglePlatformImportSelection, updateWholesaleTierRow,
  };
}
