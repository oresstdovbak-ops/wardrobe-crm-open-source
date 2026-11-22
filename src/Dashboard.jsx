import { useState, useEffect, useRef, useMemo } from "react";
import { useLang, LOCALE_BY_LANG } from "./i18n.jsx";
import CatalogSyncModal from "./CatalogSyncModal.jsx";
import { useAsyncGuards } from "./lib/useAsyncGuards.js";
import { authHeaders, API_BASE, api } from "./lib/api.js";
import { buildWeekChart, EMPTY_STATS } from "./lib/domain.js";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import { TelegramConfirmScreen } from "./AuthScreens.jsx";
import {
  BILLING_UI_ENABLED, TRIAL_WARNING_THRESHOLDS_TRIAL, TRIAL_WARNING_THRESHOLDS_SUBSCRIBED,
  ENGAGED_VISIT_THRESHOLD_MS,
} from "./lib/config.js";
import { FinanceTab } from "./tabs/FinanceTab.jsx";
import { SettingsTab } from "./tabs/SettingsTab.jsx";
import { DetailedStatsTab } from "./tabs/DetailedStatsTab.jsx";
import { ActivityLogTab } from "./tabs/ActivityLogTab.jsx";
import { JarvisTab } from "./tabs/JarvisTab.jsx";
import { MarketTab } from "./tabs/MarketTab.jsx";
import { IntegrationsTab } from "./tabs/IntegrationsTab.jsx";
import { NovaPoshtaTab } from "./tabs/NovaPoshtaTab.jsx";
import { ProductsTab } from "./tabs/ProductsTab.jsx";
import { ChatsTab } from "./tabs/ChatsTab.jsx";
import { OverviewTab } from "./tabs/OverviewTab.jsx";
import { ContextMenu } from "./views/ContextMenu.jsx";
import { InstallModal } from "./views/InstallModal.jsx";
import { NoticeDialog } from "./views/NoticeDialog.jsx";
import { ConfirmDialog } from "./views/ConfirmDialog.jsx";
import { WholesaleTiersModal } from "./views/WholesaleTiersModal.jsx";
import { ProductPhotoModal } from "./views/ProductPhotoModal.jsx";
import { PlatformImportModal } from "./views/PlatformImportModal.jsx";
import { Sidebar } from "./views/Sidebar.jsx";
import { InstallBanner } from "./views/InstallBanner.jsx";
import { TitleBar } from "./views/TitleBar.jsx";
import { GuestBanner } from "./views/GuestBanner.jsx";
import { GuestRegisterModal } from "./views/GuestRegisterModal.jsx";
import { BillingWarningModal } from "./views/BillingWarningModal.jsx";
import { BillingPaywall } from "./views/BillingPaywall.jsx";
import dashboardCss from "./styles/dashboard.css?inline";
import { useJarvisDomain } from "./domains/useJarvisDomain.jsx";
import { useMarketDomain } from "./domains/useMarketDomain.js";
import { useIntegrationsDomain } from "./domains/useIntegrationsDomain.js";
import { useNovaPoshtaDomain } from "./domains/useNovaPoshtaDomain.js";
import { useChatsDomain } from "./domains/useChatsDomain.js";
import { useProductsDomain } from "./domains/useProductsDomain.js";
import { useSettingsDomain } from "./domains/useSettingsDomain.js";
import { useGuestDomain } from "./domains/useGuestDomain.js";
import { useShellDomain } from "./domains/useShellDomain.js";
import { useShippingDomain } from "./domains/useShippingDomain.js";

import { X } from "lucide-react";

