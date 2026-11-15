import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api.js";
import { parseNonNegativeNumber } from "../../lib/asyncGuards.js";
import { DEFAULT_SUPPLY_CATEGORIES } from "../../lib/domain.js";

// Сторінка «Матеріали»: коробки, подарунки, стікери — категорії, прив'язка до товарів, залишки.
// Стан і дії цієї частини вкладки «Товари» (розмітка — tabs/products/SuppliesSection.jsx).
// Викликається з useProductsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useSupplies({
  askConfirm, business, dirtyFieldsRef, loadSupplyItems, onBusinessUpdate, products, runLocked, serialWrite,
  setError, setSupplyItems, supplyItems, supplyReorderAnalysis, t,
}) {
  const [newSupplyName, setNewSupplyName] = useState("");
  const [newSupplyCategory, setNewSupplyCategory] = useState("Інше");
  const [newSupplyVariant, setNewSupplyVariant] = useState("");
  const [newSupplyStock, setNewSupplyStock] = useState("");
  const [newSupplyCost, setNewSupplyCost] = useState("");
  const [newSupplyQtyPerShipment, setNewSupplyQtyPerShipment] = useState("");
  const [newSupplyProductId, setNewSupplyProductId] = useState("");
  const [newSupplyCategoryName, setNewSupplyCategoryName] = useState("");

  // Пошук/фільтр по списку матеріалів — коли їх багато (кожен колір/варіант окремим рядком),
  // гортати весь список довго, тож фільтруємо за назвою/варіантом/товаром + окремо за категорією.
  const [supplyItemsSearch, setSupplyItemsSearch] = useState("");
  const [supplyItemsCategoryFilter, setSupplyItemsCategoryFilter] = useState("");
  const [supplyItemsOutOfStockOnly, setSupplyItemsOutOfStockOnly] = useState(false);
  const supplyCategories = business?.supplyCategories?.length ? business.supplyCategories : DEFAULT_SUPPLY_CATEGORIES;
  useEffect(() => {
    if (!supplyCategories.includes(newSupplyCategory)) setNewSupplyCategory(supplyCategories[0] || "Інше");
  }, [supplyCategories]);
  const [supplyReorderOpen, setSupplyReorderOpen] = useState(false);

  // Той самий доступ, але за id матеріалу — для рядків у "Матеріали".
  const reorderBySupplyItemId = useMemo(() => {
    const map = {};
    (supplyReorderAnalysis?.items || []).forEach((it) => { map[it.supplyItemId] = it; });
    return map;
  }, [supplyReorderAnalysis]);
  const addSupplyItem = () =>
    runLocked("addSupplyItem", async () => {
      if (!newSupplyName.trim()) return;
      try {
        const created = await api("/api/supply-items", {
          method: "POST",
          body: JSON.stringify({
            name: newSupplyName.trim(),
            category: newSupplyCategory,
            variant: newSupplyVariant.trim() || undefined,
            cost: newSupplyCost === "" ? 0 : Number(newSupplyCost),
            stock: newSupplyStock === "" ? 0 : Number(newSupplyStock),
            qtyPerShipment: newSupplyQtyPerShipment === "" ? 0 : Number(newSupplyQtyPerShipment),
            productId: newSupplyProductId || undefined,
          }),
        });
        setSupplyItems((prev) => [...prev, created]);
        setNewSupplyName("");
        setNewSupplyVariant("");
        setNewSupplyStock("");
        setNewSupplyQtyPerShipment("");
        setNewSupplyProductId("");
      } catch (e) {
        setError(e.message);
      }
    });

  // Ті самі правила, що й для полів товару (saveProductField): записи одного матеріалу —
  // по черзі, а якщо сервер відмовив — перечитуємо список, а не лишаємо на екрані незбережене.
  const saveSupplyPatch = async (id, patch, localPatch = patch) => {
    setSupplyItems((prev) => prev.map((s) => (s.id === id ? { ...s, ...localPatch } : s)));
    try {
      await serialWrite(`supply:${id}`, () => api(`/api/supply-items/${id}`, { method: "PATCH", body: JSON.stringify(patch) }));
    } catch (e) {
      setError(e.message);
      await loadSupplyItems();
    }
  };
  const editSupplyStock = (id, value) => {
    dirtyFieldsRef.current.add(`supply:${id}:stock`);
    setSupplyItems((prev) => prev.map((s) => (s.id === id ? { ...s, stock: value } : s)));
  };

  // Залишок матеріалу зберігається на blur/Enter, а не на кожну набрану цифру (раніше "125"
  // слало три запити — 1, 12, 125 — і стерте поле одразу записувало 0).
  const commitSupplyStock = async (id, value) => {
    if (!dirtyFieldsRef.current.delete(`supply:${id}:stock`)) return;
    const stock = parseNonNegativeNumber(value, { integer: true });
    if (stock === null) {
      setError(t("Тут має бути число, 0 або більше — зміну не збережено"));
      await loadSupplyItems();
      return;
    }
    await saveSupplyPatch(id, { stock });
  };
  const commitSupplyQtyPerShipment = (id, value) => saveSupplyPatch(id, { qtyPerShipment: Number(value) || 0 });
  const commitSupplyProduct = (id, productId) => {
    const product = products.find((p) => p.id === productId);
    return saveSupplyPatch(
      id,
      { productId: productId || null },
      { productId: productId || null, product: productId ? { id: productId, name: product?.name } : null }
    );
  };
  const supplyBindableCategories = business?.supplyBindableCategories || [];
  const toggleCategoryBinding = async (category, next) => {
    const nextList = next
      ? [...supplyBindableCategories, category]
      : supplyBindableCategories.filter((c) => c !== category);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ supplyBindableCategories: nextList }) });
      onBusinessUpdate({ supplyBindableCategories: nextList });
    } catch (e) {
      setError(e.message);
    }
  };
  const saveSupplyCategories = async (next) => {
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ supplyCategories: next }) });
      onBusinessUpdate({ supplyCategories: next });
    } catch (e) {
      setError(e.message);
    }
  };
  const addSupplyCategory = () => {
    const name = newSupplyCategoryName.trim();
    if (!name || supplyCategories.includes(name)) return;
    saveSupplyCategories([...supplyCategories, name]);
    setNewSupplyCategoryName("");
  };
  const removeSupplyCategory = (name) => {
    if (supplyCategories.length <= 1) return;
    saveSupplyCategories(supplyCategories.filter((c) => c !== name));
    if (newSupplyCategory === name) setNewSupplyCategory(supplyCategories.find((c) => c !== name) || "Інше");
    // Категорію прибрали — бекенд сам почистить supplyBindableCategories від неї (settings.js),
    // тут лише дзеркалимо локально, щоб UI не чекав наступного повного перезавантаження.
    if (supplyBindableCategories.includes(name)) {
      onBusinessUpdate({ supplyBindableCategories: supplyBindableCategories.filter((c) => c !== name) });
    }
  };
  const deleteSupplyItem = (id) => {
    const item = supplyItems.find((s) => s.id === id);
    askConfirm(t("Прибрати «{{name}}»?", { name: item?.name }), async () => {
      try {
        await api(`/api/supply-items/${id}`, { method: "DELETE" });
        setSupplyItems((prev) => prev.filter((s) => s.id !== id));
      } catch (e) {
        setError(e.message);
      }
    });
  };

  return {
    addSupplyCategory, addSupplyItem, commitSupplyProduct, commitSupplyQtyPerShipment, commitSupplyStock,
    deleteSupplyItem, editSupplyStock, newSupplyCategory, newSupplyCategoryName, newSupplyCost, newSupplyName,
    newSupplyProductId, newSupplyQtyPerShipment, newSupplyStock, newSupplyVariant, removeSupplyCategory,
    reorderBySupplyItemId, setNewSupplyCategory, setNewSupplyCategoryName, setNewSupplyCost, setNewSupplyName,
    setNewSupplyProductId, setNewSupplyQtyPerShipment, setNewSupplyStock, setNewSupplyVariant,
    setSupplyItemsCategoryFilter, setSupplyItemsOutOfStockOnly, setSupplyItemsSearch, setSupplyReorderOpen,
    supplyBindableCategories, supplyCategories, supplyItemsCategoryFilter, supplyItemsOutOfStockOnly,
    supplyItemsSearch, supplyReorderOpen, toggleCategoryBinding,
  };
}
