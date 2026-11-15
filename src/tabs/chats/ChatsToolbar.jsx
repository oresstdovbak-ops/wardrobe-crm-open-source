import { ChevronRight, Handshake, Sparkles } from "lucide-react";
import { createPortal } from "react-dom";
import { InstagramLogo, OlxLogo, PromLogo, TelegramLogo } from "../../components/logos.jsx";

// Перемикач «Клієнти / Дропери», автопілот по платформах, «Перевірити всі» і підсумок перевірки.
// Частина вкладки «Чати»: лише розмітка, стан і обробники приходять пропсами.
export function ChatsToolbar({
  autopilotMenuOpen, autopilotMenuOpenDrop, autopilotMenuPos, bulkChecking, bulkResult, business, chatCategoryTab,
  connectedTypes, disableAllAutopilotSources, runAiCheckAll, setAutopilotMenuOpen, setAutopilotMenuOpenDrop,
  setAutopilotMenuPos, setChatCategoryTab, t, toggleAutopilotSource,
}) {
  return (
    <>
      <div className="chat-filter-row" style={{ display: "flex", gap: 8, marginBottom: 14, alignItems: "center" }}>
        <div
          className={`nav-item ${chatCategoryTab === "client" ? "active" : ""}`}
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => setChatCategoryTab("client")}
        >
          {t("Клієнти")}
        </div>
        <div
          className={`nav-item ${chatCategoryTab === "partner" ? "active" : ""}`}
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => setChatCategoryTab("partner")}
        >
          <Handshake size={14} style={{ marginRight: 5 }} /> {t("Дропери / Співпраця")}
        </div>

        {(() => {
          const isPartnerTab = chatCategoryTab === "partner";
          // Клієнти й дропери мають ОКРЕМИЙ прапорець на бізнесі (aiAutopilotSources /
          // aiAutopilotDropSources) — власник вмикає джерела для кожної категорії свідомо
          // й незалежно, ризики різні.
          const field = isPartnerTab ? "aiAutopilotDropSources" : "aiAutopilotSources";
          const menuOpen = isPartnerTab ? autopilotMenuOpenDrop : autopilotMenuOpen;
          const setMenuOpen = isPartnerTab ? setAutopilotMenuOpenDrop : setAutopilotMenuOpen;
          const AUTOPILOT_PLATFORMS = [
            { key: "instagram", label: "Instagram", icon: <InstagramLogo size={15} />, available: true },
            { key: "telegram", label: "Telegram", icon: <TelegramLogo size={15} />, available: true },
            { key: "olx", label: "OLX", icon: <OlxLogo size={15} />, available: true },
            { key: "prom", label: "Prom", icon: <PromLogo size={15} />, available: false },
          ];
          const enabledCount = AUTOPILOT_PLATFORMS.filter((p) => business?.[field]?.[p.key]).length;
          // Без підключеного власного ключа Claude автопілот все одно працює (services/
          // aiAutopilot.js runFreeAutopilotRounds — Groq/Mistral), але звужено: лише
          // читає/відповідає/тегує, замовлення й ЕН не оформлює сам, лише сигналить
          // власнику. Власник має це бачити прямо тут, а не здогадуватись, чому клієнту
          // ніхто не оформив накладну автоматично.
          const isFreeAutopilot = !connectedTypes.has("anthropic");
          return (
            <div style={{ marginLeft: "auto", position: "relative" }}>
              <div
                className={`nav-item ${enabledCount > 0 ? "active" : ""}`}
                style={{ display: "inline-flex", border: "1px solid var(--border)" }}
                title={
                  (isPartnerTab
                    ? t("AI-автопілот для дроперів: ШІ сам веде переписку з дроперами в стилі власника й оформлює відправку для обраних платформ — без підтвердження перед кожним повідомленням")
                    : t("AI-автопілот: ШІ сам веде переписку в стилі власника й оформлює замовлення для обраних платформ — без підтвердження перед кожним повідомленням")) +
                  (enabledCount > 0 && isFreeAutopilot
                    ? " " + t("(безкоштовний режим: лише відповідає й тегує, замовлення й ЕН не оформлює сам — підключи свій ключ Claude в Інтеграціях, щоб робив і це)")
                    : "")
                }
                onClick={(e) => {
                  const willOpen = !menuOpen;
                  if (willOpen) {
                    const r = e.currentTarget.getBoundingClientRect();
                    setAutopilotMenuPos({ top: r.bottom + 6, right: Math.max(8, window.innerWidth - r.right) });
                  }
                  setMenuOpen(willOpen);
                }}
              >
                <Sparkles size={14} style={{ marginRight: 5 }} />
                {t("Автопілот:")}&nbsp;
                {enabledCount === 0 ? t("вимкнено") : t("{{n}} платформ(и)", { n: enabledCount })}
                {enabledCount > 0 && isFreeAutopilot && (
                  <span style={{ marginLeft: 5, fontSize: 10, color: "var(--text-faint)" }}>{t("· безкоштовний")}</span>
                )}
                <ChevronRight size={14} style={{ marginLeft: 4, transform: menuOpen ? "rotate(90deg)" : "none" }} />
              </div>

              {menuOpen && autopilotMenuPos && createPortal(
                <>
                  {/* Напівпрозорий фон на весь екран — клік поза меню закриває його
                      (портал рендериться поза .chat-filter-row/.main, тож "клік
                      повз" саму кнопку теж має чимось перехопитись), і заразом
                      приглушує вміст під меню, щоб те, що знизу, не "просвічувало". */}
                  <div
                    style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.4)" }}
                    onClick={() => setMenuOpen(false)}
                  />
                  <div
                    className="panel"
                    style={{
                      position: "fixed",
                      top: autopilotMenuPos.top,
                      right: autopilotMenuPos.right,
                      zIndex: 1001,
                      padding: 6,
                      width: 240,
                      // На iOS Safari щойно змонтований position:fixed-шар (тут — уперше
                      // створений порталом) інколи не отримує власного непрозорого
                      // compositing-шару одразу й на мить/стабільно просвічує вміст, що
                      // під ним, крізь solid background. isolate + власний GPU-шар
                      // (translateZ(0)) змушують WebKit малювати цей блок як суцільний
                      // непрозорий шар, а не блендити з тим, що позаду.
                      backgroundColor: "var(--panel)",
                      isolation: "isolate",
                      transform: "translateZ(0)",
                      WebkitBackdropFilter: "none",
                      backdropFilter: "none",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 6px 8px", borderBottom: "1px solid var(--border)", marginBottom: 4 }}
                    >
                      <span style={{ fontSize: 11, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: 0.4 }}>
                        {t("Платформи")}
                      </span>
                      {enabledCount > 0 && (
                        <span style={{ fontSize: 11, color: "var(--red)", cursor: "pointer" }} onClick={() => disableAllAutopilotSources(field)}>
                          {t("Вимкнути все")}
                        </span>
                      )}
                    </div>
                    {AUTOPILOT_PLATFORMS.map((p) => {
                      const on = !!business?.[field]?.[p.key];
                      return (
                        <div
                          key={p.key}
                          className="nav-item"
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "7px 6px",
                            opacity: p.available ? 1 : 0.45,
                            cursor: p.available ? "pointer" : "default",
                          }}
                          title={p.available ? undefined : t("Prom поки не має живої переписки в CRM (лише імпорт замовлень) — автопілот тут працювати не може")}
                          onClick={() => p.available && toggleAutopilotSource(p.key, !on, field)}
                        >
                          {p.icon}
                          <span style={{ flex: 1, fontSize: 12.5 }}>{p.label}</span>
                          {!p.available ? (
                            <span style={{ fontSize: 10.5, color: "var(--text-faint)" }}>{t("недоступно")}</span>
                          ) : (
                            <div
                              style={{
                                width: 30,
                                height: 16,
                                borderRadius: 999,
                                background: on ? "var(--amber)" : "var(--panel-2)",
                                border: "1px solid var(--border)",
                                position: "relative",
                                flexShrink: 0,
                              }}
                            >
                              <div
                                style={{
                                  position: "absolute",
                                  top: 1,
                                  left: on ? 15 : 1,
                                  width: 12,
                                  height: 12,
                                  borderRadius: "50%",
                                  background: on ? "#0C0E0B" : "var(--text-faint)",
                                  transition: "left 0.12s",
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>,
                document.body
              )}
            </div>
          );
        })()}

        <div
          className="nav-item"
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            opacity: bulkChecking ? 0.5 : 1,
            pointerEvents: bulkChecking ? "none" : "auto",
          }}
          onClick={() => runAiCheckAll(chatCategoryTab)}
        >
          <Sparkles size={14} style={{ marginRight: 5 }} />
          {bulkChecking ? t("Перевіряю…") : t("Перевірити всі")}
        </div>
      </div>

      {bulkResult && bulkResult.category === chatCategoryTab && (() => {
        const failed = bulkResult.results.filter((r) => r.error);
        return (
          <p
            style={{
              fontSize: 12,
              color: failed.length > 0 ? "var(--red)" : "var(--text-faint)",
              marginTop: -8,
              marginBottom: 14,
            }}
          >
            {t("Перевірено {{ok}}", { ok: bulkResult.checkedCount - failed.length })}
            {failed.length > 0 ? `, ${t("не вдалось перевірити {{n}} (деталі під чатом нижче)", { n: failed.length })}` : ""}
            {bulkResult.flagged.length > 0
              ? `, ${t("знайдено розбіжностей: {{n}}", { n: bulkResult.flagged.length })}`
              : failed.length === bulkResult.checkedCount
              ? ""
              : `, ${t("розбіжностей не знайдено")}`}
            .
          </p>
        );
      })()}
    </>
  );
}
