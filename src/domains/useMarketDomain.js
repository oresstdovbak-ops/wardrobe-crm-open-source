import { useRef, useState } from "react";
import { api, API_BASE, authHeaders } from "../lib/api.js";

// Стан і дії домену, якими користується лише MarketTab. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useMarketDomain({
  editingListingId, emptyNewListing, followingIds, loadAll, loadMarketplace, marketListings, myListings,
  newListing, runLocked, setEditingListingId, setError, setFollowingIds, setNewListing, setShowNewListing,
  showNotice, t,
}) {
  const [showListingImport, setShowListingImport] = useState(false);
  const [marketCategory, setMarketCategory] = useState("all");
  const [marketSearch, setMarketSearch] = useState("");
  const [listingImporting, setListingImporting] = useState(false);
  const [listingImportResult, setListingImportResult] = useState(null);
  const [listingSheetUrl, setListingSheetUrl] = useState("");
  const listingFileInputRef = useRef(null);
  const [viewListing, setViewListing] = useState(null);
  const [showDeals, setShowDeals] = useState(false);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const toggleFollowSupplier = async (businessId) => {
    const isFollowing = followingIds.has(businessId);
    setFollowingIds((prev) => {
      const next = new Set(prev);
      isFollowing ? next.delete(businessId) : next.add(businessId);
      return next;
    });
    try {
      await api(`/api/marketplace/follow/${businessId}`, { method: isFollowing ? "DELETE" : "POST" });
    } catch (e) {
      setError(e.message);
    }
  };

  const DEAL_STATUS_LABEL = {
    taken: { label: t("Взято"), fg: "var(--text-muted)" },
    shipped: { label: t("Відправлено"), fg: "var(--blue, #3b7dd8)" },
    paid: { label: t("Оплачено"), fg: "var(--green, #3fa34d)" },
    cancelled: { label: t("Скасовано"), fg: "var(--text-faint)" },
  };

  const advanceDeal = (dealId, patch) =>
    runLocked(`deal:${dealId}`, async () => {
      try {
        await api(`/api/marketplace/deals/${dealId}`, { method: "PATCH", body: JSON.stringify(patch) });
        await loadMarketplace();
      } catch (e) {
        setError(e.message);
      }
    });

  const submitReview = (dealId) =>
    runLocked(`review:${dealId}`, async () => {
      const draft = reviewDrafts[dealId];
      if (!draft?.rating) return;
      try {
        await api(`/api/marketplace/deals/${dealId}/review`, {
          method: "POST",
          body: JSON.stringify({ rating: Number(draft.rating), comment: draft.comment || undefined }),
        });
        setReviewDrafts((d) => ({ ...d, [dealId]: undefined }));
        await loadMarketplace();
      } catch (e) {
        setError(e.message);
      }
    });

  const MAX_LISTING_PHOTOS = 9;

  const addTierRow = () => {
    setNewListing((prev) => ({ ...prev, priceTiers: [...prev.priceTiers, { minQty: "", price: "" }] }));
  };
  const removeTierRow = (idx) => {
    setNewListing((prev) => ({ ...prev, priceTiers: prev.priceTiers.filter((_, i) => i !== idx) }));
  };
  const updateTierRow = (idx, field, value) => {
    setNewListing((prev) => ({
      ...prev,
      priceTiers: prev.priceTiers.map((t, i) => (i === idx ? { ...t, [field]: value } : t)),
    }));
  };

  // Стискає фото до розумного розміру перед перетворенням у base64 (щоб не роздувати JSON).
  // Можна додавати кілька файлів одразу, до MAX_LISTING_PHOTOS сумарно.
  const handleListingPhotos = (files) => {
    const list = Array.from(files || []);
    if (list.length === 0) return;
    // Важливо: FileReader/Image side-effects тут НЕ можна ховати всередині
    // setState-updater — у dev StrictMode React викликає updater двічі "для
    // перевірки чистоти", і асинхронна робота всередині запускалась би двічі,
    // додаючи кожне фото по два рази.
    const room = MAX_LISTING_PHOTOS - newListing.photos.length;
    if (room <= 0) return;
    list.slice(0, room).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 800;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          setNewListing((p) => ({ ...p, photos: [...p.photos, dataUrl].slice(0, MAX_LISTING_PHOTOS) }));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const removeListingPhoto = (idx) => {
    setNewListing((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== idx) }));
  };

  const startEditListing = (l) => {
    setEditingListingId(l.id);
    setNewListing({
      name: l.name,
      category: l.category,
      description: l.description || "",
      photos: l.photos || [],
      dropPrice: String(l.dropPrice),
      suggestedPrice: l.suggestedPrice ? String(l.suggestedPrice) : "",
      qtyAvailable: String(l.qtyAvailable),
      stockProductId: l.stockProductId || "",
      priceTiers:
        l.priceTiers?.length > 0
          ? l.priceTiers.map((tier) => ({ minQty: String(tier.minQty), price: String(tier.price) }))
          : [{ minQty: "", price: "" }],
    });
    setShowNewListing(true);
  };

  const cancelListingForm = () => {
    setShowNewListing(false);
    setEditingListingId(null);
    setNewListing(emptyNewListing());
  };

  const saveListing = () =>
    runLocked("saveListing", async () => {
      const tiers = newListing.priceTiers.filter((tier) => tier.minQty !== "" && tier.price !== "");
      if (!newListing.name || newListing.dropPrice === "") return;
      try {
        if (editingListingId) {
          await api(`/api/marketplace/${editingListingId}`, {
            method: "PATCH",
            body: JSON.stringify({ ...newListing, priceTiers: tiers }),
          });
        } else {
          await api("/api/marketplace", { method: "POST", body: JSON.stringify({ ...newListing, priceTiers: tiers }) });
        }
        setNewListing(emptyNewListing());
        setEditingListingId(null);
        setShowNewListing(false);
        await loadMarketplace();
      } catch (e) {
        setError(e.message);
      }
    });

  const deleteListing = (id) =>
    runLocked(`listing:${id}`, async () => {
      try {
        await api(`/api/marketplace/${id}`, { method: "DELETE" });
        setViewListing(null);
        await loadMarketplace();
      } catch (e) {
        setError(e.message);
      }
    });

  const importListingsFile = async (file) => {
    if (!file) return;
    setListingImporting(true);
    setListingImportResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/marketplace/import`, { method: "POST", headers: authHeaders(), body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Помилка імпорту"));
      setListingImportResult(data);
      await loadMarketplace();
    } catch (e) {
      setError(e.message);
    } finally {
      setListingImporting(false);
    }
  };

  const importListingsFromSheet = async () => {
    if (!listingSheetUrl) return;
    setListingImporting(true);
    setListingImportResult(null);
    try {
      const data = await api("/api/marketplace/import-sheet-url", {
        method: "POST",
        body: JSON.stringify({ url: listingSheetUrl }),
      });
      setListingImportResult(data);
      setListingSheetUrl("");
      await loadMarketplace();
    } catch (e) {
      setError(e.message);
    } finally {
      setListingImporting(false);
    }
  };

  const takeListing = (id) =>
    runLocked(`take:${id}`, async () => {
      try {
        await api(`/api/marketplace/${id}/take`, { method: "POST" });
        await loadAll();
        showNotice(t("Товар додано до твого каталогу (вкладка «Товари»). Ціну можна скоригувати там."));
      } catch (e) {
        setError(e.message);
      }
    });

  const matchesMarketFilter = (l) => {
    const categoryOk = marketCategory === "all" || l.category === marketCategory;
    const searchOk = !marketSearch.trim() || l.name.toLowerCase().includes(marketSearch.trim().toLowerCase());
    return categoryOk && searchOk;
  };
  const filteredMarketListings = marketListings.filter(matchesMarketFilter);
  const filteredMyListings = myListings.filter(matchesMarketFilter);

  return {
    addTierRow, advanceDeal, cancelListingForm, DEAL_STATUS_LABEL, deleteListing, filteredMarketListings,
    filteredMyListings, handleListingPhotos, importListingsFile, importListingsFromSheet, listingFileInputRef,
    listingImporting, listingImportResult, listingSheetUrl, marketCategory, marketSearch, MAX_LISTING_PHOTOS,
    removeListingPhoto, removeTierRow, reviewDrafts, saveListing, setListingImportResult, setListingSheetUrl,
    setMarketCategory, setMarketSearch, setReviewDrafts, setShowDeals, setShowListingImport, setViewListing,
    showDeals, showListingImport, startEditListing, submitReview, takeListing, toggleFollowSupplier, updateTierRow,
    viewListing,
  };
}
