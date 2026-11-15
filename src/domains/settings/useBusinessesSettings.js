import { useEffect, useState } from "react";
import { api } from "../../lib/api.js";

// «Мої бізнеси»: перемикання між бізнесами одного власника і додавання нового.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/BusinessesSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useBusinessesSettings({
  business, member, onSwitchBusiness, setProfileError,
}) {
  // Кілька повністю автономних бізнесів одного власника (routes/auth.js ownerGroupId) —
  // перемикач у Налаштуваннях замість виходу й повторного логіну.
  const [linkedBusinesses, setLinkedBusinesses] = useState([]);
  const [linkBusinessFormOpen, setLinkBusinessFormOpen] = useState(false);
  const [linkBusinessName, setLinkBusinessName] = useState("");
  const [linkBusinessContact, setLinkBusinessContact] = useState("");
  const [linkBusinessPassword, setLinkBusinessPassword] = useState("");
  const [linkBusinessBusy, setLinkBusinessBusy] = useState(false);
  const [linkBusinessError, setLinkBusinessError] = useState(null);
  const [switchingBusinessId, setSwitchingBusinessId] = useState(null);

  const loadLinkedBusinesses = async () => {
    try {
      setLinkedBusinesses(await api("/api/auth/linked-businesses"));
    } catch {
      // не критично — перемикач просто лишиться порожнім, власник побачить кнопку "Додати"
    }
  };

  // Перезавантажує список при кожній зміні business.id — і на старті, і одразу після
  // перемикання на інший бізнес (той самий список для НОВОГО активного бізнесу, не старий
  // кеш попереднього).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!member) loadLinkedBusinesses();
  }, [business?.id]);

  const submitLinkBusiness = async () => {
    const trimmedName = linkBusinessName.trim();
    if (!trimmedName || !linkBusinessContact.trim() || !linkBusinessPassword) return;
    setLinkBusinessBusy(true);
    setLinkBusinessError(null);
    try {
      await api("/api/auth/link-business", {
        method: "POST",
        body: JSON.stringify({ name: trimmedName, contact: linkBusinessContact.trim(), password: linkBusinessPassword }),
      });
      setLinkBusinessFormOpen(false);
      setLinkBusinessName("");
      setLinkBusinessContact("");
      setLinkBusinessPassword("");
      await loadLinkedBusinesses();
    } catch (e) {
      setLinkBusinessError(e.message);
    } finally {
      setLinkBusinessBusy(false);
    }
  };

  const switchToBusiness = async (id) => {
    setSwitchingBusinessId(id);
    try {
      const data = await api("/api/auth/switch-business", { method: "POST", body: JSON.stringify({ businessId: id }) });
      onSwitchBusiness(data.token, data.business, null);
      // Товари/чати/замовлення/інтеграції та решта локального стану завантажуються ОДИН РАЗ
      // при монтуванні Dashboard (useEffect з порожнім масивом залежностей, loadAll) — сама
      // лише зміна business у сесії (onSwitchBusiness/finishAuth) НЕ перезапускає їх, і без
      // цього рядка після перемикання UI показував би дані СТАРОГО бізнесу під назвою нового.
      // Повне перезавантаження сторінки — найнадійніший спосіб скинути весь цей розкиданий по
      // десятках useEffect стан одразу, а не намагатись вручну перевикликати кожен окремо.
      window.location.reload();
    } catch (e) {
      setProfileError(e.message);
      setSwitchingBusinessId(null);
    }
  };

  return {
    linkBusinessBusy, linkBusinessContact, linkBusinessError, linkBusinessFormOpen, linkBusinessName,
    linkBusinessPassword, linkedBusinesses, setLinkBusinessContact, setLinkBusinessError, setLinkBusinessFormOpen,
    setLinkBusinessName, setLinkBusinessPassword, submitLinkBusiness, switchingBusinessId, switchToBusiness,
  };
}
