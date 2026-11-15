import { ChevronRight, Copy, Globe, KeyRound, Unplug } from "lucide-react";
import React from "react";
import { IntegrationAvatar } from "../components/IntegrationAvatar.jsx";
import {
  CheckboxLogo, ClaudeLogo, EpicentrLogo, InstagramLogo, KastaLogo, NovaPoshtaLogo, OlxLogo, PromLogo, RozetkaLogo,
  TelegramLogo,
} from "../components/logos.jsx";
import { WAREHOUSE_TYPES, warehouseTypeOf } from "../lib/domain.js";

// Розмітка вкладки "integrations" — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; IntegrationsTab нічого не зберігає сам.
export function IntegrationsTab({
  adsaiConnecting, adsaiPanelOpen, connectAdsai, connectedTypes, connectInstagram, connectOlx, connectWebsite,
  connectWithMultiToken, connectWithToken, copyWebsiteSnippet, disconnectIntegration, disconnectMultiAccount,
  expandedAccountTypes, igSyncing, igSyncNotice, instagramNotice, integrations, loadWebsiteAnalytics,
  MULTI_ACCOUNT_TYPES, MULTI_TOKEN_FIELDS_BY_TYPE, multiTokenFormValues, npCityResults, npWarehouseResults,
  npWarehouseSearchError, olxNotice, saveSenderAddress, searchNpCities, searchNpWarehouses, senderForm,
  senderSetupOpen, senderWarehouseType, setAdsaiPanelOpen, setMultiTokenFormValues, setNpCityResults,
  setNpWarehouseResults, setSenderForm, setSenderSetupOpen, setSenderWarehouseType, setTokenFormError,
  setTokenFormLabel, setTokenFormOpenType, setTokenFormValue, setWebsitePanelOpen, syncInstagramHistory, t,
  toggleAccountsExpanded, toggleWebsiteSetting, TOKEN_FIELD_BY_TYPE, tokenFormBusy, tokenFormError, tokenFormLabel,
  tokenFormOpenType, tokenFormValue, websiteAnalytics, websiteAnalyticsLoading, websiteConnecting, websiteCopyNotice,
  websitePanelOpen, websiteSavingSetting,
}) {
  return (
    <>
      <p className="page-sub">{t("Instagram, Telegram, Prom, OLX, Нова Пошта, сайт партнера та власний ключ Claude для Jarvis — джерела даних і AI для CRM")}</p>

      {instagramNotice === "connected" && (
        <div
          className="panel"
          style={{ borderColor: "var(--green)", color: "var(--green)", fontSize: 12.5 }}
        >
          {t("Instagram успішно підключено.")}
        </div>
      )}
      {instagramNotice === "error" && (
        <div
          className="panel"
          style={{ borderColor: "var(--red)", color: "var(--red)", fontSize: 12.5 }}
        >
          {t("Не вдалось підключити Instagram. Спробуй ще раз.")}
        </div>
      )}
      {instagramNotice === "error_not_tester" && (
        <div
          className="panel"
          style={{ borderColor: "var(--red)", color: "var(--red)", fontSize: 12.5, lineHeight: 1.5 }}
        >
          {t("Не вдалось підключити цей Instagram-акаунт — найімовірніше, застосунок Meta ще не пройшов App Review, і Instagram дозволяє вхід лише акаунтам, доданим як тестувальники в кабінеті developers.facebook.com → App roles. Додай цей акаунт туди (Instagram Tester) — власник акаунту має прийняти запрошення в самому Instagram, — або подай застосунок на App Review, щоб це працювало для будь-кого без ручного додавання.")}
        </div>
      )}
      {igSyncNotice && (
        <div className="panel" style={{ borderColor: "var(--green)", color: "var(--green)", fontSize: 12.5 }}>
          {igSyncNotice}
        </div>
      )}
      {olxNotice === "connected" && (
        <div className="panel" style={{ borderColor: "var(--green)", color: "var(--green)", fontSize: 12.5 }}>
          {t("OLX успішно підключено.")}
        </div>
      )}
      {olxNotice && olxNotice !== "connected" && (
        <div className="panel" style={{ borderColor: "var(--red)", color: "var(--red)", fontSize: 12.5 }}>
          {olxNotice === "error" ? t("Не вдалось підключити OLX. Спробуй ще раз.") : olxNotice}
        </div>
      )}

      <div className="panel" style={{ padding: 0 }}>
        {[
          { type: "telegram", label: "Telegram", icon: <TelegramLogo size={20} /> },
          { type: "instagram", label: "Instagram", icon: <InstagramLogo size={20} /> },
          { type: "prom", label: "Prom", icon: <PromLogo size={20} /> },
          { type: "olx", label: "OLX", icon: <OlxLogo size={20} /> },
          { type: "novaposhta", label: t("Нова Пошта"), icon: <NovaPoshtaLogo size={20} /> },
          { type: "website", label: t("Сайт"), icon: <Globe size={20} /> },
          { type: "anthropic", label: "Claude (Jarvis)", icon: <ClaudeLogo size={20} /> },
          { type: "checkbox", label: "Checkbox", icon: <CheckboxLogo size={20} /> },
          { type: "rozetka", label: "Rozetka", icon: <RozetkaLogo size={20} /> },
          { type: "kasta", label: "Kasta", icon: <KastaLogo size={20} /> },
          { type: "epicentr", label: t("Епіцентр"), icon: <EpicentrLogo size={20} /> },
          { type: "adsai", label: "AdsAI", icon: <KeyRound size={20} /> },
        ]
          // AdsAI — закрита бета: бекенд (routes/integrations.js) узагалі не повертає цей
          // тип для бізнесів поза allowlist, тож рядок ховаємо тут же, а не показуємо
          // "Не підключено" тому, кому ця фіча ще не призначена.
          .filter((row) => row.type !== "adsai" || integrations.some((i) => i.type === "adsai"))
          .map((row) => {
          const connected = connectedTypes.has(row.type);
          const integrationInfo = integrations.find((i) => i.type === row.type);
          return (
            <React.Fragment key={row.type}>
            <div className="chat-item">
              <div className="src-icon" style={{ background: "var(--panel-2)" }}>
                {/* Мультиакаунт (Instagram): profilePictureUrl тепер лежить у кожному
                    accounts[] окремо, не в корені (може бути кілька фото) — показуємо
                    фото ПЕРШОГО підключеного акаунту як загальний аватар рядка. */}
                <IntegrationAvatar
                  url={integrationInfo?.profilePictureUrl || integrationInfo?.accounts?.[0]?.profilePictureUrl}
                  fallback={row.icon}
                />
              </div>
              {/* Раніше цей блок був position:absolute по центру всього рядка, незалежно
                  від того, скільки місця реально займає кнопка справа — на десктопі
                  випадково влазило (широкий рядок, зайвий простір), на вузькому екрані
                  текст буквально лягав ПІД кнопку. Звичайний flex:1 замість абсолюта —
                  сам резервує собі місце, більше нема куди "наїхати". */}
              <div className="integration-row-label">
                <div className="chat-name">{row.label}</div>
                <div className="chat-msg">
                  {connected
                    ? row.type === "novaposhta"
                      ? integrationInfo?.senderWarehouseDescription
                        ? t("Відправка: {{warehouse}}", { warehouse: integrationInfo.senderWarehouseDescription })
                        : t("Підключено · відділення відправки не вказане")
                      : row.type === "website"
                      ? [
                          integrationInfo?.captureOrders && t("замовлення"),
                          integrationInfo?.captureChats && t("чати"),
                          integrationInfo?.captureAnalytics && t("аналітика"),
                        ].filter(Boolean).length > 0
                        ? `${t("Підключено")} · ${[
                                  integrationInfo?.captureOrders && t("замовлення"),
                                  integrationInfo?.captureChats && t("чати"),
                                  integrationInfo?.captureAnalytics && t("аналітика"),
                                ]
                                  .filter(Boolean)
                                  .join(", ")}`
                        : t("Підключено · нічого ще не увімкнено нижче")
                      : row.type === "anthropic"
                      ? integrationInfo?.maskedKey
                        ? t("Підключено · {{key}}", { key: integrationInfo.maskedKey })
                        : t("Підключено")
                      : row.type === "adsai"
                      ? t("Підключено · Fable 5 бачить виручку й маржу з CRM")
                      : MULTI_ACCOUNT_TYPES.has(row.type)
                      ? null // рендериться нижче окремо — клікабельний рядок з шевроном
                      : t("Підключено")
                    : row.type === "anthropic"
                    ? t("Не підключено · Jarvis працює на безкоштовному DUM-E")
                    : t("Не підключено")}
                  {/* Мультиакаунтні типи — рядок статусу подвійно клікабельний
                      (текст+шеврон), розгортає/згортає список акаунтів нижче. Згорнутий
                      за замовчуванням — інакше рядок "Інтеграції" розтягувався б на весь
                      екран, щойно підключено кілька акаунтів одразу. */}
                  {connected && MULTI_ACCOUNT_TYPES.has(row.type) && (
                    <span
                      style={{ display: "inline-flex", alignItems: "center", gap: 3, cursor: "pointer" }}
                      onClick={() => toggleAccountsExpanded(row.type)}
                    >
                      {t("Підключено акаунтів: {{count}}", { count: integrationInfo?.accounts?.length || 0 })}
                      <ChevronRight
                        size={12}
                        style={{ transform: expandedAccountTypes.has(row.type) ? "rotate(90deg)" : "none" }}
                      />
                    </span>
                  )}
                </div>
              </div>
              <div
                className="integration-row-actions"
                style={{
                  marginLeft: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                {row.type === "instagram" && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={connectInstagram}
                  >
                    {connected ? t("Підключити ще один Instagram") : t("Підключити Instagram")}
                  </div>
                )}
                {row.type === "instagram" && connected && (
                  <div
                    className="nav-item"
                    title={t("Підтягнути ВСЮ переписку з Instagram, включно з тим, що було до підключення CRM — щоб дані повторних клієнтів теж можна було знайти")}
                    style={{
                      display: "inline-flex",
                      border: "1px solid var(--border)",
                      opacity: igSyncing ? 0.5 : 1,
                      pointerEvents: igSyncing ? "none" : "auto",
                    }}
                    onClick={syncInstagramHistory}
                  >
                    {igSyncing ? t("Синхронізую…") : t("Синхронізувати повну історію")}
                  </div>
                )}
                {row.type === "olx" && !connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={connectOlx}
                  >
                    {t("Підключити OLX")}
                  </div>
                )}
                {row.type === "olx" && connected && (
                  <>
                    <div
                      className="nav-item"
                      style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                      title={t("Відкриває сайт OLX в новій вкладці — увійди там під потрібним акаунтом")}
                      onClick={() => window.open("https://www.olx.ua", "_blank")}
                    >
                      {t("1. Увійти в OLX")}
                    </div>
                    <div
                      className="nav-item"
                      style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                      title={t("Якщо в браузері вже залогінений потрібний акаунт OLX — можна тиснути одразу, без кроку 1")}
                      onClick={connectOlx}
                    >
                      {t("2. Підключити цей акаунт")}
                    </div>
                  </>
                )}
                {TOKEN_FIELD_BY_TYPE[row.type] && (!connected || MULTI_ACCOUNT_TYPES.has(row.type)) && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={() => {
                      setTokenFormOpenType((prev) => (prev === row.type ? null : row.type));
                      setTokenFormValue("");
                      setTokenFormLabel("");
                      setTokenFormError(null);
                    }}
                  >
                    {connected && MULTI_ACCOUNT_TYPES.has(row.type) ? t("Підключити ще один") : t("Підключити")}
                  </div>
                )}
                {MULTI_TOKEN_FIELDS_BY_TYPE[row.type] && !connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={() => {
                      setTokenFormOpenType((prev) => (prev === row.type ? null : row.type));
                      setMultiTokenFormValues({});
                      setTokenFormError(null);
                    }}
                  >
                    {t("Підключити")}
                  </div>
                )}
                {row.type === "novaposhta" && connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={() => {
                      setSenderSetupOpen((v) => !v);
                      setNpCityResults([]);
                      setNpWarehouseResults([]);
                      setSenderWarehouseType(null);
                      setSenderForm({
                        cityQuery: integrationInfo?.senderCityName || "",
                        cityRef: "",
                        cityName: "",
                        warehouseQuery: "",
                        warehouseRef: "",
                        warehouseDescription: "",
                      });
                    }}
                  >
                    {integrationInfo?.senderWarehouseDescription ? t("Змінити відділення") : t("Налаштувати відправку")}
                  </div>
                )}
                {row.type === "website" && !connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: websiteConnecting ? 0.5 : 1, pointerEvents: websiteConnecting ? "none" : "auto" }}
                    onClick={connectWebsite}
                  >
                    {websiteConnecting ? t("Підключаю…") : t("Підключити")}
                  </div>
                )}
                {row.type === "website" && connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={() => {
                      setWebsitePanelOpen((v) => !v);
                      if (!websitePanelOpen && integrationInfo?.captureAnalytics) loadWebsiteAnalytics();
                    }}
                  >
                    {t("Піксель і налаштування")}
                  </div>
                )}
                {row.type === "adsai" && !connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: adsaiConnecting ? 0.5 : 1, pointerEvents: adsaiConnecting ? "none" : "auto" }}
                    onClick={connectAdsai}
                  >
                    {adsaiConnecting ? t("Підключаю…") : t("Підключити")}
                  </div>
                )}
                {row.type === "adsai" && connected && (
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                    onClick={() => setAdsaiPanelOpen((v) => !v)}
                  >
                    {t("Ключ підключення")}
                  </div>
                )}
                {connected && !MULTI_ACCOUNT_TYPES.has(row.type) && (
                  <button
                    className="icon-btn"
                    title={t("Відключити")}
                    onClick={() => disconnectIntegration(row.type)}
                  >
                    <Unplug size={13} />
                  </button>
                )}
                <span
                  className="integration-dot"
                  style={{ background: connected ? "var(--green)" : "var(--text-faint)" }}
                />
              </div>
            </div>
            {/* Мультиакаунтні типи: замість однієї кнопки "Відключити" на весь рядок,
                список підключених акаунтів з окремим відключенням кожного. Той самий
                "підпанель під рядком" підхід, що й у novaposhta/website нижче — згорнутий
                за замовчуванням (toggleAccountsExpanded, клік по "Підключено акаунтів: N"). */}
            {MULTI_ACCOUNT_TYPES.has(row.type) && connected && expandedAccountTypes.has(row.type) && (
              <div style={{ borderBottom: "1px solid var(--border)" }}>
                {integrationInfo.accounts.map((acc) => (
                  <div
                    key={acc.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 14px 8px 54px",
                      fontSize: 12.5,
                    }}
                  >
                    <span className="integration-dot" style={{ background: "var(--green)" }} />
                    <span style={{ flex: 1, color: "var(--text-dim)" }}>{acc.label}</span>
                    <button
                      className="icon-btn"
                      title={t("Відключити")}
                      onClick={() => disconnectMultiAccount(row.type, acc.id)}
                    >
                      <Unplug size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {row.type === "novaposhta" && senderSetupOpen && (
              <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ position: "relative" }}>
                  <input
                    className="cost-input"
                    placeholder={t("Місто відправки")}
                    style={{ width: 160 }}
                    value={senderForm.cityQuery}
                    onChange={(e) => {
                      const q = e.target.value;
                      setSenderForm((f) => ({ ...f, cityQuery: q, cityRef: "", cityName: "" }));
                      searchNpCities(q);
                    }}
                  />
                  {npCityResults.length > 0 && !senderForm.cityRef && (
                    <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 200, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                      {npCityResults.map((c) => (
                        <div
                          key={c.ref}
                          style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                          onClick={() => {
                            setSenderForm((f) => ({ ...f, cityRef: c.ref, cityName: c.name, cityQuery: c.name, warehouseRef: "", warehouseQuery: "" }));
                            setNpCityResults([]);
                            setNpWarehouseResults([]);
                            setSenderWarehouseType(null);
                            searchNpWarehouses(c.ref, "", c.name);
                          }}
                        >
                          {c.name} <span style={{ color: "var(--text-faint)" }}>{c.area}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {senderForm.cityRef && !senderForm.warehouseRef && !senderWarehouseType ? (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    {WAREHOUSE_TYPES.filter((wt) =>
                      npWarehouseResults.some((w) => warehouseTypeOf(w.description) === wt.key)
                    ).map((wt) => (
                      <div
                        key={wt.key}
                        className="nav-item"
                        style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                        onClick={() => setSenderWarehouseType(wt.key)}
                      >
                        {t(wt.label)}
                      </div>
                    ))}
                    {npWarehouseResults.length === 0 && (
                      <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Завантажую…")}</span>
                    )}
                  </div>
                ) : (
                  <div style={{ position: "relative" }}>
                    <input
                      className="cost-input"
                      placeholder={senderForm.cityRef ? t("Номер або вулиця") : t("Спочатку місто")}
                      style={{ width: 220 }}
                      disabled={!senderForm.cityRef}
                      value={senderForm.warehouseQuery}
                      onChange={(e) => {
                        const q = e.target.value;
                        setSenderForm((f) => ({ ...f, warehouseQuery: q, warehouseRef: "" }));
                        searchNpWarehouses(senderForm.cityRef, q, senderForm.cityName);
                      }}
                    />
                    {npWarehouseSearchError && !senderForm.warehouseRef && (
                      <p style={{ color: "var(--red)", fontSize: 11, marginTop: 3 }}>
                        {t("Пошук відділень не вдався (Нова Пошта тимчасово не відповідає) — спробуй ще раз за хвилину: {{error}}", {
                          error: npWarehouseSearchError,
                        })}
                      </p>
                    )}
                    {!senderForm.warehouseRef &&
                      npWarehouseResults.filter((w) => warehouseTypeOf(w.description) === senderWarehouseType).length > 0 && (
                        <div className="panel" style={{ position: "absolute", top: "100%", left: 0, zIndex: 5, minWidth: 260, maxHeight: 180, overflowY: "auto", padding: 4 }}>
                          {npWarehouseResults
                            .filter((w) => warehouseTypeOf(w.description) === senderWarehouseType)
                            .map((w) => (
                              <div
                                key={w.ref}
                                style={{ padding: "4px 8px", cursor: "pointer", fontSize: 12.5 }}
                                onClick={() => {
                                  setSenderForm((f) => ({ ...f, warehouseRef: w.ref, warehouseDescription: w.description, warehouseQuery: w.description }));
                                  setNpWarehouseResults([]);
                                }}
                              >
                                {w.description}
                                {w.cityDescription && (
                                  <span style={{ color: "var(--amber)", marginLeft: 4 }}>({w.cityDescription})</span>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    {senderForm.cityRef && !senderForm.warehouseRef && (
                      <div
                        style={{ fontSize: 11, color: "var(--text-faint)", cursor: "pointer", marginTop: 3 }}
                        onClick={() => {
                          setSenderWarehouseType(null);
                          setSenderForm((f) => ({ ...f, warehouseQuery: "", warehouseRef: "" }));
                          searchNpWarehouses(senderForm.cityRef, "", senderForm.cityName);
                        }}
                      >
                        {t("← Інший тип")}
                      </div>
                    )}
                  </div>
                )}
                <div className="nav-item" style={{ display: "inline-flex" }} onClick={saveSenderAddress}>
                  {t("Зберегти")}
                </div>
                <div className="nav-item" style={{ display: "inline-flex" }} onClick={() => setSenderSetupOpen(false)}>
                  {t("Скасувати")}
                </div>
              </div>
            )}
            {row.type === "adsai" && adsaiPanelOpen && connected && (
              <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
                <p className="panel-note" style={{ margin: "0 0 8px" }}>
                  {t("Встав цей ключ у AdsAI (Fable 5) — одним ключем AdsAI отримує реальну виручку/собівартість з CRM після кожного оплаченого замовлення, і сам може спитати маржу й конверсію по чатах, коли шукає, що покращити в рекламі.")}
                </p>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
                  <code className="cost-input" style={{ flex: 1, minWidth: 0, width: "auto", overflowX: "auto", whiteSpace: "nowrap", padding: "6px 10px" }}>
                    {integrationInfo?.apiKey}
                  </code>
                  <button
                    className="icon-btn"
                    title={t("Копіювати")}
                    onClick={() => copyWebsiteSnippet(integrationInfo?.apiKey, "adsaiKey")}
                  >
                    <Copy size={13} />
                  </button>
                </div>
                {websiteCopyNotice && (
                  <p style={{ fontSize: 11.5, color: "var(--green)", margin: "0 0 10px" }}>{t("Скопійовано")}</p>
                )}
              </div>
            )}
            {row.type === "website" && websitePanelOpen && connected && (
              <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
                <p className="panel-note" style={{ margin: "0 0 8px" }}>
                  {t("Якщо є доступ редагувати HTML сайту — встав цей рядок у <head>. Він сам стежить за переглядами сторінок і дає window.stanokTrack(type, дані) для ручних викликів на формі заявки чи оформленні замовлення.")}
                </p>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
                  <code className="cost-input" style={{ flex: 1, minWidth: 0, width: "auto", overflowX: "auto", whiteSpace: "nowrap", padding: "6px 10px" }}>
                    {`<script src="${integrationInfo?.pixelUrl}" async></script>`}
                  </code>
                  <button
                    className="icon-btn"
                    title={t("Копіювати")}
                    onClick={() => copyWebsiteSnippet(`<script src="${integrationInfo?.pixelUrl}" async></script>`, "pixel")}
                  >
                    <Copy size={13} />
                  </button>
                </div>

                <p className="panel-note" style={{ margin: "0 0 8px" }}>
                  {t('Нема доступу до коду сайту? Хай свій бекенд шле POST на цей URL із JSON { type: "order"|"lead"|"pageview", ... } — без піксель-скрипта.')}
                </p>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <code className="cost-input" style={{ flex: 1, minWidth: 0, width: "auto", overflowX: "auto", whiteSpace: "nowrap", padding: "6px 10px" }}>
                    {integrationInfo?.trackUrl}
                  </code>
                  <button
                    className="icon-btn"
                    title={t("Копіювати")}
                    onClick={() => copyWebsiteSnippet(integrationInfo?.trackUrl, "webhook")}
                  >
                    <Copy size={13} />
                  </button>
                </div>
                {websiteCopyNotice && (
                  <p style={{ fontSize: 11.5, color: "var(--green)", margin: "0 0 10px" }}>{t("Скопійовано")}</p>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 6 }}>
                  {[
                    {
                      field: "captureOrders",
                      title: t("Замовлення"),
                      desc: t('Кожен виклик stanokTrack("order", {...}) заводить реальне Замовлення (Нова Пошта, оборот в «Огляді») — товар підтягується за назвою/SKU, новий товар створюється сам, якщо не знайдено.'),
                    },
                    {
                      field: "captureChats",
                      title: t("Заявки як чати"),
                      desc: t('stanokTrack("lead", {...}) — контактна форма без прямого чекауту — потрапляє у вкладку «Чати», як лід із будь-якого іншого джерела.'),
                    },
                    {
                      field: "captureAnalytics",
                      title: t("Аналітика відвідувань"),
                      desc: t("Легкий лічильник переглядів сторінок (без чату чи замовлення) — скільки заходів і які сторінки популярні, як міні-версія Google Analytics."),
                    },
                  ].map((setting) => (
                    <div key={setting.field} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{setting.title}</div>
                        <p className="panel-note" style={{ margin: "2px 0 0", lineHeight: 1.5 }}>{setting.desc}</p>
                      </div>
                      <div
                        className={`nav-item ${integrationInfo?.[setting.field] ? "active" : ""}`}
                        style={{
                          display: "inline-flex",
                          border: "1px solid var(--border)",
                          flexShrink: 0,
                          opacity: websiteSavingSetting === setting.field ? 0.5 : 1,
                          pointerEvents: websiteSavingSetting ? "none" : "auto",
                        }}
                        onClick={() => toggleWebsiteSetting(setting.field, !integrationInfo?.[setting.field])}
                      >
                        {integrationInfo?.[setting.field] ? t("Увімкнено") : t("Вимкнено")}
                      </div>
                    </div>
                  ))}
                </div>

                {integrationInfo?.captureAnalytics && (
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                    {websiteAnalyticsLoading ? (
                      <p style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Завантажую…")}</p>
                    ) : websiteAnalytics ? (
                      <>
                        <div style={{ display: "flex", gap: 16, marginBottom: 8 }}>
                          <div>
                            <div className="num" style={{ fontSize: 16 }}>{websiteAnalytics.pageviews}</div>
                            <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{t("переглядів за {{days}} дн.", { days: websiteAnalytics.days })}</div>
                          </div>
                          <div>
                            <div className="num" style={{ fontSize: 16 }}>{websiteAnalytics.uniqueSessions}</div>
                            <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{t("унікальних відвідувачів")}</div>
                          </div>
                        </div>
                        {websiteAnalytics.topUrls.length > 0 && (
                          <div>
                            {websiteAnalytics.topUrls.map((u) => (
                              <div key={u.url} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 11.5, padding: "3px 0", color: "var(--text-muted)" }}>
                                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.url}</span>
                                <span className="num" style={{ flexShrink: 0 }}>{u.count}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)", fontSize: 11.5 }} onClick={loadWebsiteAnalytics}>
                        {t("Показати статистику")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {TOKEN_FIELD_BY_TYPE[row.type] && tokenFormOpenType === row.type && (
              <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {/* Назва акаунту — лише для типів без власного публічного імені
                    (Prom/Rozetka/Kasta/Епіцентр: на відміну від Instagram (@username) чи
                    Telegram (@бот), кабінет продавця нічого такого не віддає) — потрібна,
                    щоб при кількох підключених акаунтах відрізняти їх у списку нижче. */}
                {["prom", "rozetka", "kasta", "epicentr"].includes(row.type) && (
                  <input
                    className="cost-input"
                    style={{ minWidth: 180, flex: 1 }}
                    placeholder={t("Назва акаунту (необов'язково)")}
                    value={tokenFormLabel}
                    onChange={(e) => setTokenFormLabel(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && connectWithToken(row.type)}
                  />
                )}
                <input
                  className="cost-input"
                  style={{ minWidth: 260, flex: 1 }}
                  placeholder={
                    row.type === "prom"
                      ? t("API-токен з my.prom.ua → Налаштування → Управління API-токенами")
                      : row.type === "anthropic"
                      ? t("Ключ з console.anthropic.com → Settings → API Keys (sk-ant-…)")
                      : row.type === "rozetka"
                      ? t("API-токен з кабінету продавця Rozetka → Безпека API")
                      : row.type === "kasta"
                      ? t("API-токен з кабінету продавця Kasta → Налаштування → API")
                      : row.type === "epicentr"
                      ? t("Токен з кабінету Епіцентр → Налаштування компанії → Додаткові налаштування")
                      : row.type === "novaposhta"
                      ? t("API-ключ з my.novaposhta.ua → Налаштування → Робота з API")
                      : t("Токен бота від @BotFather")
                  }
                  value={tokenFormValue}
                  onChange={(e) => setTokenFormValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && connectWithToken(row.type)}
                  autoFocus
                />
                <div
                  className="nav-item"
                  style={{ display: "inline-flex", opacity: tokenFormBusy ? 0.5 : 1, pointerEvents: tokenFormBusy ? "none" : "auto" }}
                  onClick={() => connectWithToken(row.type)}
                >
                  {tokenFormBusy ? t("Підключаю…") : t("Підключити")}
                </div>
                <div
                  className="nav-item"
                  style={{ display: "inline-flex" }}
                  onClick={() => {
                    setTokenFormOpenType(null);
                    setTokenFormError(null);
                  }}
                >
                  {t("Скасувати")}
                </div>
                {tokenFormError && (
                  <span style={{ fontSize: 11.5, color: "var(--red)", width: "100%" }}>{tokenFormError}</span>
                )}
              </div>
            )}
            {MULTI_TOKEN_FIELDS_BY_TYPE[row.type] && tokenFormOpenType === row.type && (
              <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {MULTI_TOKEN_FIELDS_BY_TYPE[row.type].map((f) => (
                  <input
                    key={f.key}
                    className="cost-input"
                    style={{ minWidth: 200, flex: 1 }}
                    placeholder={t(f.placeholder)}
                    value={multiTokenFormValues[f.key] || ""}
                    onChange={(e) => setMultiTokenFormValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && connectWithMultiToken(row.type)}
                  />
                ))}
                <div
                  className="nav-item"
                  style={{ display: "inline-flex", opacity: tokenFormBusy ? 0.5 : 1, pointerEvents: tokenFormBusy ? "none" : "auto" }}
                  onClick={() => connectWithMultiToken(row.type)}
                >
                  {tokenFormBusy ? t("Підключаю…") : t("Підключити")}
                </div>
                <div
                  className="nav-item"
                  style={{ display: "inline-flex" }}
                  onClick={() => {
                    setTokenFormOpenType(null);
                    setTokenFormError(null);
                  }}
                >
                  {t("Скасувати")}
                </div>
                {tokenFormError && (
                  <span style={{ fontSize: 11.5, color: "var(--red)", width: "100%" }}>{tokenFormError}</span>
                )}
              </div>
            )}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
}
