import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { normalizePhone, warehouseTypeOf } from "../lib/domain.js";

// Стан і дії домену, якими користується лише ChatsTab. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useChatsDomain({
  activeConversation, askConfirm, business, chats, EMPTY_RECIPIENT_ADDRESS, latest, loadAll, loadChats,
  loadMarketplace, loadSupplyItems, onBusinessUpdate, products, runLocked, serialWrite, setActiveConversation,
  setChats, setError, setNpCityResults, setNpStreetResults, setNpWarehouseResults, setQuickTtnChatId,
  setQuickTtnError, setQuickTtnForm, setShowQuickTtnForm, setTab, supplyItems, t,
}) {
  const [activeChat, setActiveChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatMessagesLoading, setChatMessagesLoading] = useState(false);
  const [chatMessageDraft, setChatMessageDraft] = useState("");
  const [sendingChatMessage, setSendingChatMessage] = useState(false);
  const [chatSendError, setChatSendError] = useState(null);
  const [orderFormChatId, setOrderFormChatId] = useState(null);
  const [newOrder, setNewOrder] = useState({
    productId: "",
    city: "",
    amount: "",
    ttn: "",
    payoutAmount: "",
    phone: "",
  });
  const [aiChecking, setAiChecking] = useState(null);
  const [bulkChecking, setBulkChecking] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const updateChatCategory = async (id, category) => {
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, category } : c)));
    try {
      await api(`/api/chats/${id}/category`, { method: "PATCH", body: JSON.stringify({ category }) });
    } catch (e) {
      // Сервер не зберіг — перечитуємо чати, щоб на екрані не лишилась категорія, якої в базі нема.
      setError(e.message);
      await loadChats();
    }
  };

  const markPayoutPaid = (orderId, payoutStatus) =>
    runLocked(`payout:${orderId}`, async () => {
      try {
        await api(`/api/orders/${orderId}/payout`, { method: "PATCH", body: JSON.stringify({ payoutStatus }) });
        await loadAll();
      } catch (e) {
        setError(e.message);
      }
    });

  const runAiCheck = (chatId) =>
    runLocked(`aiCheck:${chatId}`, async () => {
      setAiChecking(chatId);
      try {
        await api(`/api/chats/${chatId}/analyze`, { method: "POST" });
        await loadAll();
      } catch (e) {
        setError(e.message);
      } finally {
        setAiChecking(null);
      }
    });

  const runAiCheckAll = (category) =>
    runLocked("aiCheckAll", async () => {
      setBulkChecking(true);
      setBulkResult(null);
      try {
        const result = await api(`/api/chats/analyze-all?category=${category}`, { method: "POST" });
        setBulkResult({ ...result, category });
        await loadAll();
      } catch (e) {
        setError(e.message);
      } finally {
        setBulkChecking(false);
      }
    });

  const archiveChat = async (id) => {
    setChats((prev) => prev.filter((c) => c.id !== id));
    setActiveChat((prev) => (prev?.id === id ? null : prev));
    try {
      await api(`/api/chats/${id}/archive`, { method: "POST" });
    } catch (e) {
      setError(e.message);
      await loadAll();
    }
  };

  // На відміну від archiveChat — назавжди: нове повідомлення від того ж контакту чат
  // назад у список не поверне (для спаму/не бізнес-переписки типу друзів).
  const blockChat = async (id, name) => {
    askConfirm(
      t('Видалити чат "{{name}}" з CRM назавжди? Навіть якщо контакт напише знову, чат більше не з\'явиться в списку.', { name }),
      async () => {
        setChats((prev) => prev.filter((c) => c.id !== id));
        setActiveChat((prev) => (prev?.id === id ? null : prev));
        try {
          await api(`/api/chats/${id}/block`, { method: "POST" });
        } catch (e) {
          setError(e.message);
          await loadAll();
        }
      }
    );
  };

  // Чернетка відповіді — своя на кожен чат. Раніше поле вводу було одне на всі: набрав
  // відповідь одному клієнту, клікнув на інший чат — і той самий текст одним Enter ішов уже
  // не тій людині. draftOwnerRef — чат, якому належить текст, що зараз у полі.
  const chatDraftsRef = useRef(new Map());
  const draftOwnerRef = useRef(null);

  const openChat = async (chat) => {
    if (draftOwnerRef.current !== chat.id) {
      if (draftOwnerRef.current) chatDraftsRef.current.set(draftOwnerRef.current, chatMessageDraft);
      setChatMessageDraft(chatDraftsRef.current.get(chat.id) || "");
      draftOwnerRef.current = chat.id;
    }
    // "Останній виграє": якщо швидко клацнути чат А, потім Б, а відповідь по А прийде пізніше —
    // вона більше не підміняє переписку Б повідомленнями іншого клієнта.
    const token = latest.begin("chatMessages");
    setActiveChat(chat);
    setChatMessages([]);
    setChatSendError(null);
    setChatMessagesLoading(true);
    try {
      const messages = await api(`/api/chats/${chat.id}/messages`);
      setChats((prev) => prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c)));
      if (latest.isCurrent("chatMessages", token)) setChatMessages(messages);
    } catch (e) {
      if (latest.isCurrent("chatMessages", token)) setError(e.message);
    } finally {
      if (latest.isCurrent("chatMessages", token)) setChatMessagesLoading(false);
    }
  };

  const sendChatMessage = () =>
    runLocked("sendChatMessage", async () => {
      if (!chatMessageDraft.trim() || !activeChat) return;
      const chatId = activeChat.id;
      setSendingChatMessage(true);
      setChatSendError(null);
      try {
        const message = await api(`/api/chats/${chatId}/messages`, {
          method: "POST",
          body: JSON.stringify({ text: chatMessageDraft }),
        });
        // Поки повідомлення летіло, власник міг відкрити інший чат — тоді його НЕ дописуємо в
        // переписку, що зараз на екрані (вона вже чужа), і не чіпаємо чернетку того чату.
        if (draftOwnerRef.current === chatId) {
          setChatMessages((prev) => [...prev, message]);
          setChatMessageDraft("");
        } else {
          chatDraftsRef.current.delete(chatId);
        }
        setChats((prev) =>
          prev.map((c) => (c.id === chatId ? { ...c, lastMessage: message.text, lastMessageAt: message.createdAt } : c))
        );
      } catch (e) {
        // Помилку показуємо в самій панелі чату, а не банером угорі сторінки: під час
        // листування екран проскролений вниз, і верхній банер просто не видно. Якщо ж чат уже
        // закрили/змінили — лишається тільки верхній банер, інакше помилка зникла б мовчки.
        if (draftOwnerRef.current === chatId) setChatSendError(e.message);
        else setError(e.message);
      } finally {
        setSendingChatMessage(false);
      }
    });

  // Витягує з переписки те, що клієнт сам написав: телефон (regex по форматах), місто й
  // відділення (кандидати — зі слів тексту, але приймаємо лише те, що підтверджене реальним
  // пошуком Нової Пошти — жодного вгадування "на око"), ім'я/прізвище (два слова з великої
  // літери поспіль — це вже без гарантії, порядок Ім'я/Прізвище міг бути будь-яким).
  const extractOrderDetailsFromMessages = async (messages) => {
    const result = { phone: "", firstName: "", lastName: "", cityRef: "", cityName: "", warehouseRef: "", warehouseDescription: "" };
    const incoming = messages.filter((m) => m.direction === "in");

    // Беремо НАЙНОВІШЕ вхідне повідомлення, де є телефон, — це, найімовірніше, і є те, де
    // клієнт лишив основний блок даних. Решту (місто/відділення/ім'я) шукаємо СПЕРШУ саме в
    // ньому (найточніше джерело), а якщо там чогось бракує — розширюємо пошук на всю переписку
    // нижче (findInTexts) — клієнт міг написати телефон і адресу в РІЗНИХ повідомленнях, а не
    // одним блоком (перевірено: раніше форма в такому разі лишалась порожньою по цих полях).
    let phoneMessageText = null;
    for (let i = incoming.length - 1; i >= 0; i--) {
      const candidates = incoming[i].text.match(/\+?\d[\d\s.\-()]{7,15}\d/g) || [];
      for (const c of candidates) {
        const normalized = normalizePhone(c);
        if (!normalized) continue;
        result.phone = normalized;
        phoneMessageText = incoming[i].text;
        break;
      }
      if (phoneMessageText) break;
    }
    if (!phoneMessageText) return result;

    // Повний текст усієї вхідної переписки (хронологічно) — запасне джерело для findInTexts.
    const fullIncomingText = incoming.map((m) => m.text).join("\n");

    // Пробує знайти значення СПЕРШУ в тексті повідомлення з телефоном (найточніше — там
    // зазвичай весь блок даних одразу), і лише якщо там не знайшлось — у всій переписці.
    const findInTexts = (finder) => finder(phoneMessageText) ?? finder(fullIncomingText);

    // Номер відділення/поштомату пишуть і до, і після слова ("3 відділення" так само часто,
    // як "відділення 3") — перевіряємо обидва порядки. Поштомат — окреме слово (не варіант
    // "відділення"!), інакше повідомлення на кшталт "Поштомат #48778" лишається взагалі без
    // номера. Номер до 5 цифр — у поштоматів Нової Пошти буває довший номер, ніж у відділень
    // (перевірено: реальний поштомат #48778 обрізався до "4877" при {1,4}). "№"/"#" обидва
    // трапляються як маркер номера.
    let warehouseNumber = findInTexts((text) => {
      const match =
        text.match(/(?:відділен[а-яіїєґ]*|поштомат[а-яіїєґ]*)\s*[№#]?\s*(\d{1,5})/i) ||
        text.match(/(\d{1,5})\s*(?:в[іi]дд[іi]лен[а-яіїєґ]*|поштомат[а-яіїєґ]*)/i);
      return match ? match[1] : null;
    });

    const tryFindCity = async (text) => {
      const capitalizedWords = [...new Set(text.match(/[А-ЯІЇЄҐ][а-яіїєґ'’-]{2,}/g) || [])];
      for (const word of capitalizedWords.slice(0, 10)) {
        try {
          const cities = await api(`/api/novaposhta/cities?q=${encodeURIComponent(word)}`);
          const exact = cities.find((c) => c.name.toLowerCase() === word.toLowerCase());
          if (exact) return { cityRef: exact.ref, cityName: exact.name };
        } catch {
          // це слово — не місто, пробуємо наступне
        }
      }
      return null;
    };
    const city = (await tryFindCity(phoneMessageText)) || (await tryFindCity(fullIncomingText));
    if (city) {
      result.cityRef = city.cityRef;
      result.cityName = city.cityName;
    }

    // Слова "відділення" в тексті нема, але клієнти (особливо з великих міст) часто пишуть
    // місто й номер відділення РАЗОМ одним словосполученням: "Київ 233", "Одеса, 45" —
    // перевіряємо, чи одразу після (чи перед) назви розпізнаного міста стоїть голе число. Шукаємо
    // по всій переписці (а не лише повідомленні з телефоном) — місто й номер могли прозвучати
    // окремим повідомленням.
    if (!warehouseNumber && result.cityName) {
      const cityEscaped = result.cityName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const nearCityMatch =
        fullIncomingText.match(new RegExp(`${cityEscaped}[,\\s]{1,3}(\\d{1,5})\\b`, "i")) ||
        fullIncomingText.match(new RegExp(`\\b(\\d{1,5})[,\\s]{1,3}${cityEscaped}`, "i"));
      if (nearCityMatch) warehouseNumber = nearCityMatch[1];
    }

    if (result.cityRef && warehouseNumber) {
      try {
        const warehouses = await api(
          `/api/novaposhta/warehouses?cityRef=${result.cityRef}&q=${warehouseNumber}&cityName=${encodeURIComponent(result.cityName)}`
        );
        const exact = warehouses.find((w) => String(w.number) === warehouseNumber);
        if (exact) {
          result.warehouseRef = exact.ref;
          result.warehouseDescription = exact.description;
          result.category = exact.category; // "Branch" | "Postomat" — щоб форма сама перемкнула тип доставки
        }
      } catch {
        // не критично — відділення довибере вручну
      }
    }

    const nameMatch = findInTexts((text) => text.match(/([А-ЯІЇЄҐ][а-яіїєґ'’-]{2,})\s+([А-ЯІЇЄҐ][а-яіїєґ'’-]{2,})/));
    if (nameMatch) {
      const [, w1, w2] = nameMatch;
      const cityLower = (result.cityName || "").toLowerCase();
      if (w1.toLowerCase() !== cityLower && w2.toLowerCase() !== cityLower) {
        result.firstName = w1;
        result.lastName = w2;
      }
    }

    return result;
  };

  // Клієнти нерідко пишуть тип населеного пункту разом з назвою ("Село Світязь", "смт
  // Слобожанське"), а в довіднику Нової Пошти назва завжди БЕЗ цього префікса — пошук із
  // префіксом часто повертає порожньо (перевірено: "Село Світязь" не знайшло нічого, хоча
  // "Світязь" знаходиться одразу), і місто (а з ним відділення/поштомат) лишається незаповненим.
  const stripSettlementPrefix = (name) => name.replace(/^(с\.|село|смт\.?|м\.|місто|селище)\s+/i, "").trim();

  // Той самий формат результату, що й extractOrderDetailsFromMessages, але дані знаходить
  // AI (аналізує весь сенс переписки, а не тільки regex-патерни) — краще розпізнає адреси,
  // написані вільним текстом, чи ім'я/прізвище в незвичному порядку. cityName/warehouseQuery
  // від AI звіряються з реальним довідником Нової Пошти тут само (AI ніколи не вигадує ref).
  const extractOrderDetailsViaAI = async (chatId) => {
    const result = { phone: "", firstName: "", lastName: "", cityRef: "", cityName: "", warehouseRef: "", warehouseDescription: "", productId: "" };
    const ai = await api(`/api/chats/${chatId}/extract-recipient`, { method: "POST" });
    result.phone = normalizePhone(ai.phone);
    result.firstName = ai.firstName || "";
    result.lastName = ai.lastName || "";
    result.productId = ai.productId || "";

    // Якщо AI повернув уже підтверджений ref (з savedRecipient повторного клієнта, підставлений
    // на бекенді — див. aiInsights.js) — беремо напряму, без повторного fuzzy-пошуку, який міг
    // би випадково зачепити не той запис у довіднику Нової Пошти.
    if (ai.cityRef && ai.cityName) {
      result.cityRef = ai.cityRef;
      result.cityName = ai.cityName;
    } else if (ai.cityName) {
      try {
        const stripped = stripSettlementPrefix(ai.cityName);
        let cities = await api(`/api/novaposhta/cities?q=${encodeURIComponent(ai.cityName)}`);
        if (cities.length === 0 && stripped !== ai.cityName) {
          cities = await api(`/api/novaposhta/cities?q=${encodeURIComponent(stripped)}`);
        }
        const exact = cities.find((c) => c.name.toLowerCase() === stripped.toLowerCase()) || cities[0];
        if (exact) {
          result.cityRef = exact.ref;
          result.cityName = exact.name;
        }
      } catch {
        // не критично — місто довибере вручну в самій формі
      }
    }

    if (ai.warehouseRef && ai.warehouseDescription) {
      result.warehouseRef = ai.warehouseRef;
      result.warehouseDescription = ai.warehouseDescription;
    } else if (result.cityRef && ai.warehouseQuery) {
      try {
        // Число до 5 цифр — поштомати Нової Пошти бувають довшими за звичайні відділення
        // (перевірено: "Поштомат #48778" обрізався до "4877" при {1,4} і пошук по ньому не
        // знаходив нічого). Шукаємо СПЕРШУ по самому числу, а не по всьому шумному тексту
        // клієнта ("Поштомат #48778") — символ "#" і слово "Поштомат" рідко збігаються з
        // офіційним Description відділення, тоді як номер завжди входить туди підрядком.
        // Повний текст — лише запасний варіант, якщо цифр нема (адреса вулицею тощо).
        const digitsOnly = ai.warehouseQuery.match(/\d{1,5}/)?.[0];
        const primaryQuery = digitsOnly || ai.warehouseQuery;
        const cityNameParam = `&cityName=${encodeURIComponent(result.cityName)}`;
        let warehouses = await api(`/api/novaposhta/warehouses?cityRef=${result.cityRef}&q=${encodeURIComponent(primaryQuery)}${cityNameParam}`);
        if (digitsOnly && !warehouses.some((w) => String(w.number) === digitsOnly) && primaryQuery !== ai.warehouseQuery) {
          const byFullText = await api(`/api/novaposhta/warehouses?cityRef=${result.cityRef}&q=${encodeURIComponent(ai.warehouseQuery)}${cityNameParam}`);
          if (byFullText.some((w) => String(w.number) === digitsOnly)) warehouses = byFullText;
        }
        // Останній запасний варіант: пошук взагалі без тексту (FindByString порожній) —
        // повертає перші відділення/поштомати цього міста без фільтра. У маленьких населених
        // пунктах (як тут) точок і так одиниці, тож потрібний номер майже напевно серед них,
        // навіть якщо FindByString з номером/текстом клієнта чомусь нічого не знайшов. Якщо ж
        // точок нема ЖОДНОЇ (село обслуговується відділенням сусіднього міста) — бекенд сам
        // підхопить запасний загальноукраїнський пошук за cityName (див. searchWarehouses).
        if (digitsOnly && !warehouses.some((w) => String(w.number) === digitsOnly)) {
          const unfiltered = await api(`/api/novaposhta/warehouses?cityRef=${result.cityRef}&q=${cityNameParam}`);
          if (unfiltered.some((w) => String(w.number) === digitsOnly)) warehouses = unfiltered;
        }
        const exact = (digitsOnly && warehouses.find((w) => String(w.number) === digitsOnly)) || warehouses[0];
        if (exact) {
          result.warehouseRef = exact.ref;
          result.warehouseDescription = exact.description;
          result.category = exact.category; // "Branch" | "Postomat" — щоб форма сама перемкнула тип доставки
        }
      } catch {
        // не критично — відділення довибере вручну
      }
    }

    return result;
  };

  // Замість того щоб вимагати заповнити товар/суму тут — одразу веде до повної форми
  // створення ТТН (товар/місто/відділення/вага), підтягнувши те, що вже ввели в цій
  // міні-формі, і те, що вдалось розпізнати з переписки клієнта (телефон/місто/відділення
  // підтверджені реальним пошуком НП; ім'я/прізвище — без гарантії порядку, перевір),
  // і прив'язавши майбутнє замовлення до цього чату.
  const openQuickTtnForChat = async (chatId) => {
    if (supplyItems.length === 0) loadSupplyItems();
    const chat = chats.find((c) => c.id === chatId);
    let extracted = { phone: "", firstName: "", lastName: "", cityRef: "", cityName: "", warehouseRef: "", warehouseDescription: "", productId: "" };
    // Партнерські (дропер) чати — переписка з ПОСТАЧАЛЬНИКОМ/дропером, а не з кінцевим
    // клієнтом: ОДИН чат обслуговує БАГАТЬОХ різних кінцевих клієнтів дропера, кожен зі своїм
    // окремим замовленням. Раніше (25.08) це було причиною бага: AI підхоплював ім'я/місто
    // зовсім ІНШОГО, старішого клієнта того самого дропера — і тут стояла повна заборона
    // AI/regex-розпізнавання для партнерських чатів (форма завжди відкривалась порожньою,
    // включно з товаром — звідси скарга "дані дропера не підтягуються"). Корінь бага був не
    // в самій ідеї "розпізнати дані з переписки", а в ДВОХ конкретних джерелах чужих даних:
    // 1) backend chat.savedRecipient ("уже підтверджений повторний клієнт") — поняття, якого
    //    для партнерського чату не існує; більше не пишеться й не читається для партнерських
    //    чатів на жодному з трьох шляхів (aiInsights.js, звичайний create-ttn, Jarvis).
    // 2) сама переписка МОГЛА містити дані попередніх, уже оформлених заявок дропера — AI
    //    бачив усю історію одразу й міг переплутати, яка заявка ще не виконана. Тепер
    //    extractRecipientInfo (backend, aiInsights.js) для партнerських чатів бере в аналіз
    //    лише повідомлення НОВІШІ за останнє оформлене в цьому чаті замовлення — тобто саме
    //    "найновіші дані", а не всю історію (структурна гарантія, не лише промпт-побажання).
    // З обома джерелами закритими безпечно повернути авто-розпізнавання (товар/ім'я/телефон/
    // місто/відділення) і для партнерських чатів так само, як для клієнтських — власник і так
    // усе бачить у формі перед сабмітом і сам підтверджує чи виправляє. chat?.phone нижче
    // лишається НЕ використаним як фолбек для партнерських чатів навіть тепер — те поле й
    // далі одне на весь чат (не на конкретну заявку), і цей фікс на нього не впливає.
    // AI-аналіз недоступний (нема кредитів/мережа/спільний безкоштовний ключ тимчасово
    // перевантажений — живий випадок 2026-09-06, див. коментар в aiInsights.js) — пробуємо
    // запасний regex-варіант, а не лишаємо форму зовсім порожньою. Той regex-фолбек НЕ вміє
    // визначити товар з вільного тексту (лише телефон/ПІБ/адресу явного формату) — власника
    // раніше це вводило в оману (порожнє поле "Товар" виглядало як "у переписці товару нема",
    // хоча насправді просто не спрацював ШІ) — тепер явно попереджаємо про це в самій формі.
    let aiUnavailable = false;
    try {
      extracted = await extractOrderDetailsViaAI(chatId);
    } catch {
      aiUnavailable = true;
      try {
        const messages = await api(`/api/chats/${chatId}/messages`);
        extracted = await extractOrderDetailsFromMessages(messages);
      } catch {
        // не критично — форма просто відкриється порожньою, заповнить вручну
      }
    }
    setQuickTtnChatId(chatId);
    setQuickTtnError(
      aiUnavailable
        ? t("ШІ зараз тимчасово перевантажений — товар і частину даних не вдалось розпізнати автоматично, перевірте й заповніть вручну")
        : null
    );
    setNpCityResults([]);
    setNpWarehouseResults([]);
    setNpStreetResults([]);
    // Товар: те, що власник уже сам обрав у міні-формі — пріоритетне; інакше те, що AI
    // розпізнав з переписки (звірене з реальним каталогом, ніколи не вигадане). Суму так само
    // підтягуємо з ціни знайденого товару, якщо власник ще не вписав її сам.
    const resolvedProductId = newOrder.productId || extracted.productId || "";
    const matchedProduct = products.find((p) => p.id === resolvedProductId);
    setQuickTtnForm({
      productId: resolvedProductId,
      // Лише те, що реально запропонував AI з переписки — якщо власник уже сам обрав товар у
      // міні-формі (newOrder.productId), це взагалі не здогадка AI, тож нема що звіряти.
      aiGuessProductId: newOrder.productId ? "" : extracted.productId || "",
      qty: "1",
      extraItems: [],
      // matchedProduct.price — звичайна РОЗДРІБНА ціна цього бізнесу, яку клієнт платить
      // напряму. Для партнерських (дроп) чатів це НЕ та сума, що йде в накладну — дропер
      // продає за СВОЄЮ ціною кінцевому клієнту (часто вища за роздріб, іноді нижча — залежно
      // від націнки дропера), і ця сума ніде в каталозі CRM не зберігається, лише в переписці.
      // Підставляти сюди роздрібну ціну як здогадку — вводити в оману: власник міг машинально
      // погодитись із чужим, зовсім не тим числом. Для дроп-чатів "Оціночна вартість" лишається
      // порожньою — власник вписує реальну суму сам (з переписки дропера).
      amount: newOrder.amount || (chat?.category !== "partner" && matchedProduct ? String(matchedProduct.price) : ""),
      firstName: extracted.firstName,
      lastName: extracted.lastName,
      // Телефон САМЕ З ЦЬОГО замовлення (розпізнаний у переписці разом з ім'ям/містом/
      // відділенням) — пріоритетніший за chat?.phone (старий номер, яким клієнт міг колись
      // "поділитись контактом" у Telegram, необов'язково той самий, куди відправляти цю
      // посилку). Раніше було навпаки: chat?.phone тихо перебивав щойно написаний у
      // повідомленні номер — форма виглядала заповненою правильно, а насправді йшла чужа
      // цифра. chat?.phone лишається запасним варіантом, якщо в тексті телефону нема, — АЛЕ НЕ
      // для дроп-чатів: там chat?.phone — одне поле на ввесь чат, а не на конкретну заявку
      // дропера, тож непридатне як фолбек навіть тепер, коли extracted.phone для партнерських
      // чатів уже безпечно заповнюється (див. коментар вище) — якщо extraction нічого не
      // знайшов, поле просто лишається порожнім, а не хапає чужий номер.
      phone: newOrder.phone || extracted.phone || (chat?.category !== "partner" ? chat?.phone : ""),
      cityQuery: newOrder.city || extracted.cityName,
      weight: "",
      codAmount: "",
      hasPrepay: false,
      description: "",
      ...EMPTY_RECIPIENT_ADDRESS,
      // Раніше тип доставки завжди лишався "Відділення", навіть коли розпізнане відділення
      // насправді поштомат (перевірено: forma не перемикалась сама, доводилось перемикати
      // вручну) — тепер бере реальну категорію знайденого відділення. category від NP-пошуку
      // пріоритетний; коли дані прийшли напряму зі savedRecipient (без нового NP-пошуку,
      // category там нема) — визначаємо тип за префіксом самого опису ("Поштомат ...").
      deliveryType:
        extracted.category === "Postomat" || (!extracted.category && warehouseTypeOf(extracted.warehouseDescription) === "postomat")
          ? "postomat"
          : "warehouse",
      cityRef: extracted.cityRef,
      cityName: extracted.cityName,
      warehouseRef: extracted.warehouseRef,
      warehouseQuery: extracted.warehouseDescription,
      warehouseDescription: extracted.warehouseDescription,
    });
    setNewOrder({ productId: "", city: "", amount: "", ttn: "", payoutAmount: "", phone: "" });
    setOrderFormChatId(null);
    setTab("novaposhta");
    setShowQuickTtnForm(true);
  };

  // На десктопі (Electron) закриття застосунку вбиває процес — наступний запуск завжди йде
  // за свіжими даними, тож застарілі ШІ-підказки (aiNote з бекенду й ефемерний "Перевірити
  // всі"-банер бачити не встигаєш. На телефоні (встановлений PWA) закриття НЕ вбиває сторінку —
  // вона просто призупиняється в бекграунді й резюмиться з тим самим старим станом, доки не
  // спрацює черговий 60-секундний інтервал (а він на бекграунді теж призупиняється мобільним
  // браузером). Тому щойно вкладка знову стає видимою — примусово тягнемо свіжі чати (актуальний
  // aiNote) і скидаємо ефемерний bulkResult, щоб відкриття PWA поводилось так само, як перезапуск
  // застосунку на ноуті.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setBulkResult(null);
      loadChats();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // AI-автопілот по каналах (вкладка "Чати", біля "Перевірити всі") — власник вмикає окремо
  // для кожного джерела (напр. лише OLX). Business.aiAutopilotSources — { instagram, telegram, olx }
  // для клієнтів, Business.aiAutopilotDropSources — той самий формат, окремо для дроперів/
  // партнерів (вкладка "Дропери / Співпраця") — обидва поля незалежні одне від одного.
  // Prom навмисно ніколи не встановлюється (лише показується вимкненим у списку) — Prom взагалі
  // не має живого треду переписки в CRM (services/prom.js тягне лише замовлення), тому ввімкнений
  // прапорець там нічого не запускав би, лише вводив би в оману.
  const [autopilotMenuOpen, setAutopilotMenuOpen] = useState(false);
  const [autopilotMenuOpenDrop, setAutopilotMenuOpenDrop] = useState(false);

  // Позиція меню рахуємо в момент кліку (getBoundingClientRect тригера), а саме меню
  // рендериться через createPortal у document.body (див. JSX нижче), НЕ всередині
  // .chat-filter-row/.main. Дві причини, чому "просто position:fixed на місці" було
  // недостатньо:
  //  1) .chat-filter-row на мобільному має overflow-x:auto (щоб рядок фільтрів сам
  //     скролився вбік), а це змушує браузер так само обрізати вертикальний overflow —
  //     абсолютно позиційоване меню, що розкривалось ВНИЗ, обрізалось межами рядка.
  //  2) На iOS Safari є давній WebKit-баг: position:fixed елемент, який ЛЕЖИТЬ УСЕРЕДИНІ
  //     контейнера з -webkit-overflow-scrolling:touch (а це саме .main — див. мобільний
  //     @media нижче), поводиться не як "fixed відносно вʼюпорта", а фактично лишається
  //     привʼязаним/обрізаним тим самим скрол-контейнером. Тестування в Chromium це не
  //     ловить (там немає цього бага), тому й здавалось, що самого position:fixed досить.
  //     Портал у document.body прибирає меню з-під .main взагалі — жоден предок більше
  //     не може його обрізати чи "перевизначити" на що воно fixed.
  const [autopilotMenuPos, setAutopilotMenuPos] = useState(null);

  // Набір каналів автопілота — один JSON-обʼєкт на поле, тож кожна правка шле його цілком.
  // Раніше наступний стан рахувався з business[field], який оновлюється лише ПІСЛЯ відповіді
  // сервера: два швидкі кліки (увімкнув Instagram, одразу OLX) — другий запит будувався зі
  // старого обʼєкта й мовчки вимикав перший канал. Тепер база для наступної правки — останній
  // ще не підтверджений стан (autopilotDraftRef), а записи одного поля йдуть по черзі.
  const autopilotDraftRef = useRef({});
  const saveAutopilotSources = async (field, change) => {
    const next = change(autopilotDraftRef.current[field] || business?.[field] || {});
    autopilotDraftRef.current[field] = next;
    try {
      await serialWrite(`settings:${field}`, () => api("/api/settings", { method: "PATCH", body: JSON.stringify({ [field]: next }) }));
      onBusinessUpdate({ [field]: next });
    } catch (e) {
      setError(e.message);
    } finally {
      if (autopilotDraftRef.current[field] === next) delete autopilotDraftRef.current[field];
    }
  };
  const toggleAutopilotSource = (source, value, field = "aiAutopilotSources") =>
    saveAutopilotSources(field, (current) => ({ ...current, [source]: value }));
  const disableAllAutopilotSources = (field = "aiAutopilotSources") =>
    saveAutopilotSources(field, (current) => Object.fromEntries(Object.keys(current).map((k) => [k, false])));

  // "Видалити" прибирає розмову лише в мене — співрозмовник і далі бачить її повністю
  // (спільні повідомлення нікуди не діваються, ховається тільки моя сторона списку).
  const deleteConversation = async (listingId, otherBusinessId) => {
    try {
      await api(`/api/marketplace/meta/conversations/${listingId}/${otherBusinessId}`, { method: "DELETE" });
      if (activeConversation?.listingId === listingId && activeConversation?.otherBusinessId === otherBusinessId) {
        setActiveConversation(null);
      }
      await loadMarketplace();
    } catch (e) {
      setError(e.message);
    }
  };

  return {
    activeChat, aiChecking, archiveChat, autopilotMenuOpen, autopilotMenuOpenDrop, autopilotMenuPos, blockChat,
    bulkChecking, bulkResult, chatMessageDraft, chatMessages, chatMessagesLoading, chatSendError,
    deleteConversation, disableAllAutopilotSources, markPayoutPaid, openChat, openQuickTtnForChat, orderFormChatId,
    runAiCheck, runAiCheckAll, sendChatMessage, sendingChatMessage, setActiveChat, setAutopilotMenuOpen,
    setAutopilotMenuOpenDrop, setAutopilotMenuPos, setChatMessageDraft, setNewOrder, setOrderFormChatId,
    toggleAutopilotSource, updateChatCategory,
  };
}
