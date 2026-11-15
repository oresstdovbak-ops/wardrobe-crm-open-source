import { useEffect, useState } from "react";
import { api, onSubscriptionRequired } from "../lib/api.js";
import { BILLING_UI_ENABLED } from "../lib/config.js";

// Стан і дії домену, якими користується лише IntegrationsTab. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useIntegrationsDomain({
  loadAll, senderForm, setAutoReportMode, setAutoReportNotice, setBilling, setError, setSenderSetupOpen, t,
}) {
  const [instagramNotice, setInstagramNotice] = useState(null);
  const [olxNotice, setOlxNotice] = useState(null);

  // Мультиакаунт OLX (веб/PWA): двокроковий гід — "1. Увійти в OLX" (відкриває сам сайт
  // olx.ua в новій вкладці) і "2. Підключити цей акаунт" (підхоплює той акаунт, що зараз
  // залогінений у браузері). Обидві кнопки активні одразу — якщо потрібний акаунт OLX вже
  // залогінений раніше, власник тисне одразу крок 2, без зайвого проміжного кліку.
  const [igSyncing, setIgSyncing] = useState(false);
  const [igSyncNotice, setIgSyncNotice] = useState(null);

  // Токен-форма для каналів, які підключаються одним ключем/токеном (Telegram, Prom) —
  // тримає, яку картку зараз розгорнуто, і чернетку введеного значення до натискання "Підключити".
  const [tokenFormOpenType, setTokenFormOpenType] = useState(null);
  const [tokenFormValue, setTokenFormValue] = useState("");

  // Власна назва акаунту (мультиакаунт: Prom/Rozetka/Kasta/Епіцентр не мають зручного публічного
  // імені, як username в Instagram чи @бот в Telegram, — власник підписує сам, щоб відрізняти
  // кілька кабінетів у списку). Необов'язкове — бекенд сам підставить фолбек (routes/integrations.js
  // accountLabel), якщо лишити порожнім.
  const [tokenFormLabel, setTokenFormLabel] = useState("");

  // Список акаунтів мультиакаунтного типу (OLX/Instagram/Telegram/Prom/Rozetka/Kasta/Епіцентр)
  // — згорнутий за замовчуванням (Set типів, для яких зараз розгорнуто), щоб рядок "Інтеграції"
  // не розтягувався на весь екран, коли підключено кілька акаунтів одразу. Розгортає/згортає
  // кнопка-шеврон біля лічильника "Підключено акаунтів: N".
  const [expandedAccountTypes, setExpandedAccountTypes] = useState(() => new Set());
  const toggleAccountsExpanded = (type) => {
    setExpandedAccountTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  // Чернетка для каналів із ДВОМА полями підключення (Checkbox) —
  // { [fieldKey]: value }, окремо від tokenFormValue вище, щоб не чіпати однопольовий шлях.
  const [multiTokenFormValues, setMultiTokenFormValues] = useState({});
  const [tokenFormError, setTokenFormError] = useState(null);
  const [tokenFormBusy, setTokenFormBusy] = useState(false);

  // Інтеграція "Сайт" (піксель/вебхук на сайті партнера) — окрема панель з піксель-скриптом,
  // вебхук-URL, трьома незалежними перемикачами (замовлення/чати/аналітика) і міні-статистикою
  // відвідувань, коли аналітику ввімкнено.
  const [websitePanelOpen, setWebsitePanelOpen] = useState(false);
  const [websiteConnecting, setWebsiteConnecting] = useState(false);
  const [websiteSavingSetting, setWebsiteSavingSetting] = useState(null);

 // яке саме поле зараз зберігається
  const [websiteCopyNotice, setWebsiteCopyNotice] = useState(null);
  const [websiteAnalytics, setWebsiteAnalytics] = useState(null);
  const [websiteAnalyticsLoading, setWebsiteAnalyticsLoading] = useState(false);

  // AdsAI (окремий продукт — Fable 5 сам веде рекламу в Meta/TikTok/Google) — те саме
  // "один клік без форми, ключ генерує бекенд", що й website вище, тому окрема панель, а не
  // новий копі-хендлер: copyWebsiteSnippet/websiteCopyNotice нижче перевикористовуються як є.
  const [adsaiPanelOpen, setAdsaiPanelOpen] = useState(false);
  const [adsaiConnecting, setAdsaiConnecting] = useState(false);

  const saveSenderAddress = async () => {
    if (!senderForm.cityRef || !senderForm.warehouseRef) return;
    try {
      await api("/api/novaposhta/sender-address", {
        method: "PATCH",
        body: JSON.stringify({
          cityRef: senderForm.cityRef,
          cityName: senderForm.cityName,
          warehouseRef: senderForm.warehouseRef,
          warehouseDescription: senderForm.warehouseDescription,
        }),
      });
      setSenderSetupOpen(false);
      await loadAll();
    } catch (e) {
      setError(e.message);
    }
  };

  const loadBillingStatus = async () => {
    try {
      setBilling(await api("/api/billing/status"));
    } catch {
      // billing.js сам ніколи не гейтиться — якщо цей запит упав, це технічна помилка
      // (мережа/бекенд), не привід зациклити на paywall-екрані; тихо пропускаємо.
    }
  };

  useEffect(() => {
    // Слухач 402 з api() — може прилетіти з БУДЬ-якого запиту в застосунку, не лише звідси.
    const offSubscriptionRequired = BILLING_UI_ENABLED ? onSubscriptionRequired(() => loadBillingStatus()) : null;
    if (BILLING_UI_ENABLED) loadBillingStatus();
    // ШІ-підказки під чатами (aiNote) — сесійна річ: показують результат останньої перевірки,
    // поки CRM відкрита. Раніше чистились лише при старті бекенд-ПРОЦЕСУ (index.js) — на
    // десктопі це збігається зі стартом застосунку (Electron перезапускає й бекенд), але на
    // проді (Render) бекенд не перезапускається, коли власник просто закриває й відкриває
    // PWA/сайт. Тому чистимо тут — рівно раз при старті цієї сесії застосунку (порожній масив
    // залежностей нижче), той самий момент, що власник і має на увазі під "перезапустив CRM".
    // Чекаємо завершення ПЕРЕД loadAll(), інакше є шанс, що чати підтягнуться ще зі старими
    // підказками до наступного їх оновлення.
    (async () => {
      try {
        await api("/api/chats/clear-stale-ai-notes", { method: "POST" });
      } catch {
        // Не критично — найгірше, застаріла підказка лишиться видимою до наступної реальної
        // зміни тегу чи ручної перевірки.
      }
      loadAll();
    })();
    const params = new URLSearchParams(window.location.search);
    const status = params.get("instagram");
    if (status) {
      setInstagramNotice(status);
      window.history.replaceState({}, "", window.location.pathname);
    }
    const olxStatus = params.get("olx");
    if (olxStatus) {
      setOlxNotice(olxStatus);
      window.history.replaceState({}, "", window.location.pathname);
    }
    // Веб-версія (без Electron) — і перше підключення, і підключення ДОДАТКОВОГО акаунту через
    // проміжну сторінку бекенду (/olx/pre-logout, connectOlx нижче) — досі йдуть через
    // query-параметр вище, той самий window, де відкрита CRM, редиректиться назад через
    // ?olx=connected. У desktop-застосунку OAuth-логін відкривається в ОКРЕМОМУ Electron-вікні з чистою сесією
    // (electron/main.cjs, мультиакаунт — щоб не переавторизовувати мовчки вже залогінений
    // акаунт), тож результат звідти приходить не через query-параметр/postMessage, а через
    // IPC-подію, коли те тимчасове вікно логіну закрилось.
    const offOlxDone = window.oauthTools?.onOlxDone(() => {
      setOlxNotice("connected");
      loadAll();
    });
    const googleStatus = params.get("google");
    if (googleStatus) {
      setAutoReportNotice(googleStatus === "connected" ? t("Google Sheets підключено.") : t("Не вдалось підключити Google Sheets."));
      if (googleStatus === "connected") setAutoReportMode("sheets");
      window.history.replaceState({}, "", window.location.pathname);
    }
    // redirectUrl монобанку після оплати — сам платіж підтверджується вебхуком (асинхронно, за
    // кілька секунд), тут лише перезапитуємо статус і показуємо нотіс, не довіряючи query-параметру.
    const billingParam = params.get("billing");
    if (BILLING_UI_ENABLED && billingParam === "success") {
      window.history.replaceState({}, "", window.location.pathname);
      setTimeout(loadBillingStatus, 3000);
    }
    return () => {
      offSubscriptionRequired?.();
      offOlxDone?.();
    };
  }, []);

  const connectInstagram = async () => {
    try {
      const { url } = await api("/api/integrations/instagram/connect-url");
      window.location.href = url;
    } catch (e) {
      setError(e.message);
    }
  };

  const connectOlx = async () => {
    try {
      const { url } = await api("/api/integrations/olx/connect-url");
      // Desktop-застосунок: логін відкривається в окремому Electron-вікні з чистою сесією
      // (electron/main.cjs) — без цього мультиакаунт не працював би, друге підключення мовчки
      // повторно авторизовувало б той самий, уже залогінений в застосунку акаунт.
      if (window.oauthTools) {
        window.oauthTools.connectOlx(url);
        return;
      }
      // Веб/PWA: живою перевіркою (routes/integrations.js, коментар над /olx/callback)
      // встановлено корінь причини, чому тут НЕМА автоматичного "тихого виходу" — не наша
      // навігація, а сама поведінка www.olx.ua/oauth/authorize/ у НЕзалогіненого користувача:
      // вона губить наш OAuth-запит і веде на ЗВИЧАЙНИЙ внутрішній логін OLX, після якого
      // людина опиняється на звичайному сайті OLX, а не назад тут. Тому для ДОДАТКОВОГО
      // акаунту власник спершу сам логіниться на www.olx.ua (звичайний сайт, завершує вхід
      // ТАМ), і лише ПОТІМ тисне цю кнопку — на той момент сесія вже існує, і authorize-URL
      // одразу показує наш екран згоди (той самий шлях, що вже надійно працює для першого
      // акаунту).
      const go = () => {
        window.location.href = url;
      };
      go();
    } catch (e) {
      setOlxNotice(e.message);
    }
  };

  // Вебхук ловить лише НОВІ повідомлення — усе листування до підключення CRM (і давні чати
  // повторних клієнтів) інакше ніколи не потрапляє в базу, тож AI/пошук просто нема де шукати
  // дані для відправки. Тягне повну історію напряму з Instagram Conversations API; ідемпотентно
  // (можна натискати скільки завгодно, дублів не буде).
  const syncInstagramHistory = async () => {
    setIgSyncing(true);
    setIgSyncNotice(null);
    try {
      const result = await api("/api/instagram/sync-history", { method: "POST" });
      const base = t("Готово: {{chats}} чатів, {{messages}} повідомлень.", { chats: result.touchedChats, messages: result.importedMessages });
      // Один акаунт може не синхронізуватись (протух токен, бракує дозволу тощо), поки решта —
      // цілком успішно; бекенд тепер не зриває весь запит через одного, а звітує список окремо.
      const failuresNote =
        result.failures?.length > 0
          ? " " +
            t("Не вдалось для: {{list}}.", {
              list: result.failures.map((f) => `${f.label} — ${f.reason}`).join("; "),
            })
          : "";
      setIgSyncNotice(
        (result.skipped
          ? t("Instagram не підключено.")
          : result.rateLimited
          ? `${base} ${t("Instagram обмежив кількість запитів — синхронізовано частково, натисни ще раз пізніше, щоб продовжити (дублів не буде).")}`
          : base) + failuresNote
      );
    } catch (e) {
      setIgSyncNotice(e.message);
    } finally {
      setIgSyncing(false);
    }
  };

  const disconnectIntegration = async (type) => {
    try {
      await api(`/api/integrations/${type}/disconnect`, { method: "POST" });
      await loadAll();
    } catch (e) {
      setError(e.message);
    }
  };

  // Мультиакаунтні типи (routes/integrations.js MULTI_ACCOUNT_TYPES — тримати списки
  // синхронізованими): на відміну від решти інтеграцій, тут немає одного "підключено/ні"
  // стану, кожен акаунт підключається/відключається окремо, до кількох на бізнес.
  const MULTI_ACCOUNT_TYPES = new Set(["olx", "instagram", "telegram", "prom", "rozetka", "kasta", "epicentr"]);

  const disconnectMultiAccount = async (type, id) => {
    try {
      await api(`/api/integrations/${type}/accounts/${id}/disconnect`, { method: "POST" });
      await loadAll();
    } catch (e) {
      setError(e.message);
    }
  };

  // Поле credentials, яким підключаються Telegram (botToken), Prom (apiKey) тощо — одним
  // рядком, без OAuth-редиректу (на відміну від Instagram/Google Sheets). Rozetka/Kasta/
  // Епіцентр — теж один токен з кабінету продавця, той самий шлях.
  const TOKEN_FIELD_BY_TYPE = {
    telegram: "botToken",
    prom: "apiKey",
    anthropic: "apiKey",
    rozetka: "token",
    kasta: "token",
    epicentr: "token",
    // Бекенд (routes/integrations.js POST /:type/connect, services/novaposhta.js) уже давно
    // підтримує novaposhta як звичайний одноключовий тип — саме тут його бракувало, тому
    // рядок "Нова Пошта" в Інтеграціях ніколи не мав кнопки "Підключити" (ні в кого на
    // платформі, крім одного бізнесу, якому ключ був доданий напряму в БД). Без цього рядка
    // ВСЯ вкладка "Нова Пошта" (пошук міст/відділень, створення ТТН) була непридатна для
    // будь-кого, хто підключається через звичайний UI.
    novaposhta: "apiKey",
  };

  const connectWithToken = async (type) => {
    const field = TOKEN_FIELD_BY_TYPE[type];
    const value = tokenFormValue.trim();
    if (!value) return;
    setTokenFormBusy(true);
    setTokenFormError(null);
    try {
      // label — лише для типів, де форма реально показує поле назви (нижче в JSX); бекенд
      // ігнорує порожній рядок і сам підставляє розумний фолбек (accountLabel).
      await api(`/api/integrations/${type}/connect`, {
        method: "POST",
        body: JSON.stringify({ credentials: { [field]: value }, label: tokenFormLabel.trim() }),
      });
      setTokenFormOpenType(null);
      setTokenFormValue("");
      setTokenFormLabel("");
      await loadAll();
    } catch (e) {
      setTokenFormError(e.message);
    } finally {
      setTokenFormBusy(false);
    }
  };

  // Checkbox (ліцензійний ключ + pin-код) — єдиний тип, якому для підключення треба ДВА поля
  // одразу, а не один токен, тому окремий невеликий шлях поруч із однопольовим
  // connectWithToken вище (не чіпаємо його — інші типи й так працюють).
  const MULTI_TOKEN_FIELDS_BY_TYPE = {
    checkbox: [
      { key: "licenseKey", placeholder: "Ліцензійний ключ каси" },
      { key: "pinCode", placeholder: "Pin-код касира" },
    ],
  };

  const connectWithMultiToken = async (type) => {
    const fields = MULTI_TOKEN_FIELDS_BY_TYPE[type];
    const credentials = {};
    for (const f of fields) {
      const value = (multiTokenFormValues[f.key] || "").trim();
      if (!value) {
        setTokenFormError(t("Заповни всі поля"));
        return;
      }
      credentials[f.key] = value;
    }
    setTokenFormBusy(true);
    setTokenFormError(null);
    try {
      await api(`/api/integrations/${type}/connect`, { method: "POST", body: JSON.stringify({ credentials }) });
      setTokenFormOpenType(null);
      setMultiTokenFormValues({});
      await loadAll();
    } catch (e) {
      setTokenFormError(e.message);
    } finally {
      setTokenFormBusy(false);
    }
  };

  // "Сайт" не має ні OAuth-редиректу, ні токена від власника — просто генерує publicKey на
  // бекенді (routes/integrations.js), тож підключення тут — один клік без форми.
  const connectWebsite = async () => {
    setWebsiteConnecting(true);
    try {
      await api("/api/integrations/website/connect", { method: "POST", body: JSON.stringify({}) });
      setWebsitePanelOpen(true);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setWebsiteConnecting(false);
    }
  };

  const toggleWebsiteSetting = async (field, value) => {
    setWebsiteSavingSetting(field);
    try {
      await api("/api/integrations/website/settings", { method: "PATCH", body: JSON.stringify({ [field]: value }) });
      await loadAll();
      if (field === "captureAnalytics" && value) loadWebsiteAnalytics();
    } catch (e) {
      setError(e.message);
    } finally {
      setWebsiteSavingSetting(null);
    }
  };

  const loadWebsiteAnalytics = async () => {
    setWebsiteAnalyticsLoading(true);
    try {
      setWebsiteAnalytics(await api("/api/integrations/website/analytics"));
    } catch (e) {
      setError(e.message);
    } finally {
      setWebsiteAnalyticsLoading(false);
    }
  };

  // AdsAI — так само, як connectWebsite: жодного токена від власника, бекенд сам генерує
  // apiKey (routes/integrations.js) і показує його в панелі нижче для копіювання в AdsAI.
  const connectAdsai = async () => {
    setAdsaiConnecting(true);
    try {
      await api("/api/integrations/adsai/connect", { method: "POST", body: JSON.stringify({}) });
      setAdsaiPanelOpen(true);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setAdsaiConnecting(false);
    }
  };

  const copyWebsiteSnippet = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setWebsiteCopyNotice(label);
      setTimeout(() => setWebsiteCopyNotice(null), 2000);
    } catch {
      setError(t("Не вдалось скопіювати — виділи й скопіюй вручну."));
    }
  };

  return {
    adsaiConnecting, adsaiPanelOpen, connectAdsai, connectInstagram, connectOlx, connectWebsite,
    connectWithMultiToken, connectWithToken, copyWebsiteSnippet, disconnectIntegration, disconnectMultiAccount,
    expandedAccountTypes, igSyncing, igSyncNotice, instagramNotice, loadWebsiteAnalytics, MULTI_ACCOUNT_TYPES,
    MULTI_TOKEN_FIELDS_BY_TYPE, multiTokenFormValues, olxNotice, saveSenderAddress, setAdsaiPanelOpen,
    setMultiTokenFormValues, setTokenFormError, setTokenFormLabel, setTokenFormOpenType, setTokenFormValue,
    setWebsitePanelOpen, syncInstagramHistory, toggleAccountsExpanded, toggleWebsiteSetting, TOKEN_FIELD_BY_TYPE,
    tokenFormBusy, tokenFormError, tokenFormLabel, tokenFormOpenType, tokenFormValue, websiteAnalytics,
    websiteAnalyticsLoading, websiteConnecting, websiteCopyNotice, websitePanelOpen, websiteSavingSetting,
  };
}
