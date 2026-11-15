import { useState } from "react";
import { api } from "../lib/api.js";

// Стан і дії домену, якими користується лише ChatsTab, NovaPoshtaTab. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useShippingDomain({
  loadAll, products, runLocked, t, updateChatTag,
}) {
  const [ttnLinkChatId, setTtnLinkChatId] = useState(null);
  const [ttnLinkValue, setTtnLinkValue] = useState("");
  const [ttnLinkSaving, setTtnLinkSaving] = useState(false);
  const [ttnLinkError, setTtnLinkError] = useState(null);
  const [ttnLinkNeedsProduct, setTtnLinkNeedsProduct] = useState(false);

 // true, коли товар не вдалось визначити з опису накладної автоматично
  const [ttnLinkProductId, setTtnLinkProductId] = useState("");

  // "Прив'язати ТТН" — замовлення вже оформлене в кабінеті Нової Пошти, просто прив'яжи
  // його до чату: власник вписує ЛИШЕ номер, усе інше (товар/сума/місто) береться з реальної
  // накладної. Товар просимо обрати вручну лише тоді, коли автоматичне зіставлення з описом
  // накладної (напр. "AirPods Pro 3") нічого не знайшло в каталозі — щоб не створити
  // замовлення з випадковим товаром.
  const submitTtnLink = (chatId) =>
    runLocked("ttnLink", async () => {
      const digits = ttnLinkValue.replace(/\D/g, "");
      if (digits.length < 12) {
        setTtnLinkError(t("Це не схоже на номер ТТН."));
        return;
      }
      setTtnLinkSaving(true);
      setTtnLinkError(null);
      try {
        const info = await api(`/api/novaposhta/ttn-info?ttn=${digits}`);
        if (!info) {
          setTtnLinkError(t("Накладну з таким номером не знайдено в Новій Пошті."));
          return;
        }
        let productId = ttnLinkProductId;
        if (!productId) {
          const needle = (info.description || "").trim().toLowerCase();
          const matched =
            needle &&
            (products.find((p) => p.name.toLowerCase() === needle) ||
              products.find((p) => needle.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(needle)));
          productId = matched?.id;
        }
        if (!productId) {
          setTtnLinkNeedsProduct(true); // не вдалось визначити самі — попроси власника обрати
          return;
        }
        // "standalone" — посилка додається напряму з вкладки "Нова Пошта" (кнопка в шапці), а не
        // з рядка конкретного чату: реального chatId тут нема, і тегувати нічого. Так само
        // працює й "Створити ТТН" з тієї ж шапки (quickTtnChatId: null) — той самий підхід, лише
        // для прив'язки вже готової накладної, а не створення нової з нуля.
        const realChatId = chatId && chatId !== "standalone" ? chatId : undefined;
        await api("/api/orders", {
          method: "POST",
          body: JSON.stringify({ productId, chatId: realChatId, amount: info.amount || 0, city: info.cityRecipient || "", ttn: digits }),
        });
        // ttn-info не віддає реальний статус накладної, лише суму/місто/опис — тож ставимо
        // базове "Оформлено" (щойно прив'язали), а синхронізація сама підніме тег до
        // "Відправлено"/"Оплачено"/"Відмова", щойно побачить фактичний статус на Новій Пошті.
        if (realChatId) await updateChatTag(realChatId, "Оформлено");
        setTtnLinkChatId(null);
        setTtnLinkValue("");
        setTtnLinkNeedsProduct(false);
        setTtnLinkProductId("");
        await loadAll();
      } catch (e) {
        setTtnLinkError(e.message);
      } finally {
        setTtnLinkSaving(false);
      }
    });

  return {
    setTtnLinkChatId, setTtnLinkError, setTtnLinkNeedsProduct, setTtnLinkProductId, setTtnLinkValue, submitTtnLink,
    ttnLinkChatId, ttnLinkError, ttnLinkNeedsProduct, ttnLinkProductId, ttnLinkSaving, ttnLinkValue,
  };
}
