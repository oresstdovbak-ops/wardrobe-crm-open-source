import {
  BarChart3, Bell, Download, KeyRound, LogOut, MessageCircle, Package, Settings, SlidersHorizontal, Sparkles, Store,
  Trash2, TrendingUp, Wallet,
} from "lucide-react";
import { KeycapLogo } from "../components/logos.jsx";

// Розмітка блоку Sidebar — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; Sidebar нічого не зберігає сам.
export function Sidebar({
  askConfirm, business, can, clearJarvisChat, connectedTypes, deleteServerNotif, installedContext, isElectron,
  isMember, markAllServerNotifsRead, markServerNotifRead, mobileNavOpen, needsAttention, notifOpen, onLogout,
  serverNotifs, setDismissedNotifs, setInstallModalOpen, setNotifOpen, setTab, t, tab,
}) {
  return (
    <div className={`sidebar ${mobileNavOpen ? "mobile-open" : ""}`}>
      <div className="brand" style={{ position: "relative" }}>
        {(() => {
          // Довший нік лишає менше горизонтального місця, тож іконка/аватарка
          // трохи зменшується — щоб сама назва не обрізалась трьома крапками.
          const nameLen = (business?.name || "").length || 10;
          const brandIconSize = Math.max(18, Math.min(28, Math.round(30 - nameLen * 0.5)));
          return business?.logoUrl ? (
            <img
              src={business.logoUrl}
              alt=""
              style={{
                width: brandIconSize,
                height: brandIconSize,
                borderRadius: Math.round(brandIconSize * 0.22),
                objectFit: "cover",
                flexShrink: 0,
              }}
            />
          ) : (
            <KeycapLogo size={brandIconSize} />
          );
        })()}
        <div className="brand-name" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {business?.name}
        </div>
        <div
          className="icon-btn"
          style={{ marginLeft: "auto", position: "relative", cursor: "pointer", width: 20, height: 20, flexShrink: 0 }}
          title={t("Потребує уваги")}
          onClick={() => setNotifOpen((v) => !v)}
        >
          <Bell size={13} />
          {(needsAttention.length + serverNotifs.filter((n) => !n.read).length) > 0 && (
            <span
              style={{
                position: "absolute",
                top: -3,
                right: -3,
                minWidth: 14,
                height: 14,
                borderRadius: 999,
                background: "var(--red)",
                color: "#fff",
                fontSize: 9.5,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 3px",
              }}
            >
              {needsAttention.length + serverNotifs.filter((n) => !n.read).length}
            </span>
          )}
        </div>
        {notifOpen && (
          <div
            className="panel"
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              width: "min(340px, 92vw)",
              marginTop: 6,
              zIndex: 20,
              padding: 8,
              maxHeight: "min(70vh, 480px)",
              overflowY: "auto",
            }}
          >
            {serverNotifs.length > 0 && (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "2px 6px 6px" }}>
                  <span style={{ fontSize: 11, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: 0.4 }}>
                    {t("Сповіщення")}
                  </span>
                  {serverNotifs.some((n) => !n.read) && (
                    <div
                      className="nav-item"
                      style={{
                        display: "inline-flex",
                        border: "1px solid var(--border)",
                        color: "var(--amber)",
                        fontSize: 10.5,
                        padding: "3px 8px",
                        flexShrink: 0,
                      }}
                      onClick={markAllServerNotifsRead}
                    >
                      {t("Прочитати всі")}
                    </div>
                  )}
                </div>
                {serverNotifs.map((n) => (
                  <div
                    key={n.id}
                    style={{ display: "flex", alignItems: "flex-start", gap: 4, opacity: n.read ? 0.55 : 1 }}
                  >
                    <div
                      className="nav-item"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: 2,
                        fontSize: 12.5,
                        whiteSpace: "normal",
                        lineHeight: 1.4,
                      }}
                      onClick={() => {
                        markServerNotifRead(n.id);
                        if (n.type?.startsWith("market_")) setTab("market");
                        setNotifOpen(false);
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{n.title}</div>
                      {n.body && <div style={{ color: "var(--text-muted)" }}>{n.body}</div>}
                    </div>
                    <button
                      className="icon-btn"
                      style={{ marginTop: 4, flexShrink: 0 }}
                      title={t("Видалити сповіщення")}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteServerNotif(n.id);
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
                <div style={{ height: 1, background: "var(--border)", margin: "6px 0" }} />
              </>
            )}
            {needsAttention.length === 0 ? (
              serverNotifs.length === 0 && <p className="panel-note" style={{ padding: "4px 6px" }}>{t("Усе гаразд, уваги не потребує.")}</p>
            ) : (
              needsAttention.map((item) => (
                <div
                  key={item.key}
                  className="nav-item"
                  style={{ fontSize: 12.5, whiteSpace: "normal", lineHeight: 1.4 }}
                  onClick={() => {
                    setDismissedNotifs((prev) => new Set(prev).add(item.key));
                    item.onClick();
                  }}
                >
                  {item.text}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div
        className={`nav-item ${tab === "overview" ? "active" : ""}`}
        onClick={() => setTab("overview")}
      >
        <TrendingUp size={15} /> {t("Огляд")}
      </div>
      {can("chats") && (
        <div
          className={`nav-item ${tab === "chats" ? "active" : ""}`}
          onClick={() => setTab("chats")}
        >
          <MessageCircle size={15} /> {t("Чати")}
        </div>
      )}
      {can("products") && (
        <div
          className={`nav-item ${tab === "products" ? "active" : ""}`}
          onClick={() => setTab("products")}
        >
          <Package size={15} /> {t("Товари")}
        </div>
      )}
      {can("novaposhta") && (
        <div
          className={`nav-item ${tab === "novaposhta" ? "active" : ""}`}
          onClick={() => setTab("novaposhta")}
        >
          <div
            style={{
              width: 15,
              height: 15,
              flexShrink: 0,
              backgroundColor: "currentColor",
              WebkitMaskImage: "url(/nova-poshta-icon.png)",
              maskImage: "url(/nova-poshta-icon.png)",
              WebkitMaskSize: "contain",
              maskSize: "contain",
              WebkitMaskRepeat: "no-repeat",
              maskRepeat: "no-repeat",
              WebkitMaskPosition: "center",
              maskPosition: "center",
            }}
          />{" "}
          {t("Нова Пошта")}
        </div>
      )}
      {!isMember && (
        <div
          className={`nav-item ${tab === "integrations" ? "active" : ""}`}
          onClick={() => setTab("integrations")}
        >
          <Settings size={15} /> {t("Інтеграції")}
        </div>
      )}
      {can("market") && (
        <div
          className={`nav-item ${tab === "market" ? "active" : ""}`}
          onClick={() => setTab("market")}
        >
          <Store size={15} /> {t("Ринок")}
        </div>
      )}
      {can("finance") && (
        <div
          className={`nav-item ${tab === "finance" ? "active" : ""}`}
          onClick={() => setTab("finance")}
        >
          <Wallet size={15} /> {t("Фінанси")}
        </div>
      )}
      {can("jarvis") && (
        <div
          className={`nav-item ${tab === "jarvis" ? "active" : ""}`}
          onClick={() => setTab("jarvis")}
        >
          <Sparkles size={15} /> Jarvis
        </div>
      )}
      <div
        className={`nav-item ${tab === "settings" ? "active" : ""}`}
        onClick={() => setTab("settings")}
      >
        <SlidersHorizontal size={15} /> {t("Налаштування")}
      </div>

      {!isMember && business?.activityLogEnabled && (
        <div
          className={`nav-item ${tab === "activitylog" ? "active" : ""}`}
          onClick={() => setTab("activitylog")}
        >
          <KeyRound size={15} /> {t("Журнал дій")}
        </div>
      )}

      {!isMember && business?.detailedStatsEnabled && (
        <div
          className={`nav-item ${tab === "detailedstats" ? "active" : ""}`}
          onClick={() => setTab("detailedstats")}
        >
          <BarChart3 size={15} /> {t("Детальна статистика")}
        </div>
      )}

      {/* Постійна кнопка встановлення — на відміну від верхнього банера (який можна закрити
          назавжди), ця завжди тут, АЛЕ не поки застосунок реально запущено як застосунок
          (installedContext = isStandalone/фулскрін — див. коментар "ВАЖЛИВО #2" вище: більше
          НЕ орієнтуємось на localStorage-прапорець "колись встановив", бо його не можна
          скинути при видаленні застосунку — сайт просто ніколи б не дізнався). Клік лише
          відкриває нашу модалку (в стилі сайту) — нативний install-prompt браузера
          викликається виключно кнопкою всередині неї, не напряму з кліку по вкладці в сайдбарі. */}
      {!isElectron && !installedContext && (
        <div className="nav-item" onClick={() => setInstallModalOpen(true)}>
          <Download size={15} /> {t("Завантажити застосунок")}
        </div>
      )}

      <div className="sidebar-foot">
        <div style={{ marginBottom: 6 }}>{business?.name}</div>
        {connectedTypes.size === 0
          ? t("Жодна інтеграція ще не підключена")
          : `${t("Підключено:")} ${["telegram", "instagram", "novaposhta"]
                .filter((type) => connectedTypes.has(type))
                .join(" · ")}`}
        <div
          className="nav-item"
          style={{ marginTop: 8, display: "inline-flex", fontSize: 11.5 }}
          onClick={() =>
            askConfirm(t("Точно вийти з акаунту?"), async () => {
              await clearJarvisChat({ silent: true });
              onLogout();
            })
          }
        >
          <LogOut size={13} style={{ marginRight: 5 }} /> {t("Вийти")}
        </div>
      </div>
    </div>
  );
}
