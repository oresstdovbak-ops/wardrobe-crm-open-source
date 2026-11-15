import { useEffect, useRef, useState } from "react";
import { LOCALE_BY_LANG } from "../i18n.jsx";
import { api, API_BASE, authHeaders } from "../lib/api.js";
import { normalizePhone } from "../lib/domain.js";

// Стан і дії домену, якими користується лише NovaPoshtaTab. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useNovaPoshtaDomain({
  askConfirm, EMPTY_RECIPIENT_ADDRESS, isMember, lang, latest, loadAll, loadSupplyItems, orders, products,
  quickTtnChatId, quickTtnForm, runLocked, serialWrite, setError, setNpCityResults, setNpShipmentsLoading,
  setNpStreetResults, setNpWarehouseResults, setOrders, setQuickTtnChatId, setQuickTtnError, setQuickTtnForm,
  setShowQuickTtnForm, supplyItems, t, tab, updateChatTag,
}) {
  const [ttnFormOrderId, setTtnFormOrderId] = useState(null);
  const [ttnForm, setTtnForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    cityQuery: "",
    cityRef: "",
    cityName: "",
    weight: "",
    codAmount: "",
    hasPrepay: false,
    description: "",
    supplyPick: {},
    ...EMPTY_RECIPIENT_ADDRESS,
  });
  const [ttnCreating, setTtnCreating] = useState(false);
  const [ttnError, setTtnError] = useState(null);
  const [quickTtnCreating, setQuickTtnCreating] = useState(false);

  // orderId, для якого зараз триває "Створити чек"/"Оплата" (дизейблить лише ЦЮ кнопку в
  // рядку замовлення, не всю таблицю) + orderId, для якого щойно скопійовано лінк оплати
  // (короткий "Скопійовано!" замість назви кнопки).
  const [receiptBusyOrderId, setReceiptBusyOrderId] = useState(null);
  const npStreetDebounceRef = useRef(null);

  const searchNpStreets = (cityRef, q) => {
    clearTimeout(npStreetDebounceRef.current);
    if (!cityRef || !q || q.trim().length < 2) return setNpStreetResults([]);
    npStreetDebounceRef.current = setTimeout(async () => {
      try {
        setNpStreetResults(await api(`/api/novaposhta/streets?cityRef=${cityRef}&q=${encodeURIComponent(q)}`));
      } catch {
        setNpStreetResults([]);
      }
    }, 400);
  };

  // Відділення/поштомат потребують warehouseRef; адресна доставка — вулиця+будинок (квартира
  // необов'язкова, не всі адреси мають квартиру).
  const recipientAddressValid = (f) =>
    f.deliveryType === "address" ? !!(f.streetRef && f.buildingNumber) : !!f.warehouseRef;
  const recipientAddressPayload = (f) =>
    f.deliveryType === "address"
      ? { streetRef: f.streetRef, buildingNumber: f.buildingNumber, flat: f.flat }
      : { warehouseRef: f.warehouseRef };

  // Найновіше замовлення в ЦЬОМУ Ж чаті з ТАКИМ САМИМ телефоном отримувача, у якого вже є
  // реальна ЕН — сигнал "на ці дані вже могла бути відправлена накладна, а не новий клієнт
  // дропера". Той самий патерн, що й linkedTtnOrder у списку чатів (orders.filter+sort за
  // createdAt), плюс фільтр по телефону й виняток для самого замовлення, яке зараз оформлюють
  // (excludeOrderId — "Створити ТТН" з рядка ІСНУЮЧОГО замовлення не має плутати його із самим
  // собою). Не хардблок: власник бачить деталі знайденого збігу і сам вирішує (askConfirm
  // нижче в submitQuickTtn/submitCreateTtn) — легко уявити законний повторний дроп-запит на
  // той самий телефон тижнем пізніше, тож автоматично забороняти тут не можна.
  const findDuplicateTtnInChat = (chatId, phone, excludeOrderId) => {
    const target = normalizePhone(phone);
    if (!chatId || !target) return null;
    return (
      orders
        .filter((o) => o.chatId === chatId && o.id !== excludeOrderId && o.ttn && normalizePhone(o.recipientPhone) === target)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null
    );
  };
  const duplicateTtnWarning = (dup) => {
    const product = products.find((p) => p.id === dup.productId);
    const when = new Date(dup.createdAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA");
    return t("У цьому чаті вже є ТТН на цей телефон: {{product}}, {{amount}} грн, №{{ttn}} ({{when}}). Створити ще одну?", {
      product: product?.name || t("товар"),
      amount: dup.amount,
      ttn: dup.ttn,
      when,
    });
  };

  const openTtnForm = (order) => {
    setTtnFormOrderId(order.id);
    setTtnError(null);
    setNpCityResults([]);
    setNpWarehouseResults([]);
    setNpStreetResults([]);
    if (supplyItems.length === 0) loadSupplyItems();
    setTtnForm({
      firstName: "",
      lastName: "",
      // order.chat?.phone НЕ підходить як фолбек для партнерських (дроп) чатів — той самий
      // чат використовується для багатьох різних замовлень різним кінцевим клієнтам, і поле
      // зберігає телефон отримувача якогось МИНУЛОГО замовлення, а не цього. Той самий корінь
      // бага, що й у openQuickTtnForChat (див. коментар там) — тут його пропустили раніше,
      // бо це інший вхід у форму ТТН (з рядка замовлення, а не з кнопки в чаті).
      phone: order.chat?.category !== "partner" ? order.chat?.phone || "" : "",
      cityQuery: order.city || "",
      cityRef: "",
      cityName: "",
      weight: "",
      codAmount: String(order.amount || ""),
      hasPrepay: false,
      description: "",
      supplyPick: {},
      ...EMPTY_RECIPIENT_ADDRESS,
    });
  };

  const submitCreateTtn = async (orderId) => {
    if (!ttnForm.phone || !ttnForm.cityRef || !recipientAddressValid(ttnForm)) {
      setTtnError(t("Потрібні: телефон, місто і відділення/поштомат або вулиця+будинок отримувача"));
      return;
    }
    const orderForTtn = orders.find((o) => o.id === orderId);
    // "" (порожнє поле) НЕ можна прирівнювати до 0 тут: на сабміті порожній codAmount іде як
    // undefined, а бекенд (index.js) підставляє замість undefined ПОВНУ суму замовлення, а не 0
    // — тобто порожнє поле насправді означає "накладений платіж = повна сума", протилежне тому,
    // що ця перевірка мала на увазі. Знайдено живим тестуванням: власник вмикає "Була
    // передоплата" і лишає накладений платіж порожнім (бо "нема чого стягувати") — раніше це
    // проходило валідацію мовчки, і клієнта, який уже заплатив, курʼєр стягував ще раз повну ціну.
    if (
      ttnForm.hasPrepay &&
      orderForTtn &&
      (ttnForm.codAmount === "" || Number(ttnForm.codAmount) >= Number(orderForTtn.amount))
    ) {
      setTtnError(t("При передоплаті вкажи накладений платіж явно (навіть 0 — для повної передоплати) — меншим за оціночну вартість"));
      return;
    }
    // Інше замовлення в ТОМУ Ж чаті вже має ЕН на цей телефон — не блокуємо, лише
    // попереджаємо (власник бачить деталі й сам вирішує в діалозі нижче).
    const dup = findDuplicateTtnInChat(orderForTtn?.chatId, ttnForm.phone, orderId);
    if (dup) {
      askConfirm(duplicateTtnWarning(dup), () => doSubmitCreateTtn(orderId));
      return;
    }
    await doSubmitCreateTtn(orderId);
  };

  const doSubmitCreateTtn = (orderId) =>
    runLocked(`ttn:${orderId}`, async () => {
      setTtnCreating(true);
      setTtnError(null);
      try {
        const result = await api(`/api/orders/${orderId}/create-ttn`, {
          method: "POST",
          body: JSON.stringify({
            firstName: ttnForm.firstName,
            lastName: ttnForm.lastName,
            phone: ttnForm.phone,
            cityRef: ttnForm.cityRef,
            cityName: ttnForm.cityName,
            warehouseDescription: ttnForm.warehouseDescription,
            ...recipientAddressPayload(ttnForm),
            weight: Number(ttnForm.weight) || 0.5,
            // "|| undefined" тут раніше з'їдав явний 0 (повна передоплата, без накладеного
            // платежу) — 0 falsy, тож перетворювалось на undefined і бекенд підставляв повну
            // суму замовлення замість реального нуля. Порожнє поле (не вписав) — undefined,
            // будь-яке вписане число, включно з 0, — беремо як є.
            codAmount: ttnForm.codAmount === "" ? undefined : Number(ttnForm.codAmount),
            hasPrepay: ttnForm.hasPrepay,
            description: ttnForm.description || undefined,
            supplyPick: ttnForm.supplyPick || undefined,
          }),
        });
        setOrders((prev) => prev.map((o) => (o.id === orderId ? result.order : o)));
        setTtnFormOrderId(null);
      } catch (e) {
        setTtnError(e.message);
      } finally {
        setTtnCreating(false);
      }
    });

  const submitQuickTtn = async () => {
    if (!quickTtnForm.productId || !quickTtnForm.amount) {
      setQuickTtnError(t("Потрібні: товар і сума"));
      return;
    }
    if (!quickTtnForm.phone || !quickTtnForm.cityRef || !recipientAddressValid(quickTtnForm)) {
      setQuickTtnError(t("Потрібні: телефон, місто і відділення/поштомат або вулиця+будинок отримувача"));
      return;
    }
    // Той самий фікс, що й у submitCreateTtn: порожнє поле codAmount на сабміті стає undefined,
    // а бекенд підставляє замість undefined ПОВНУ суму замовлення — тож порожнє поле тут
    // насправді означає "стягнути повну ціну ще раз", а не "0". Вимагаємо явного числа.
    if (
      quickTtnForm.hasPrepay &&
      (quickTtnForm.codAmount === "" || Number(quickTtnForm.codAmount) >= Number(quickTtnForm.amount))
    ) {
      setQuickTtnError(t("При передоплаті вкажи накладений платіж явно (навіть 0 — для повної передоплати) — меншим за оціночну вартість"));
      return;
    }
    // Інше замовлення в ЦЬОМУ Ж чаті вже має ЕН на цей телефон — не блокуємо, лише
    // попереджаємо (власник бачить деталі й сам вирішує в діалозі нижче). Саме той сценарій,
    // про який власник просив: не дати випадково відправити на ті самі дані ще раз.
    const dup = findDuplicateTtnInChat(quickTtnChatId, quickTtnForm.phone, null);
    if (dup) {
      askConfirm(duplicateTtnWarning(dup), doSubmitQuickTtn);
      return;
    }
    await doSubmitQuickTtn();
  };

  const doSubmitQuickTtn = () =>
    runLocked("quickTtn", async () => {
      setQuickTtnCreating(true);
      setQuickTtnError(null);
      let createdOrderId = null;
      try {
        const order = await api("/api/orders", {
          method: "POST",
          body: JSON.stringify({
            productId: quickTtnForm.productId,
            qty: Number(quickTtnForm.qty) || 1,
            extraItems: quickTtnForm.extraItems.filter((i) => i.productId).map((i) => ({ productId: i.productId, qty: Number(i.qty) || 1 })),
            amount: Number(quickTtnForm.amount),
            city: quickTtnForm.cityName,
            chatId: quickTtnChatId || undefined,
            phone: quickTtnChatId ? quickTtnForm.phone : undefined,
          }),
        });
        createdOrderId = order.id;
        const result = await api(`/api/orders/${order.id}/create-ttn`, {
          method: "POST",
          body: JSON.stringify({
            firstName: quickTtnForm.firstName,
            lastName: quickTtnForm.lastName,
            phone: quickTtnForm.phone,
            cityRef: quickTtnForm.cityRef,
            cityName: quickTtnForm.cityName,
            warehouseDescription: quickTtnForm.warehouseDescription,
            ...recipientAddressPayload(quickTtnForm),
            weight: Number(quickTtnForm.weight) || 0.5,
            // Той самий фікс, що й у submitCreateTtn: явний 0 (повна передоплата) не можна
            // губити через falsy "|| undefined".
            codAmount: quickTtnForm.codAmount === "" ? undefined : Number(quickTtnForm.codAmount),
            hasPrepay: quickTtnForm.hasPrepay,
            description: quickTtnForm.description || undefined,
            supplyPick: quickTtnForm.supplyPick || undefined,
          }),
        });
        setOrders((prev) => [result.order, ...prev]);
        if (quickTtnChatId) {
          // ТТН щойно створена, ще не здана перевізнику — "Оформлено", а не "Відправлено";
          // на "Відправлено" тег сам перемкнеться, щойно Нова Пошта підтвердить реальну відправку.
          await updateChatTag(quickTtnChatId, "Оформлено");
          // Власник щойно ПІДТВЕРДИВ товар, реально створивши ТТН — записуємо це на навчання
          // (aiInsights.js/getCorrectionExamplesBlock), щоб наступного разу з подібним написанням
          // AI вже не плутав цей товар зі схожим. Не критично для флоу — тиха відмова, без
          // блокування вже успішно створеної ТТН.
          api(`/api/chats/${quickTtnChatId}/confirm-product`, {
            method: "POST",
            body: JSON.stringify({
              correctProductId: quickTtnForm.productId,
              aiGuessProductId: quickTtnForm.aiGuessProductId || undefined,
            }),
          }).catch(() => {});
        }
        setShowQuickTtnForm(false);
        setQuickTtnChatId(null);
        setQuickTtnForm({
          productId: "",
          aiGuessProductId: "",
          qty: "1",
          extraItems: [],
          amount: "",
          firstName: "",
          lastName: "",
          phone: "",
          cityQuery: "",
          cityRef: "",
          cityName: "",
          weight: "",
          codAmount: "",
          hasPrepay: false,
          description: "",
          supplyPick: {},
          ...EMPTY_RECIPIENT_ADDRESS,
        });
        await loadAll();
      } catch (e) {
        setQuickTtnError(e.message);
        // ТТН не створилась — замовлення без ttn саме собою нічого не означає (нічого не
        // відправлено), тож не лишаємо його висіти в списку, а відкочуємо назад.
        if (createdOrderId) {
          try {
            await api(`/api/orders/${createdOrderId}`, { method: "DELETE" });
          } catch {
            // не вдалось прибрати навіть відкат — хай лишається видиме в таблиці,
            // де його вже можна видалити вручну хрестиком
          }
        }
      } finally {
        setQuickTtnCreating(false);
      }
    });
  const DELIVERY_TYPES = [
    { key: "warehouse", label: t("Відділення") },
    { key: "postomat", label: t("Поштомат") },
    { key: "address", label: t("Адресна") },
  ];

  // Нова Пошта повертає й третю категорію відділень — "Store" ("Пункт приймання-видачі",
  // партнерська міні-точка; типова для малих сіл, де нема повноцінного відділення). Раніше
  // тут звірялись СТРОГО з "Branch" — тож "Store"-точки проходили пошук, але зникали з
  // випадаючого списку без жодної помилки чи пояснення (живий випадок: с. Молодія, реальна
  // точка знаходилась пошуком, але не показувалась, бо категорія Store ≠ Branch). У формі є
  // лише два перемикачі — "Відділення"/"Поштомат" (третього для Store нема, і додавати окрему
  // кнопку під рідкісну категорію — зайва складність) — тож "Відділення" тепер означає
  // "будь-яка точка, крім поштомату", а не буквально лише категорію Branch.
  const filterByCategory = (results, deliveryType) =>
    results.filter((w) => (deliveryType === "postomat" ? w.category === "Postomat" : w.category !== "Postomat"));
  const [npShipments, setNpShipments] = useState([]);
  const [npShowArchive, setNpShowArchive] = useState(false);
  const [npArchivedOrders, setNpArchivedOrders] = useState([]);
  const [npArchivedShipments, setNpArchivedShipments] = useState([]);
  const [npArchiveLoading, setNpArchiveLoading] = useState(false);

  const loadOrders = async () => {
    const token = latest.begin("orders");
    try {
      // Без period — бекенд тоді не фільтрує по даті створення взагалі, лише по archived.
      // Було: ?period=month, через що активні (ще не отримані/не повернуті) ТТН зникали з
      // вкладки "Нова Пошта" щоразу 1-го числа нового календарного місяця.
      const data = await api("/api/orders");
      if (latest.isCurrent("orders", token)) setOrders(data);
    } catch (e) {
      setError(e.message);
    }
  };

  const updateDeliveryFee = async (orderId, deliveryFee) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, deliveryFee } : o)));
    try {
      // Поле шле запит на кожну набрану цифру — serialWrite тримає їх у порядку набору, щоб
      // на сервері лишилось останнє введене число, а не те, чий запит дійшов останнім.
      await serialWrite(`order-fee:${orderId}`, () =>
        api(`/api/orders/${orderId}/delivery-fee`, {
          method: "PATCH",
          body: JSON.stringify({ deliveryFee }),
        })
      );
    } catch (e) {
      setError(e.message);
      await loadOrders();
    }
  };

  // «Повернення отримано» — власник вручну підтверджує, що відмовну посилку забрав назад: товар
  // повертається на склад (бекенд: POST /api/orders/:id/confirm-return). Автоматично це теж
  // відбувається, коли Нова Пошта покаже, що ТТН повернення отримана відправником.
  const confirmOrderReturn = (orderId) =>
    runLocked(`return:${orderId}`, async () => {
      try {
        await api(`/api/orders/${orderId}/confirm-return`, { method: "POST" });
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, stockReturnedAt: new Date().toISOString() } : o)));
        await loadAll();
      } catch (e) {
        setError(e.message);
      }
    });

  // Одна кнопка друкує ВСІ реальні ЕН (створені напряму через CRM, будь-коли) одним PDF —
  // замість окремої кнопки друку на кожному рядку таблиці. Раніше обрізалось period=month
  // (тільки поточний місяць) — власник просив саме буквально "всі створені".
  //
  // PDF завантажує бекенд (GET .../print-labels-all.pdf) і віддає сам файл: посилання Нової
  // Пошти містить API-ключ кабінету, і раніше воно відкривалось прямо в браузері — менеджер
  // бачив ключ власника в адресному рядку. Вкладку відкриваємо ОДРАЗУ на клік (порожню), а
  // файл підставляємо, коли він прийде: window.open після довгого await браузер блокує як
  // спливаюче вікно. Якщо вкладку не дали відкрити (PWA, блокувальник) — зберігаємо файлом.
  const printAllLabels = () =>
    runLocked("printLabels", async () => {
      const tab = window.open("", "_blank");
      try {
        const path = "/api/orders/print-labels-all.pdf?period=all";
        const res = await fetch(`${API_BASE}${path}`, { headers: authHeaders() });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || t("Помилка запиту {{path}}: {{status}}", { path, status: res.status }));
        }
        const fileUrl = URL.createObjectURL(await res.blob());
        if (tab) {
          tab.location.href = fileUrl;
        } else {
          const link = document.createElement("a");
          link.href = fileUrl;
          link.download = "nova-poshta-labels.pdf";
          link.click();
        }
      } catch (e) {
        // Запасний шлях лише для власника (це його власний ключ): старе пряме посилання Нової
        // Пошти — щоб друк не зупинився, якщо PDF через бекенд чомусь не віддався.
        if (!isMember) {
          try {
            const { url } = await api("/api/orders/print-labels-all?period=all");
            if (tab) tab.location.href = url;
            else window.open(url, "_blank", "noopener,noreferrer");
            return;
          } catch {
            // покажемо першу, справжню причину нижче
          }
        }
        tab?.close();
        setError(e.message);
      }
    });

  const deleteOrder = (orderId) =>
    runLocked(`order:${orderId}`, async () => {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      try {
        await api(`/api/orders/${orderId}`, { method: "DELETE" });
      } catch (e) {
        // Не вдалось — повертаємо список із сервера (а не зі знімка "до кліку": за час запиту
        // фонова синхронізація могла оновити статуси інших замовлень, знімок би їх затер).
        setError(e.message);
        await loadOrders();
      }
    });

  // На відміну від deleteOrder — не чіпає Нову Пошту (там немає API для "архіву") й лишає
  // угоду враховану в оборот/прибуток "Огляду"; просто ховає зі списку, можна повернути з архіву.
  const archiveOrder = (orderId) =>
    runLocked(`order:${orderId}`, async () => {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      try {
        await api(`/api/orders/${orderId}/archive`, { method: "PATCH" });
      } catch (e) {
        setError(e.message);
        await loadOrders();
      }
    });

  // Checkbox — фіскальний чек на замовлення. paymentType не питаємо окремою формою (щоб не
  // зайвий крок на кожен клік) — картка/безготівка як найчастіший випадок при видачі через
  // Нову Пошту; якщо потрібна готівка, власник поки редагує чек напряму в кабінеті Checkbox.
  const createCheckboxReceipt = (orderId) =>
    runLocked(`receipt:${orderId}`, async () => {
      setReceiptBusyOrderId(orderId);
      try {
        await api(`/api/orders/${orderId}/checkbox-receipt`, { method: "POST", body: JSON.stringify({ paymentType: "CARD" }) });
        await loadAll();
      } catch (e) {
        setError(e.message);
      } finally {
        setReceiptBusyOrderId(null);
      }
    });

  // Сам чек тягнемо звичайним fetch (не api() — та завжди чекає JSON, а тут HTML) і відкриваємо
  // як blob-URL у новій вкладці — window.open на прямий backend-URL не спрацював би: цей роут
  // захищений JWT (Authorization-заголовок), який window.open передати не може.
  const viewCheckboxReceipt = async (orderId) => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/${orderId}/checkbox-receipt/html`, { headers: authHeaders() });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || t("Не вдалось завантажити чек"));
      }
      const html = await res.text();
      window.open(URL.createObjectURL(new Blob([html], { type: "text/html" })), "_blank");
    } catch (e) {
      setError(e.message);
    }
  };
  const loadNpShipments = async () => {
    setNpShipmentsLoading(true);
    try {
      const result = await api("/api/novaposhta/shipments?days=7");
      setNpShipments(result.shipments || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setNpShipmentsLoading(false);
    }
  };

  const loadNpArchivedOrders = async () => {
    setNpArchiveLoading(true);
    try {
      const [archivedOrders, archivedShipmentsResult] = await Promise.all([
        // Без period — інакше архівні ТТН, оформлені раніше поточного місяця, відсікаються
        // фільтром по даті створення (та ж проблема, що й у loadOrders вище).
        api("/api/orders?archived=true"),
        api("/api/novaposhta/shipments?days=30&archived=true"),
      ]);
      setNpArchivedOrders(archivedOrders);
      setNpArchivedShipments(archivedShipmentsResult.shipments || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setNpArchiveLoading(false);
    }
  };

  const restoreNpOrder = async (orderId) => {
    setNpArchivedOrders((prev) => prev.filter((o) => o.id !== orderId));
    try {
      const restored = await api(`/api/orders/${orderId}/restore`, { method: "PATCH" });
      setOrders((prev) => [restored, ...prev]);
    } catch (e) {
      setError(e.message);
      await loadNpArchivedOrders();
    }
  };

  const restoreNpShipment = async (ttn) => {
    setNpArchivedShipments((prev) => prev.filter((s) => s.ttn !== ttn));
    try {
      await api(`/api/novaposhta/shipments/${ttn}/restore`, { method: "POST" });
      await loadNpShipments();
    } catch (e) {
      setError(e.message);
      await loadNpArchivedOrders();
    }
  };

  // Тягне свіжі статуси з Нової Пошти (в т.ч. видаляє замовлення, чию ЕН видалили просто в
  // кабінеті НП) і перезавантажує обидва списки — і замовлення з CRM, і "Посилки з кабінету".
  const refreshNpTab = async () => {
    try {
      await api("/api/novaposhta/sync", { method: "POST" });
    } catch {
      // best-effort — навіть якщо синхронізація не вдалась, все одно покажемо те, що маємо
    }
    await Promise.all([loadOrders(), loadNpShipments()]);
  };

  useEffect(() => {
    if (tab !== "novaposhta") return;
    refreshNpTab();
    if (npShowArchive) loadNpArchivedOrders();
    const interval = setInterval(refreshNpTab, 60000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const dismissNpShipment = async (ttn) => {
    setNpShipments((prev) => prev.filter((s) => s.ttn !== ttn));
    try {
      await api(`/api/novaposhta/shipments/${ttn}`, { method: "DELETE" });
    } catch (e) {
      setError(e.message);
      await loadNpShipments();
    }
  };

  // Посилки з кабінету НП (npShipments) не мають власного Order.status — статус визначаємо
  // за сирим текстом stateName з Нової Пошти, так само як забарвлення рядка в таблиці нижче.
  const classifyNpShipment = (s) => {
    const text = (s.stateName || "").toLowerCase();
    if (text.includes("відмов") || text.includes("поверне")) return "refused";
    if (text.includes("отримано") || text.includes("видано")) return "delivered";
    if (text.includes("відділенн") || text.includes("поштомат") || text.includes("очіку")) return "arrived";
    return "transit";
  };

  return {
    archiveOrder, classifyNpShipment, confirmOrderReturn, createCheckboxReceipt, deleteOrder, DELIVERY_TYPES,
    dismissNpShipment, filterByCategory, loadNpArchivedOrders, npArchivedOrders, npArchivedShipments,
    npArchiveLoading, npShipments, npShowArchive, openTtnForm, printAllLabels, quickTtnCreating,
    receiptBusyOrderId, refreshNpTab, restoreNpOrder, restoreNpShipment, searchNpStreets, setNpShowArchive,
    setTtnForm, setTtnFormOrderId, submitCreateTtn, submitQuickTtn, ttnCreating, ttnError, ttnForm, ttnFormOrderId,
    updateDeliveryFee, viewCheckboxReceipt,
  };
}