export function Dashboard({ business, member, onBusinessUpdate, onSwitchBusiness, onLogout, onRequestLogin }) {
  const { t, lang, setLang } = useLang();
  const isMember = !!member;
  // Спільні запобіжники асинхронних дій (lib/asyncGuards.js): замок від подвійного кліку
  // (runLocked), черга записів (serialWrite) і "останній виграє" для завантажень (latest).
  // busyStyle — той самий вигляд "йде запит", що вже мали кнопки з власним xxxSaving-станом.
  const { runLocked, isBusy, serialWrite, latest } = useAsyncGuards();
  const busyStyle = (key) => (isBusy(key) ? { opacity: 0.5, pointerEvents: "none" } : null);
  // Сеттери трьох головних списків (товари/чати/замовлення). Функціональне оновлення
  // (setX((prev) => ...)) — це завжди локальна правка поверх уже показаних даних, тож воно
  // ще й скасовує завантаження цього списку, яке зараз у польоті: інакше відповідь, зібрана
  // сервером ДО правки, приходила пізніше й повертала на екран старе значення (тег чату
  // "відскакував" назад, щойно створене замовлення зникало до наступного опитування).
  const guardedSetter = (name, setState) => (next) => {
    if (typeof next === "function") latest.invalidate(name);
    setState(next);
  };
  const [tab, setTab] = useState("overview");
  // window.windowControls — місток, який кладе electron/preload.cjs у контекст сторінки;
  // існує лише всередині Electron-застосунку, у звичайному браузері (сайт на Vercel) його
  // нема. Кастомна титульна панель і її кнопки згорнути/розгорнути/закрити мають сенс лише
  // для десктоп-вікна — на сайті замість неї лишаємо тільки кнопку "на весь екран" (Fullscreen API).
  const isElectron = typeof window !== "undefined" && !!window.windowControls;
  const [webFullscreen, setWebFullscreen] = useState(false);
  // Мобільний сайдбар — на вузьких екранах ховається за гамбургером (position:fixed off-canvas,
  // .sidebar.mobile-open у CSS нижче), замість того щоб постійно перекривати весь контент.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (isElectron) return;
    const onChange = () => setWebFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [isElectron]);

  // Будь-яка зміна вкладки (клік у навігації, deep-link тощо) закриває мобільну шухляду сама —
  // простіше й надійніше, ніж чіпляти onClick на кожен із ~10 пунктів навігації окремо.
  useEffect(() => {
    setMobileNavOpen(false);
  }, [tab]);

  // Поки шухляда відкрита — фон під затемненням не повинен прокручуватись разом з нею.
  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileNavOpen]);

  const [installBannerDismissed, setInstallBannerDismissed] = useState(
    () => localStorage.getItem("wardrobe_install_banner_dismissed") === "1"
  );
  // Кнопка "Завантажити застосунок" у сайдбарі — на відміну від банера (який власник міг
  // закрити назавжди через localStorage-прапорець), ця лишається доступною постійно, бо
  // beforeinstallprompt від Chrome/Edge непередбачувано не з'являється (throttling,
  // engagement heuristics), і без запасного входу власник просто не бачить, як встановити.
  // Клік завжди відкриває власну модалку в стилі сайту (не системний диалог напряму) —
  // нативний install-prompt браузера, що вилазить сам по собі поза контекстом кліку, збиває
  // з пантелику й виглядає чужорідно; тут він викликається лише кнопкою всередині модалки.
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true);
  // Захоплює isStandalone РІВНО в момент входу у фулскрін (див. installedContext нижче) —
  // навмисно useState, не useRef: читання ref.current прямо під час рендеру (де рахується
  // installedContext) заборонене строгим React-правилом react-hooks/refs ("refs не для
  // рендеру") — стейт тут і синтаксично, і за призначенням правильніший вибір.
  const [wasStandaloneOnFullscreenEnter, setWasStandaloneOnFullscreenEnter] = useState(false);
  // CSS-медіа-фіча display-mode має власне значення "fullscreen", яке ПЕРЕВАЖАЄ "standalone" —
  // щойно наша кнопка "На весь екран" викликає requestFullscreen(), matchMedia("display-mode:
  // standalone") сам стає false (бо тепер реально "fullscreen", а не "standalone"), і isStandalone
  // хибно падає — банер/кнопка встановлення вилазили назад рівно в момент переходу в фулскрін.
  // installedContext лишається true, поки триває наш власний фулскрін, бо це той самий вже
  // встановлений застосунок — просто зараз розгорнутий на весь екран, а не "деінсталювався".
  //
  // ВАЖЛИВО: попередня версія додавала сюди голий `webFullscreen` — це ховало банер/кнопку
  // встановлення для БУДЬ-кого, хто натиснув "На весь екран" у ЗВИЧАЙНІЙ вкладці браузера, навіть
  // якщо застосунок узагалі не встановлений (перевірено: свіжий акаунт, звичайний Chrome-таб,
  // клік "На весь екран" — кнопка "Завантажити застосунок" зникала, хоча нема чого "лишатись
  // встановленим", бо ще нічого не встановлено). Правильний гейт — лише якщо фулскрін увімкнули
  // ВЖЕ будучи standalone (wasStandaloneOnFullscreenEnter, лишається false для звичайної вкладки).
  //
  // ВАЖЛИВО #2: раніше тут ще був `appInstalled` — прапорець у localStorage, виставлений один раз
  // подією "appinstalled" і живий ВІЧНО, бо браузер не дає сайту жодного способу дізнатись про
  // видалення застосунку. Наслідок: встановив → видалив ярлик → відкрив сайт у звичайній
  // вкладці — Chrome вже сам пропонує встановити знову (своя іконка в адресному рядку), а наша
  // кнопка "Завантажити застосунок" лишалась схованою назавжди, бо localStorage й досі казав
  // "вже встановлено". Прибрано — орієнтуємось лише на те, що можна перевірити ЗАРАЗ.
  const installedContext = isStandalone || (webFullscreen && wasStandaloneOnFullscreenEnter);

  const [products, setProductsState] = useState([]);
  const setProducts = guardedSetter("products", setProductsState);
  // Фото товару — лише для розпізнавання (імпорт/чат), НЕ рендериться в звичайному
  // інтерфейсі (вимога власника): бекенд віддає лише hasPhoto:boolean у /api/products,
  // самі байти — окремим GET, тож перегляд/заміна/видалення тримаються в одній модалці.
  const [productPhotoModal, setProductPhotoModal] = useState(null); // { id, name, url, loading } | null
  // Опт-сходинки товару ("від N шт — ціна X") — редагуються в окремій модалці, той самий
  // принцип рядків, що вже є для priceTiers лістингу на Ринку (addTierRow/removeTierRow).
  const [wholesaleTiersModal, setWholesaleTiersModal] = useState(null); // { id, name, tiers: [{minQty,price}], saving } | null
  const productPhotoInputRef = useRef(null);
  const productPhotoTargetId = useRef(null); // якому товару призначений наступний вибір файлу в прихованому input
  // Лічильник версій запиту фото — рятує від гонки "відкрив перегляд -> одразу тиснув
  // Замінити, не чекаючи старе прев'ю": два GET того самого id можуть повернутись у
  // будь-якому порядку, а сама лише перевірка prev.id===id їх не розрізняє (id однаковий).
  // Кожен виклик loadProductPhotoModal бере собі номер; застосовується лише відповідь із
  // НАЙОСТАННІШИМ номером — інакше стара відповідь могла б переписати свіжозамінене фото
  // й одночасно "загубити" (не звільнити) blob URL, який щойно створила свіжіша відповідь.
  const productPhotoLoadToken = useRef(0);
  const [supplyItems, setSupplyItems] = useState([]);
  const [reorderAnalysis, setReorderAnalysis] = useState(null);
  const [chats, setChatsState] = useState([]);
  const setChats = guardedSetter("chats", setChatsState);
  const [orders, setOrdersState] = useState([]);
  const setOrders = guardedSetter("orders", setOrdersState);
  const [weekData, setWeekData] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Підписка (routes/billing.js) — { trialEndsAt, subscriptionActive, daysLeft, blocked, priceUah }.
  const [billing, setBilling] = useState(null);
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingError, setBillingError] = useState(null);
  const [billingBannerDismissed, setBillingBannerDismissed] = useState(false);
  // Каскад попапів-попереджень (30/14/5/останній день) — на відміну від billingBannerDismissed
  // вище (скидається щоперезавантаження, для банера "лишилось N днів"), тут кожен ПОРІГ,
  // побачений власником, запамʼятовується в localStorage (billingWarnSeen:<дедлайн>) — інакше
  // той самий попап зʼявлявся б повторно щоразу, коли відкрив CRM. Ключ включає саму дату
  // дедлайну, тож новий цикл підписки (нове subscriptionRenewsAt щомісяця) — це вже "новий"
  // набір непобачених порогів, а не назавжди замовчений попап. Сам стан нижче — лише "який
  // конкретний попап щойно закрили цієї сесії" (billingWarningThreshold рахується через
  // useMemo від billing+localStorage, не useState+useEffect — інакше запис у localStorage
  // синхронно всередині ефекту ловить react-hooks/set-state-in-effect).
  const [billingWarningDismissed, setBillingWarningDismissed] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null); // { message, onConfirm } | null
  const askConfirm = (message, onConfirm) => setConfirmDialog({ message, onConfirm });
  // Заміна системного window.alert() — той самий підхід, що й у confirmDialog вище/
  // installModalOpen нижче: модалка в стилі сайту, а не чужорідне вікно від браузера.
  const [noticeDialog, setNoticeDialog] = useState(null); // { message } | null
  const showNotice = (message) => setNoticeDialog({ message });
  const [contextMenu, setContextMenu] = useState(null); // { x, y, hasSelection, isEditable, hasValue } | null

  // Гостьовий акаунт (App.jsx, POST /api/auth/guest, рішення власника 2026-09-13) — без
  // контакту+паролю доступ лежить ЛИШЕ в localStorage цього браузера: очистив дані/зайшов з
  // іншого пристрою — і все, що встиг зробити, недосяжне назавжди. Попап навмисно "нав'язливий"
  // (сам власник це прямо попросив) і з 2026-09-14 відкривається ОДРАЗУ при заході — не через
  // затримку — і одразу в режимі "лиши контакт" (guestSoftMode=true), а не повної реєстрації:
  // власник свідомо розв'язав ці два кроки (POST /leave-contact — один рядок без паролю; повна
  // реєстрація лишається окремою дією через банер нижче). Далі сам повертається що
  // GUEST_NAG_REPEAT_MS, поки контакт не лишено. Банер під сайдбаром — без хреста, єдиний спосіб
  // його прибрати — лишити контакт або таки закінчити реєстрацію.
  const isGuestBusiness = !!business?.isGuest;
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  // Реєстрація через Telegram — акаунт уже "закріплено" на бекенді, але бот не може писати
  // юзернейму, поки не натиснуто Start (той самий крок, що й TelegramConfirmScreen при
  // звичайній реєстрації, LoginScreen нижче) — тому окремий full-screen крок, не мовчазне закриття.
  const [guestTelegramLinkUrl, setGuestTelegramLinkUrl] = useState(null);
  // Найслабший рівень ліда для Value Optimization кампанії (POST /api/auth/engaged-visit,
  // ENGAGED_VISIT_THRESHOLD_MS вище) — рахуємо лише час із видимою вкладкою, не просто "минуло
  // 20с з відкриття", інакше фонова вкладка чи бот, що завантажив сторінку й пішов, теж
  // рахувались би "залученим візитом". Один виклик на весь час, поки isGuestBusiness — бекенд
  // (markEngagedVisitOnce) усе одно дедуплікує за adsEngagedVisitEventSentAt, але локальний
  // firedOrStopped уникає зайвих запитів кожні 2с після спрацювання.
  useEffect(() => {
    if (!isGuestBusiness) return;
    let firedOrStopped = false;
    let activeMs = 0;
    let lastTick = Date.now();
    const interval = setInterval(() => {
      if (firedOrStopped) return;
      const now = Date.now();
      if (document.visibilityState === "visible") activeMs += now - lastTick;
      lastTick = now;
      if (activeMs >= ENGAGED_VISIT_THRESHOLD_MS) {
        firedOrStopped = true;
        api("/api/auth/engaged-visit", { method: "POST" }).catch(() => {
          // трекінг ніколи не повинен щось ламати чи показувати помилку людині
        });
      }
    }, 2000);
    return () => {
      firedOrStopped = true;
      clearInterval(interval);
    };
  }, [isGuestBusiness]);

  // Замінюємо системне контекстне меню (right-click) власним, у стилі застосунку — типова
  // "системна" поведінка (копіювати/вирізати/вставити/виділити все) виглядає інакше в
  // Electron і виривала б користувача з дизайну на кожному right-click.
  useEffect(() => {
    const handleContextMenu = (e) => {
      const target = e.target;
      const isEditable =
        target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      // window.getSelection() не бачить виділення ВСЕРЕДИНІ input/textarea (це окремий,
      // не-DOM-Selection API у них) — перевіряємо selectionStart/End напряму для полів.
      const hasSelection =
        target.tagName === "INPUT" || target.tagName === "TEXTAREA"
          ? target.selectionStart !== target.selectionEnd
          : window.getSelection()?.toString().length > 0;
      e.preventDefault();
      setContextMenu({ x: e.clientX, y: e.clientY, hasSelection, isEditable });
    };
    const closeMenu = () => setContextMenu(null);
    const handleKeyDown = (e) => e.key === "Escape" && setContextMenu(null);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("click", closeMenu);
    document.addEventListener("scroll", closeMenu, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("click", closeMenu);
      document.removeEventListener("scroll", closeMenu, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const [showImportProducts, setShowImportProducts] = useState(false);
  // "Імпортувати з платформ" — тягне товари/пости з ПІДКЛЮЧЕНИХ інтеграцій (Prom/Instagram/
  // OLX) одним кліком замість ручної вставки посилань. Telegram відсутній серед чекбоксів —
  // Telegram Bot API не вміє віддати історію постів каналу заднім числом, лише те, що прийде,
  // поки бот доданий, тож "синхронізація" звідти нечесна. Замість цього для Telegram — окреме
  // поле "вставити посилання" (platformImportLinkUrl нижче): публічна прев'ю-сторінка Telegram
  // (t.me/s/<канал>) дає прочитати конкретний пост чи кілька останніх постів каналу без бота
  // (див. коментар у stanok-backend/services/platformImport.js).
  const [showPlatformImport, setShowPlatformImport] = useState(false);
  const [platformImportResult, setPlatformImportResult] = useState(null);  const [platformImportApplyResult, setPlatformImportApplyResult] = useState(null);
  const [platformImportLinkError, setPlatformImportLinkError] = useState(null);
  // Модалка «Каталог платформ» (CatalogSyncModal.jsx): імпорт каталогу з вибором полів,
  // звірка складу, ручний і автоматичний пуш.
  const [catalogSyncOpen, setCatalogSyncOpen] = useState(false);
  const EMPTY_RECIPIENT_ADDRESS = {
    deliveryType: "warehouse", // warehouse | postomat | address
    warehouseQuery: "",
    warehouseRef: "",
    warehouseDescription: "",
    streetQuery: "",
    streetRef: "",
    streetName: "",
    buildingNumber: "",
    flat: "",
  };
  const [npCityResults, setNpCityResults] = useState([]);
  const [npWarehouseResults, setNpWarehouseResults] = useState([]);
  // Помилка запиту (напр. Нова Пошта тимчасово відповідає "Too many requests" при частому
  // наборі) — раніше searchNpWarehouses ловила БУДЬ-ЯКУ помилку в порожній список результатів,
  // невідмінний від "відділень справді нема", і власник не міг зрозуміти, чому пошук "не працює".
  const [npWarehouseSearchError, setNpWarehouseSearchError] = useState(null);
  const [npStreetResults, setNpStreetResults] = useState([]);
  const [showQuickTtnForm, setShowQuickTtnForm] = useState(false);
  const [quickTtnChatId, setQuickTtnChatId] = useState(null); // якщо форму відкрили з конкретного чату — прив'язуємо замовлення до нього
  const [quickTtnForm, setQuickTtnForm] = useState({
    productId: "",
    // Товар, який САМ запропонував AI (extractOrderDetailsViaAI) — окремо від productId, бо
    // productId міг бути ще й змінений власником вручну. Різниця між ними — сигнал "AI
    // помилився", який submitQuickTtn відправляє в /confirm-product на навчання наступного разу.
    aiGuessProductId: "",
    qty: "1",
    extraItems: [], // [{ productId, qty }] — інші товари в тій самій накладній (кнопка "+")
    amount: "",
    firstName: "",
    lastName: "",
    phone: "",
    cityQuery: "",
    cityRef: "",
    cityName: "",
    weight: "",
    codAmount: "",
    // Власник підтверджує, що клієнт частково/повністю заплатив НАПЕРЕД (поза накладеним
    // платежем) — блокує сабміт, поки "Оціночна вартість" не стане більшою за "Накладений
    // платіж" (submitQuickTtn), і летить у create-ttn, щоб бекенд не сприймав очікувану
    // розбіжність codAmount/amount за помилку (Order.hasPrepay, novaposhta.js).
    hasPrepay: false,
    description: "",
    supplyPick: {},
    ...EMPTY_RECIPIENT_ADDRESS,
  });
  const [quickTtnError, setQuickTtnError] = useState(null);
  const [senderSetupOpen, setSenderSetupOpen] = useState(false);
  const [senderForm, setSenderForm] = useState({ cityQuery: "", cityRef: "", cityName: "", warehouseQuery: "", warehouseRef: "", warehouseDescription: "" });
  const [senderWarehouseType, setSenderWarehouseType] = useState(null);
  // Нова Пошта починає відповідати "Too many requests", якщо стукати в її API на кожен
  // натиснутий символ — тому пошук міста/відділення/вулиці чекає паузу в наборі (400мс),
  // перш ніж реально піти в мережу.
  const npCityDebounceRef = useRef(null);
  const npWarehouseDebounceRef = useRef(null);
  const searchNpCities = (q) => {
    clearTimeout(npCityDebounceRef.current);
    if (!q || q.trim().length < 2) return setNpCityResults([]);
    npCityDebounceRef.current = setTimeout(async () => {
      try {
        setNpCityResults(await api(`/api/novaposhta/cities?q=${encodeURIComponent(q)}`));
      } catch {
        setNpCityResults([]);
      }
    }, 400);
  };

  // cityName — потрібна бекенду лише як запасний варіант: якщо в самому місті не знайшлось
  // ЖОДНОГО відділення (типове для малих сіл, які обслуговує відділення сусіднього міста),
  // бекенд пробує знайти по всій країні відділення, яке в описі згадує саме цей населений
  // пункт. Без цього для таких сіл випадаючий список завжди був порожній, хоч би що вводили.
  const searchNpWarehouses = (cityRef, q, cityName) => {
    clearTimeout(npWarehouseDebounceRef.current);
    if (!cityRef) return setNpWarehouseResults([]);
    npWarehouseDebounceRef.current = setTimeout(async () => {
      try {
        const cityNameParam = cityName ? `&cityName=${encodeURIComponent(cityName)}` : "";
        setNpWarehouseResults(await api(`/api/novaposhta/warehouses?cityRef=${cityRef}&q=${encodeURIComponent(q || "")}${cityNameParam}`));
        setNpWarehouseSearchError(null);
      } catch (e) {
        // Раніше будь-яка помилка (напр. Нова Пошта тимчасово віддає "Too many requests" при
        // частому наборі) тут просто ховалась за порожнім списком — власник бачив те саме, що
        // й при "відділень справді нема", і не міг здогадатись, що треба просто почекати й
        // спробувати ще раз, а не вважати відділення неіснуючим.
        setNpWarehouseResults([]);
        setNpWarehouseSearchError(e.message || t("Не вдалось виконати пошук"));
      }
    }, 400);
  };

  const [chatCategoryTab, setChatCategoryTab] = useState("client");
  const MARKET_CATEGORIES = ["Навушники/AirPods", "Одяг", "Взуття", "Аксесуари", "Інше"];
  const [marketListings, setMarketListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [showNewListing, setShowNewListing] = useState(false);
  const [editingListingId, setEditingListingId] = useState(null);
  // Серверні сповіщення (дзвіночок) — окремо від локальних needsAttention нижче (ті рахуються
  // "на льоту" з поточних даних CRM, ці — реальні події з бекенду: нова ціна від постачальника
  // на Ринку, новий лістинг від того, на кого підписаний, нове замовлення від AI-автопілота).
  const [serverNotifs, setServerNotifs] = useState([]);
  const loadServerNotifs = async () => {
    try {
      setServerNotifs(await api("/api/notifications"));
    } catch {
      // мовчки — дзвіночок не критичний, не хочемо банерити помилку через нього
    }
  };
  useEffect(() => {
    loadServerNotifs();
    const interval = setInterval(loadServerNotifs, 60000);
    return () => clearInterval(interval);
  }, []);
  const [autoReportMode, setAutoReportMode] = useState(business?.autoReportMode || "off");
  const [autoReportNotice, setAutoReportNotice] = useState(null);
  const [detailedStatsPeriod, setDetailedStatsPeriod] = useState("6m");
  const [detailedStats, setDetailedStats] = useState(null);
  const [loadingDetailedStats, setLoadingDetailedStats] = useState(false);

  const [activityLogs, setActivityLogs] = useState([]);
  const [jarvisMessages, setJarvisMessages] = useState([]);
  // Нотатки, які Jarvis може створювати/шукати за проханням власника (create_note/list_notes/
  // delete_note у services/jarvis.js) — тут же можна керувати ними напряму, без чату.
  const [notes, setNotes] = useState([]);
  const [jarvisError, setJarvisError] = useState(null);
  // Реально видаляли лише як "невикористаний" стан у минулому i18n-рефакторі (05.08), але сам
  // сеттер лишився викликаним у loadNpShipments — ReferenceError на КОЖЕН виклик (Uncaught in
  // promise, тихо — компонент не падає, просто npShipments/npArchivedShipments так і не
  // оновлювались). Знайдено живим тестом 2026-08-26 під час перевірки іншої фічі в цій самій
  // вкладці. Дефолт false — не обов'язково десь показувати спінер, головне щоб сам виклик
  // більше не валив невловлений реджект.
  const [npShipmentsLoading, setNpShipmentsLoading] = useState(false);
  const [newListing, setNewListing] = useState({
    name: "",
    category: MARKET_CATEGORIES[0],
    description: "",
    photos: [],
    dropPrice: "",
    suggestedPrice: "",
    qtyAvailable: "",
    stockProductId: "", // якщо обрано — "Кількість у наявності" береться живою зі свого товару (Товари), а не вписується руками
    priceTiers: [{ minQty: "", price: "" }],
  });
 // повнй перегляд одного лістингу (свого чи чужого)
  const [activeConversation, setActiveConversation] = useState(null); // { listingId, otherBusinessId, otherBusinessName }
  const [dealsAsDropper, setDealsAsDropper] = useState([]);
  const [dealsAsSupplier, setDealsAsSupplier] = useState([]);
 // { [dealId]: { rating, comment } }
  const [conversationMessages, setConversationMessages] = useState([]);
  const [messageText, setMessageText] = useState("");

  const loadAll = async () => {
    setError(null);
    const tokens = { products: latest.begin("products"), chats: latest.begin("chats"), orders: latest.begin("orders") };
    // allSettled, а не all: менеджер із частковими дозволами отримає 403 на якийсь
    // із цих запитів (напр. немає доступу до Товарів) — це очікувано, не має ламати
    // завантаження решти розділів, які йому таки доступні.
    const results = await Promise.allSettled([
      api("/api/products"),
      api("/api/chats"),
      // Без period: duePayoutCount/codMismatchCount (нижче) рахуються з ЦЬОГО стану на бейджі
      // "Потребує уваги" незалежно від відкритої вкладки — той самий баг, що й у Нової Пошти:
      // з period=month активна виплата/розбіжність з липня зникала з бейджа 1 серпня.
      api("/api/orders"),
      api("/api/orders/stats?period=month"),
      api("/api/orders?period=week"),
      api("/api/integrations"),
    ]);
    const [productsR, chatsR, ordersR, statsR, weekR, integrationsR] = results;
    if (productsR.status === "fulfilled" && latest.isCurrent("products", tokens.products)) setProducts(productsR.value);
    if (chatsR.status === "fulfilled" && latest.isCurrent("chats", tokens.chats)) setChats(chatsR.value);
    if (ordersR.status === "fulfilled" && latest.isCurrent("orders", tokens.orders)) setOrders(ordersR.value);
    if (statsR.status === "fulfilled") setStats(statsR.value);
    if (weekR.status === "fulfilled") setWeekData(buildWeekChart(weekR.value));
    if (integrationsR.status === "fulfilled") setIntegrations(integrationsR.value);

    // 402 (підписка) не показуємо як звичайний червоний банер помилки — його бере на себе
    // paywall-екран (onSubscriptionRequired нижче), інакше вийшло б дублювання.
    const realError = results.find((r) => r.status === "rejected" && r.reason?.status !== 403 && r.reason?.status !== 402);
    if (realError) setError(realError.reason.message);
    setLoading(false);
  };

  const loadChats = async () => {
    const token = latest.begin("chats");
    try {
      const data = await api("/api/chats");
      if (latest.isCurrent("chats", token)) setChats(data);
    } catch (e) {
      setError(e.message);
    }
  };

  // Який поріг (30/14/5/0) зараз актуальний — чисте похідне значення (useMemo, не
  // useState+useEffect): читає localStorage (які пороги вже позначені побаченими для ЦЬОГО
  // дедлайну) під час рендеру, нічого не пише. Запис відбувається лише в
  // dismissBillingWarning() нижче — реальному user-жесті (закрив попап), не побічним ефектом
  // рендеру.
  const billingWarningThreshold = useMemo(() => {
    if (!BILLING_UI_ENABLED || !billing || billing.blocked || billing.daysLeft == null) return null;
    const deadlineAt = billing.subscriptionActive ? billing.subscriptionRenewsAt : billing.trialEndsAt;
    if (!deadlineAt) return null;
    const thresholds = billing.subscriptionActive ? TRIAL_WARNING_THRESHOLDS_SUBSCRIBED : TRIAL_WARNING_THRESHOLDS_TRIAL;
    let seen = [];
    try {
      seen = JSON.parse(localStorage.getItem(`billingWarnSeen:${deadlineAt}`) || "[]");
    } catch {
      seen = [];
    }
    // Усі пороги, до яких ми вже "докотились" (daysLeft <= поріг) і ще не показані — беремо
    // НАЙТУГІШИЙ (мінімальний) з них: якщо власник не заходив тижнями й одразу побачив
    // daysLeft=3, показуємо одразу найактуальніший "5 днів", а не застарілий "30 днів".
    const candidates = thresholds.filter((th) => billing.daysLeft <= th && !seen.includes(th));
    if (!candidates.length) return null;
    const hit = Math.min(...candidates);
    // Закритий рівно цей попап цієї сесії (до localStorage-запису при наступному завантаженні
    // billing з бекенду) — інакше він блимнув би знову при кожному ре-рендері до наступного
    // reload.
    if (billingWarningDismissed === `${deadlineAt}:${hit}`) return null;
    return hit;
  }, [billing, billingWarningDismissed]);

  const dismissBillingWarning = () => {
    if (!billing || billingWarningThreshold == null) return;
    const deadlineAt = billing.subscriptionActive ? billing.subscriptionRenewsAt : billing.trialEndsAt;
    const thresholds = billing.subscriptionActive ? TRIAL_WARNING_THRESHOLDS_SUBSCRIBED : TRIAL_WARNING_THRESHOLDS_TRIAL;
    const storageKey = `billingWarnSeen:${deadlineAt}`;
    let seen;
    try {
      seen = JSON.parse(localStorage.getItem(storageKey) || "[]");
    } catch {
      seen = [];
    }
    const candidates = thresholds.filter((th) => billing.daysLeft <= th);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...new Set([...seen, ...candidates])]));
    } catch {
      // localStorage недоступний (приватний режим тощо) — попап просто показуватиметься
      // повторно щоразу, не критично.
    }
    setBillingWarningDismissed(`${deadlineAt}:${billingWarningThreshold}`);
  };

  // Текст попапу — окремо для тріалу й для вже оплаченої підписки (там це нагадування про
  // НАСТУПНЕ списання, а не про кінець безкоштовного періоду), і окремо для "0" (останній
  // день — ще доступно сьогодні, але не наступного дня, billing.js daysLeft < 0).
  const billingWarningCopy = (() => {
    if (billingWarningThreshold == null || !billing) return null;
    const price = billing.priceUah;
    if (billing.subscriptionActive) {
      if (billingWarningThreshold === 0) {
        return { title: t("Сьогодні списання за підписку"), body: t("Сьогодні відбудеться автоматичне списання {{price}} грн за підписку Wardrobe CRM.", { price }) };
      }
      return { title: t("Наближається списання за підписку"), body: t("За {{d}} дн. відбудеться автоматичне списання {{price}} грн за підписку Wardrobe CRM.", { d: billingWarningThreshold, price }) };
    }
    if (billingWarningThreshold === 30) {
      return { title: t("Перший місяць — безкоштовно"), body: t("У тебе місяць безкоштовного доступу до Wardrobe CRM без картки. Після цього — {{price}} грн/міс.", { price }) };
    }
    if (billingWarningThreshold === 0) {
      return { title: t("Сьогодні останній день безкоштовного доступу"), body: t("З завтра доступ буде призупинено, поки не підключиш підписку {{price}} грн/міс. Дані нікуди не зникнуть.", { price }) };
    }
    return { title: t("Безкоштовний період закінчується"), body: t("Лишилось {{d}} дн. безкоштовного доступу — підключи підписку {{price}} грн/міс, щоб не втратити доступ.", { d: billingWarningThreshold, price }) };
  })();

  const payForSubscription = async () => {
    setBillingBusy(true);
    setBillingError(null);
    try {
      // Монобанк-еквайринг (2026-09-05, замінив LiqPay) одразу віддає готове посилання на
      // оплату — на відміну від LiqPay тут не треба самим будувати приховану форму з підписом,
      // просто переходимо туди.
      const { checkoutUrl } = await api("/api/billing/checkout", { method: "POST" });
      window.location.href = checkoutUrl;
    } catch (e) {
      setBillingError(e.message);
      setBillingBusy(false);
    }
  };

  // Відкриває модалку "Імпортувати з платформ" — та сама кнопка й той самий стан в Товарах і
  // на Ринку (де раніше цієї функції не було зовсім), тож звідки не тисни — потрапляєш в одне
  // й те саме вікно.
  const openPlatformImportPicker = () => {
    setShowPlatformImport(true);
    setPlatformImportResult(null);
    setPlatformImportApplyResult(null);
    setPlatformImportLinkError(null);
  };
  // --- Товари → опт-сходинки (wholesaleTiers) ---------------------------------------

  // --- Товари → фото (лише для розпізнавання, не показується в звичайному інтерфейсі) ---

  // Капає найдовшу сторону до 800px і віддає JPEG-Blob (не base64/dataURL — тут вантажимо
  // multipart/form-data напряму, тож Blob можна класти у FormData без +33% роздування, яке
  // дає base64-кодування).
  const downscaleImageToBlob = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 800;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))), "image/jpeg", 0.82);
        };
        img.onerror = () => reject(new Error("image load failed"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("file read failed"));
      reader.readAsDataURL(file);
    });

  // api() завжди ставить Content-Type: application/json і завжди чекає JSON-відповідь —
  // не годиться ні для multipart-аплоаду (браузер сам мусить виставити boundary), ні для
  // читання сирих байтів фото, тож тут навмисно raw fetch() з тим самим authHeaders().
  const uploadProductPhoto = async (id, file) => {
    if (!file) return;
    try {
      const blob = await downscaleImageToBlob(file);
      const formData = new FormData();
      formData.append("photo", blob, "photo.jpg");
      const res = await fetch(`${API_BASE}/api/products/${id}/photo`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || t("Помилка запиту {{path}}: {{status}}", { path: `/api/products/${id}/photo`, status: res.status }));
      }
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, hasPhoto: true } : p)));
      // "Замінити" всередині вже відкритої модалки перегляду — одразу підвантажити нове фото
      // замість старого, а не лише виставити прапорець.
      if (productPhotoModal?.id === id) {
        await loadProductPhotoModal(id, productPhotoModal.name);
      }
    } catch (e) {
      setError(e.message);
    }
  };

  // Відкриває модалку перегляду й тягне самі байти окремим GET (список товарів віддає лише
  // hasPhoto:boolean — без цього фото ніде в звичайному інтерфейсі не рендериться, як і
  // вимагалось). object URL з попереднього відкриття/заміни звільняється, щоб не текла пам'ять.
  const loadProductPhotoModal = async (id, name) => {
    const token = ++productPhotoLoadToken.current;
    setProductPhotoModal((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return { id, name, url: null, loading: true };
    });
    try {
      const res = await fetch(`${API_BASE}/api/products/${id}/photo`, { headers: authHeaders() });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || t("Помилка запиту {{path}}: {{status}}", { path: `/api/products/${id}/photo`, status: res.status }));
      }
      const blob = await res.blob();
      // Не найновіший запит (перегляд відкрили, а потім, ще до відповіді, тиснули
      // "Замінити" — обидва — GET того самого id, тож саму лише перевірку id тут
      // недостатньо, потрібен окремий лічильник версій) — звільняємо щойно створений URL
      // одразу, а не застосовуємо його, інакше застаріла відповідь могла б переписати
      // свіжозамінене фото в стані й водночас "загубити" (не звільнити) URL свіжішої відповіді.
      if (token !== productPhotoLoadToken.current) return; // блоб просто не використовуємо — URL для нього ще не створювався
      setProductPhotoModal((prev) => {
        // Модалку вже закрили (або відкрили інший товар), поки фото вантажилось — не
        // створюємо object URL, який тоді нікому було б звільнити (URL.revokeObjectURL
        // викликається лише при закритті/заміні, а посилання на цей URL уже ніде не буде).
        if (!prev || prev.id !== id) return prev;
        return { ...prev, url: URL.createObjectURL(blob), loading: false };
      });
    } catch (e) {
      if (token !== productPhotoLoadToken.current) return; // застаріла помилка — новіший запит уже в польоті
      setError(e.message);
      setProductPhotoModal((prev) => (prev && prev.id === id ? { ...prev, loading: false } : prev));
    }
  };

  const handleProductPhotoInputChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // щоб можна було вибрати той самий файл повторно
    const id = productPhotoTargetId.current;
    if (file && id) uploadProductPhoto(id, file);
  };

  // --- Товари → "Матеріали/подарунки" (SupplyItem), окремо від основного каталогу ---
  const loadSupplyItems = async () => {
    try {
      setSupplyItems(await api("/api/supply-items"));
    } catch (e) {
      setError(e.message);
    }
  };
  // --- Товари → аналіз перезамовлення ---
  const loadReorderAnalysis = async () => {
    try {
      setReorderAnalysis(await api("/api/products/reorder-analysis"));
    } catch {
      setReorderAnalysis(null);
    }
  };

  const updateChatTag = async (id, tag) => {
    // aiNote стосується попереднього тегу — лишати його б показувало поруч із щойно
    // обраним тегом висновок про зовсім інший тег (бекенд теж скидає його, тут — щоб
    // не блимнув застарілий напис до відповіді сервера).
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, tag, aiNote: null, aiMismatch: false } : c)));
    try {
      await api(`/api/chats/${id}/tag`, { method: "PATCH", body: JSON.stringify({ tag }) });
    } catch (e) {
      // Сервер не зберіг — перечитуємо чати, щоб на екрані не лишився тег, якого в базі нема.
      setError(e.message);
      await loadChats();
    }
  };

  const loadMarketplace = async () => {
    try {
      const [others, mine, convos, asDropper, asSupplier, following] = await Promise.all([
        api("/api/marketplace"),
        api("/api/marketplace/mine"),
        api("/api/marketplace/meta/conversations"),
        api("/api/marketplace/deals?role=dropper"),
        api("/api/marketplace/deals?role=supplier"),
        api("/api/marketplace/meta/following"),
      ]);
      setMarketListings(others);
      setMyListings(mine);
      setConversations(convos);
      setDealsAsDropper(asDropper);
      setDealsAsSupplier(asSupplier);
      setFollowingIds(new Set(following));
    } catch (e) {
      setError(e.message);
    }
  };

  const [followingIds, setFollowingIds] = useState(new Set());
  useEffect(() => {
    // На "chats" теж треба — там у "Дропери / Співпраця" показуємо переписки з ринку по угодах.
    if (tab === "market" || tab === "chats") loadMarketplace();
  }, [tab]);

  useEffect(() => {
    if (tab !== "products") return;
    if (business?.reorderAnalysisEnabled) loadReorderAnalysis();
  }, [tab]);

  useEffect(() => {
    if (tab === "jarvis") loadNotes();
  }, [tab]);

  // Тихо — не показуємо помилку, якщо не вдалось (напр. немає мережі при виході):
  // очищення чату не має блокувати сам вихід із CRM.
  const clearJarvisChat = async ({ silent } = {}) => {
    try {
      await api("/api/jarvis/messages", { method: "DELETE" });
      setJarvisMessages([]);
    } catch (e) {
      if (!silent) setJarvisError(e.message);
    }
  };

  const loadNotes = async () => {
    try {
      setNotes(await api("/api/notes"));
    } catch (e) {
      setError(e.message);
    }
  };
  // Бекенд сам підтягує тег чату під реальний статус накладної (Відправлено/Оплачено/Відмова)
  // під час своєї періодичної синхронізації з Новою Поштою — це опитування підхоплює той
  // оновлений тег у списку чатів, поки власник саме на цій вкладці, без ручного перезавантаження.
  useEffect(() => {
    if (tab !== "chats") return;
    const interval = setInterval(loadChats, 60000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // --- Детальна статистика ---
  const loadDetailedStats = async (period) => {
    setLoadingDetailedStats(true);
    try {
      const res = await api(`/api/stats/detailed?period=${period}`);
      setDetailedStats(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingDetailedStats(false);
    }
  };
  // Окремий useEffect (не всередині loadAll()) — вкладка опційна (тумблер) і не повинна
  // вантажити зайвий запит на кожен логін; перезавантажує дані і при зміні періоду, поки
  // вкладка активна. Розміщений після оголошення loadDetailedStats (а не поруч з іншими
  // useEffect на [tab] вище) — інакше eslint (react-hooks/immutability) лається на виклик
  // функції до її оголошення в тілі компонента. Той самий "виклик async-лоадера, що ставить
  // setState, з useEffect" патерн, що вже і в loadTransactions/loadMembers/loadActivityLog
  // вище (react-hooks/set-state-in-effect там теж не проходить чисто) — без переписування
  // всієї моделі завантаження даних тут інакше не буває.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (tab === "detailedstats" && !isMember) loadDetailedStats(detailedStatsPeriod);
  }, [tab, detailedStatsPeriod, isMember]);

  // --- Безпека: журнал дій ---
  const loadActivityLog = async (limit) => {
    try {
      const res = await api(`/api/security/activity-log${limit ? `?limit=${limit}` : ""}`);
      setActivityLogs(res.logs || []);
    } catch (e) {
      setError(e.message);
    }
  };
  // --- Звіт по лідах (Налаштування) ---

  const emptyNewListing = () => ({
    name: "",
    category: MARKET_CATEGORIES[0],
    description: "",
    photos: [],
    dropPrice: "",
    suggestedPrice: "",
    qtyAvailable: "",
    priceTiers: [{ minQty: "", price: "" }],
  });

  const openConversation = async (listingId, otherBusinessId, otherBusinessName) => {
    setActiveConversation({ listingId, otherBusinessId, otherBusinessName });
    try {
      const msgs = await api(`/api/marketplace/${listingId}/messages`);
      setConversationMessages(msgs);
    } catch (e) {
      setError(e.message);
    }
  };

  const sendMarketplaceMessage = () =>
    runLocked("marketMessage", async () => {
      if (!messageText.trim() || !activeConversation) return;
      try {
        await api(`/api/marketplace/${activeConversation.listingId}/messages`, {
          method: "POST",
          body: JSON.stringify({ text: messageText, toBusinessId: activeConversation.otherBusinessId }),
        });
        setMessageText("");
        const msgs = await api(`/api/marketplace/${activeConversation.listingId}/messages`);
        setConversationMessages(msgs);
        await loadMarketplace();
      } catch (e) {
        setError(e.message);
      }
    });

  const connectedTypes = new Set(integrations.filter((i) => i.connected).map((i) => i.type));
  const monthLabel = new Date().toLocaleDateString(LOCALE_BY_LANG[lang], { month: "long", year: "numeric" });

  const jarvisDomain = useJarvisDomain({
    askConfirm, business, connectedTypes, jarvisMessages, runLocked, setError, setJarvisError, setJarvisMessages,
    setNotes, t, tab,
  });

  const marketDomain = useMarketDomain({
    editingListingId, emptyNewListing, followingIds, loadAll, loadMarketplace, marketListings, myListings,
    newListing, runLocked, setEditingListingId, setError, setFollowingIds, setNewListing, setShowNewListing,
    showNotice, t,
  });

  const integrationsDomain = useIntegrationsDomain({
    loadAll, senderForm, setAutoReportMode, setAutoReportNotice, setBilling, setError, setSenderSetupOpen, t,
  });

  const novaPoshtaDomain = useNovaPoshtaDomain({
    askConfirm, EMPTY_RECIPIENT_ADDRESS, isMember, lang, latest, loadAll, loadSupplyItems, orders, products,
    quickTtnChatId, quickTtnForm, runLocked, serialWrite, setError, setNpCityResults, setNpShipmentsLoading,
    setNpStreetResults, setNpWarehouseResults, setOrders, setQuickTtnChatId, setQuickTtnError, setQuickTtnForm,
    setShowQuickTtnForm, supplyItems, t, tab, updateChatTag,
  });

  const chatsDomain = useChatsDomain({
    activeConversation, askConfirm, business, chats, EMPTY_RECIPIENT_ADDRESS, latest, loadAll, loadChats,
    loadMarketplace, loadSupplyItems, onBusinessUpdate, products, runLocked, serialWrite, setActiveConversation,
    setChats, setError, setNpCityResults, setNpStreetResults, setNpWarehouseResults, setQuickTtnChatId,
    setQuickTtnError, setQuickTtnForm, setShowQuickTtnForm, setTab, supplyItems, t,
  });

  const productsDomain = useProductsDomain({
    askConfirm, business, connectedTypes, emptyNewListing, latest, loadAll, loadSupplyItems, onBusinessUpdate,
    platformImportResult, productPhotoInputRef, productPhotoTargetId, products, reorderAnalysis, runLocked,
    serialWrite, setEditingListingId, setError, setNewListing, setPlatformImportApplyResult,
    setPlatformImportLinkError, setPlatformImportResult, setProductPhotoModal, setProducts, setShowNewListing,
    setShowPlatformImport, setSupplyItems, setTab, setWholesaleTiersModal, showNotice, supplyItems, t, tab,
    wholesaleTiersModal,
  });

  const settingsDomain = useSettingsDomain({
    askConfirm, business, connectedTypes, isMember, lang, loadActivityLog, loadAll, member, onBusinessUpdate,
    onSwitchBusiness, setAutoReportMode, setAutoReportNotice, setError, setLang, t, tab,
  });

  const guestDomain = useGuestDomain({
    business, dismissBillingWarning, isGuestBusiness, onBusinessUpdate, setGuestModalOpen, setGuestTelegramLinkUrl,
  });

  const shellDomain = useShellDomain({
    business, isElectron, isMember, isStandalone, member, orders, products, setChatCategoryTab,
    setInstallBannerDismissed, setServerNotifs, setTab, setWasStandaloneOnFullscreenEnter, t,
  });

  const shippingDomain = useShippingDomain({
    loadAll, products, runLocked, t, updateChatTag,
  });

  return (
    <div className={isElectron ? "app is-electron" : "app"}>
      <style>{dashboardCss}</style>

      {BILLING_UI_ENABLED && billing?.blocked && (
        <BillingPaywall
          billing={billing} billingBusy={billingBusy} billingError={billingError}
          payForSubscription={payForSubscription} t={t}
        />
      )}

      {/* Каскад попапів-попереджень (30/14/5/останній день) — на відміну від блокуючого
          екрана вище (доступ реально перекрито), тут доступ ще є: попап можна відразу
          закрити (X або клік по фону), просто щоб не пропустити наближення оплати. */}
      {/* Маленька закривана панелька в правому верхньому куті (власник 2026-09-14: замінює
          колишній блокуючий попап на весь екран — той самий "install-banner" стиль/токени
          (var(--panel)/var(--border)), просто інше розташування й з хрестиком, бо на відміну
          від нього тут потрібне закриття). Без затемнення фону — нічого не блокує, решта CRM
          лишається клікабельною позаду. */}
      {BILLING_UI_ENABLED && billingWarningCopy && (
        <BillingWarningModal
          billing={billing} billingBusy={billingBusy} billingError={billingError}
          billingWarningCopy={billingWarningCopy} billingWarningThreshold={billingWarningThreshold}
          dismissBillingWarning={dismissBillingWarning} payForSubscription={payForSubscription} t={t}
        />
      )}

      {/* Гостьовий акаунт (2026-09-13) — крок підтвердження Telegram ПІСЛЯ успішного
          "закріплення" (той самий бот-механізм, що й TelegramConfirmScreen на звичайній
          реєстрації) перекриває ввесь Dashboard, поки власник не натисне Start у боті. */}
      {isGuestBusiness && guestTelegramLinkUrl && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000 }}>
          <TelegramConfirmScreen
            telegramLinkUrl={guestTelegramLinkUrl}
            onContinue={() => {
              setGuestTelegramLinkUrl(null);
              setGuestModalOpen(false);
            }}
          />
        </div>
      )}

      {/* !billingWarningCopy — не накладати на попап "перший місяць безкоштовно" (той самий
          момент: щойно заведений гостьовий бізнес одразу отримує trialEndsAt). Наступна
          спроба таймера (GUEST_NAG_REPEAT_MS) підхопить, коли той попап уже закриють. */}
      {isGuestBusiness && !guestTelegramLinkUrl && !billingWarningCopy && guestModalOpen && (
        <GuestRegisterModal
         {...guestDomain}
         onRequestLogin={onRequestLogin}
          t={t}
        />
      )}

      {/* Персистентний банер під сайдбаром — навмисно БЕЗ хреста (єдиний спосіб прибрати —
          таки зареєструватись), той самий install-banner вигляд, що й у банера встановлення
          застосунку нижче, просто інший привід. */}
      {isGuestBusiness && !guestTelegramLinkUrl && (
        <GuestBanner
         {...guestDomain}
         t={t}
        />
      )}

      <TitleBar
        {...shellDomain}
        isElectron={isElectron} isStandalone={isStandalone}
        mobileNavOpen={mobileNavOpen} setMobileNavOpen={setMobileNavOpen} t={t}
        webFullscreen={webFullscreen}
      />

      {!isElectron && mobileNavOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}

      {/* Гостьовий банер нижче — той самий fixed-bottom .install-banner вигляд, тож обидва
          одночасно накладались б одне на одне (перевірено живо). Гостю спершу треба закріпити
          акаунт — пропозиція встановити застосунок актуальна вже ПІСЛЯ цього. */}
      {!isElectron && !installedContext && !installBannerDismissed && !isGuestBusiness && (
        <InstallBanner
         {...shellDomain}
         setInstallModalOpen={setInstallModalOpen} t={t}
        />
      )}

      {/* ---------------- SIDEBAR ---------------- */}
      <Sidebar
        {...shellDomain}
        askConfirm={askConfirm} business={business} clearJarvisChat={clearJarvisChat}
        connectedTypes={connectedTypes} installedContext={installedContext}
        isElectron={isElectron} isMember={isMember}
        mobileNavOpen={mobileNavOpen}
        onLogout={onLogout} serverNotifs={serverNotifs}
        setInstallModalOpen={setInstallModalOpen} setTab={setTab} t={t} tab={tab}
      />

      {/* ---------------- MAIN ---------------- */}
      <div className="main">
        {BILLING_UI_ENABLED && billing && !billing.subscriptionActive && !billing.blocked && billing.daysLeft != null && billing.daysLeft <= 7 && !billingBannerDismissed && (
          <div
            className="panel"
            style={{
              borderColor: "var(--amber)", fontSize: 12.5, marginBottom: 12,
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap",
            }}
          >
            <span>
              {billing.daysLeft > 0
                ? t("Безкоштовний період закінчується через {{d}} дн. — підключи підписку {{price}} грн/міс, щоб не втратити доступ.", { d: billing.daysLeft, price: billing.priceUah })
                : t("Безкоштовний період закінчився сьогодні.")}
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div
                className="nav-item"
                style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: billingBusy ? 0.5 : 1, pointerEvents: billingBusy ? "none" : "auto" }}
                onClick={payForSubscription}
              >
                {billingBusy ? t("Переходжу до оплати…") : t("Оплатити")}
              </div>
              <button className="icon-btn" title={t("Приховати")} onClick={() => setBillingBannerDismissed(true)}>
                <X size={12} />
              </button>
            </div>
          </div>
        )}
        {error && (
          // Показуємо саме текст помилки. Раніше будь-яка помилка (навіть "Товар не знайдено")
          // обгорталась у "Не вдалось звʼязатись із сервером… бекенд запущено на localhost:4000" —
          // клієнт на сайті бачив пораду про localhost на звичайну помилку валідації. Справжній
          // обрив зв'язку тепер має власний зрозумілий текст (lib/api.js). Банер липне до верху
          // (видно й на проскроленій сторінці) і закривається хрестиком.
          <div className="panel error-banner" role="alert">
            <span style={{ flex: 1, minWidth: 0 }}>{error}</span>
            <button className="icon-btn" title={t("Закрити")} onClick={() => setError(null)}>
              <X size={13} />
            </button>
          </div>
        )}

        <ErrorBoundary key={tab} t={t}>
        {tab === "overview" && (
          <OverviewTab
            chats={chats} loading={loading} monthLabel={monthLabel} stats={stats} t={t} weekData={weekData}
          />
        )}

        {tab === "chats" && (
          <ChatsTab
            {...shippingDomain}
            {...chatsDomain}
            activeConversation={activeConversation}
            askConfirm={askConfirm}
            business={business} busyStyle={busyStyle}
            chatCategoryTab={chatCategoryTab}
            chats={chats}
            connectedTypes={connectedTypes} conversationMessages={conversationMessages} conversations={conversations}
            dealsAsDropper={dealsAsDropper} dealsAsSupplier={dealsAsSupplier}
            lang={lang}
            messageText={messageText} openConversation={openConversation}
            orders={orders}
            products={products}
            sendMarketplaceMessage={sendMarketplaceMessage}
            setActiveConversation={setActiveConversation}
            setChatCategoryTab={setChatCategoryTab}
            setMessageText={setMessageText}
            t={t}
            updateChatTag={updateChatTag}
          />
        )}

        {tab === "products" && (
          <ProductsTab
           {...productsDomain}
            isMember={isMember}
           business={business} busyStyle={busyStyle}
            connectedTypes={connectedTypes}
            loadProductPhotoModal={loadProductPhotoModal}
            openPlatformImportPicker={openPlatformImportPicker}
            products={products}
            reorderAnalysis={reorderAnalysis}
            setCatalogSyncOpen={setCatalogSyncOpen}
            setShowImportProducts={setShowImportProducts}
            showImportProducts={showImportProducts}
            supplyItems={supplyItems}
            t={t}
          />
        )}

        {tab === "novaposhta" && (
          <NovaPoshtaTab
            {...shippingDomain}
            {...novaPoshtaDomain}
            askConfirm={askConfirm} business={business} busyStyle={busyStyle}
            connectedTypes={connectedTypes}
            EMPTY_RECIPIENT_ADDRESS={EMPTY_RECIPIENT_ADDRESS} lang={lang}
            loadSupplyItems={loadSupplyItems}
            npCityResults={npCityResults}
            npStreetResults={npStreetResults} npWarehouseResults={npWarehouseResults}
            npWarehouseSearchError={npWarehouseSearchError} orders={orders}
            products={products}
            quickTtnError={quickTtnError} quickTtnForm={quickTtnForm}
            searchNpCities={searchNpCities} searchNpWarehouses={searchNpWarehouses}
            setNpCityResults={setNpCityResults}
            setNpStreetResults={setNpStreetResults} setNpWarehouseResults={setNpWarehouseResults}
            setQuickTtnChatId={setQuickTtnChatId} setQuickTtnError={setQuickTtnError}
            setQuickTtnForm={setQuickTtnForm} setShowQuickTtnForm={setShowQuickTtnForm}
            showQuickTtnForm={showQuickTtnForm}
            supplyItems={supplyItems} t={t}
          />
        )}

        {tab === "integrations" && (
          <IntegrationsTab
           {...integrationsDomain}
           connectedTypes={connectedTypes}
            integrations={integrations}
            npCityResults={npCityResults}
            npWarehouseResults={npWarehouseResults} npWarehouseSearchError={npWarehouseSearchError}
            searchNpCities={searchNpCities}
            searchNpWarehouses={searchNpWarehouses} senderForm={senderForm} senderSetupOpen={senderSetupOpen}
            senderWarehouseType={senderWarehouseType}
            setNpCityResults={setNpCityResults}
            setNpWarehouseResults={setNpWarehouseResults} setSenderForm={setSenderForm}
            setSenderSetupOpen={setSenderSetupOpen} setSenderWarehouseType={setSenderWarehouseType}
            t={t}
          />
        )}

        {tab === "market" && (
          <MarketTab
            {...marketDomain}
            activeConversation={activeConversation}
            askConfirm={askConfirm} business={business} busyStyle={busyStyle}
            conversationMessages={conversationMessages} conversations={conversations}
            dealsAsDropper={dealsAsDropper} dealsAsSupplier={dealsAsSupplier}
            editingListingId={editingListingId} emptyNewListing={emptyNewListing}
            followingIds={followingIds}
            MARKET_CATEGORIES={MARKET_CATEGORIES} marketListings={marketListings}
            messageText={messageText}
            newListing={newListing} openConversation={openConversation}
            openPlatformImportPicker={openPlatformImportPicker} products={products}
            sendMarketplaceMessage={sendMarketplaceMessage}
            setActiveConversation={setActiveConversation} setEditingListingId={setEditingListingId}
            setMessageText={setMessageText}
            setNewListing={setNewListing}
            setShowNewListing={setShowNewListing}
            showNewListing={showNewListing} t={t}
          />
        )}

        {tab === "finance" && (
          <FinanceTab
            business={business}
            stats={stats}
            products={products}
            chats={chats}
            supplyItems={supplyItems}
            loadSupplyItems={loadSupplyItems}
            loadAll={loadAll}
            setError={setError}
            askConfirm={askConfirm}
          />
        )}

        {tab === "jarvis" && (
          <JarvisTab
            {...jarvisDomain}
            askConfirm={askConfirm} clearJarvisChat={clearJarvisChat}
            connectedTypes={connectedTypes}
            jarvisError={jarvisError}
            jarvisMessages={jarvisMessages}
            lang={lang}
            notes={notes}
            t={t}
          />
        )}

        {tab === "activitylog" && (
          <ActivityLogTab
            activityLogs={activityLogs} lang={lang} loadActivityLog={loadActivityLog} t={t}
          />
        )}

        {tab === "detailedstats" && (
          <DetailedStatsTab
            detailedStats={detailedStats} detailedStatsPeriod={detailedStatsPeriod}
            loadingDetailedStats={loadingDetailedStats} setDetailedStatsPeriod={setDetailedStatsPeriod} t={t}
          />
        )}

        {tab === "settings" && (
          <SettingsTab
           {...settingsDomain}
           askConfirm={askConfirm}
            autoReportMode={autoReportMode} autoReportNotice={autoReportNotice}
            billing={billing}
            billingBusy={billingBusy} billingError={billingError} business={business}
            clearJarvisChat={clearJarvisChat}
            connectedTypes={connectedTypes}
            integrations={integrations}
            isMember={isMember}
            lang={lang}
            onLogout={onLogout}
            payForSubscription={payForSubscription}
            setNpCityResults={setNpCityResults} setNpWarehouseResults={setNpWarehouseResults}
            setSenderForm={setSenderForm} setSenderSetupOpen={setSenderSetupOpen}
            setSenderWarehouseType={setSenderWarehouseType}
            setShowImportProducts={setShowImportProducts} setTab={setTab}
            t={t}
          />
        )}
        </ErrorBoundary>
      </div>

      {catalogSyncOpen && (
        <CatalogSyncModal
          api={api}
          connectedTypes={connectedTypes}
          onClose={() => setCatalogSyncOpen(false)}
          onChanged={loadAll}
        />
      )}

      {showPlatformImport && (
        <PlatformImportModal
         {...productsDomain}
         connectedTypes={connectedTypes}
          platformImportApplyResult={platformImportApplyResult}
          platformImportLinkError={platformImportLinkError}
          platformImportResult={platformImportResult}
          t={t}
        />
      )}

      {/* Один прихований input на всю таблицю Товарів — і для першого завантаження фото
          (кнопка "+" в рядку), і для "Замінити" в модалці перегляду нижче. */}
      <input
        ref={productPhotoInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleProductPhotoInputChange}
      />

      {/* Модалка перегляду/заміни/видалення фото товару. Саме фото НІКОЛИ не рендериться в
          звичайному інтерфейсі (таблиці/картці товару) — вимога власника: воно лише для
          розпізнавання при імпорті з платформ і надалі в чаті, тож єдине місце, де його
          взагалі видно, — тут, і тільки після свідомого кліку на "Переглянути фото". */}
      {productPhotoModal && (
        <ProductPhotoModal
         {...productsDomain}
         productPhotoModal={productPhotoModal} t={t}
        />
      )}

      {wholesaleTiersModal && (
        <WholesaleTiersModal
         {...productsDomain}
         setWholesaleTiersModal={setWholesaleTiersModal} t={t}
          wholesaleTiersModal={wholesaleTiersModal}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog
          confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} t={t}
        />
      )}

      {/* Заміна window.alert() — той самий "в стилі сайту" підхід, що й confirmDialog вище і
          installModalOpen нижче: нативний браузерний alert() показує чужорідне системне вікно
          з написом "На сайті X повідомляється", яке нічим не відрізняється від фішинг-попапу. */}
      {noticeDialog && (
        <NoticeDialog
          noticeDialog={noticeDialog} setNoticeDialog={setNoticeDialog}
        />
      )}

      {/* Модалка встановлення — в стилі сайту, а не системний диалог, що вилазить сам по
          собі. Нативний install-prompt браузера (installPromptEvent.prompt()) викликається
          лише кнопкою "Встановити" тут, тобто завжди як прямий наслідок свідомого кліку. */}
      {installModalOpen && (
        <InstallModal
          {...shellDomain}
          setInstallModalOpen={setInstallModalOpen} t={t}
        />
      )}

      {contextMenu && (
        <ContextMenu
          {...shellDomain}
          contextMenu={contextMenu}
          setContextMenu={setContextMenu} t={t}
        />
      )}
    </div>
  );
}
