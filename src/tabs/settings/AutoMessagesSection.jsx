import { Handshake, MessageCircle, Send } from "lucide-react";

// Автоматичне перше повідомлення й автоповідомлення клієнту при відправці.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function AutoMessagesSection({
  AUTO_GREET_PLATFORMS, autoGreetEnabled, autoGreetNotice, autoGreetPerPlatform, autoGreetPlatforms,
  autoGreetTemplate, autoGreetTemplates, autoShipDropEnabled, autoShipDropNotice, autoShipDropTemplate,
  autoShipEnabled, autoShipNotice, autoShipTemplate, isMember, saveAutoGreetPlatformTemplate, saveAutoGreetSettings,
  saveAutoGreetTemplate, saveAutoShipDropTemplate, saveAutoShipTemplate, savingAutoGreet, savingAutoShip,
  savingAutoShipDrop, setAutoGreetTemplate, setAutoGreetTemplates, setAutoShipDropTemplate, setAutoShipTemplate, t,
  toggleAutoGreetPlatform, toggleAutoShip, toggleAutoShipDrop,
}) {
  return (
    <>
      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <MessageCircle size={15} /> {t("Автоматичне перше повідомлення")}
          </div>
          {savingAutoGreet && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
          <p className="panel-note" style={{ margin: "6px 0 12px", lineHeight: 1.5 }}>
            {t("Надсилається саме собою одразу на перше вхідне повідомлення в новому чаті — ще до автопілота й до того, як хтось встигне відповісти вручну. Працює незалежно від автопілота, навіть якщо той вимкнено.")}
          </p>
          <div
            className={`nav-item ${autoGreetEnabled ? "active" : ""}`}
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: savingAutoGreet ? 0.5 : 1,
              pointerEvents: savingAutoGreet ? "none" : "auto",
            }}
            onClick={() => saveAutoGreetSettings({ autoGreetEnabled: !autoGreetEnabled })}
          >
            {autoGreetEnabled ? t("Увімкнено") : t("Вимкнено")}
          </div>

          {autoGreetEnabled && (
            <>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <div
                  className={`nav-item ${!autoGreetPerPlatform ? "active" : ""}`}
                  style={{ border: "1px solid var(--border)", opacity: savingAutoGreet ? 0.5 : 1, pointerEvents: savingAutoGreet ? "none" : "auto" }}
                  onClick={() => saveAutoGreetSettings({ autoGreetPerPlatform: false })}
                >
                  {t("Один текст на всі платформи")}
                </div>
                <div
                  className={`nav-item ${autoGreetPerPlatform ? "active" : ""}`}
                  style={{ border: "1px solid var(--border)", opacity: savingAutoGreet ? 0.5 : 1, pointerEvents: savingAutoGreet ? "none" : "auto" }}
                  onClick={() => saveAutoGreetSettings({ autoGreetPerPlatform: true })}
                >
                  {t("Свій текст під кожну платформу")}
                </div>
              </div>

              {!autoGreetPerPlatform ? (
                <>
                  <p className="panel-note" style={{ margin: "10px 0 6px", fontSize: 11 }}>
                    {t("На яких платформах надсилати:")}
                  </p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {AUTO_GREET_PLATFORMS.map((p) => {
                      const on = !!autoGreetPlatforms[p.key];
                      return (
                        <div
                          key={p.key}
                          className={`nav-item ${on ? "active" : ""}`}
                          style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid var(--border)", opacity: savingAutoGreet ? 0.5 : 1, pointerEvents: savingAutoGreet ? "none" : "auto" }}
                          onClick={() => toggleAutoGreetPlatform(p.key)}
                        >
                          {p.icon} {p.label}
                        </div>
                      );
                    })}
                  </div>
                  <textarea
                    className="cost-input"
                    style={{ width: "100%", minHeight: 70, padding: 10, resize: "vertical", fontFamily: "inherit", marginTop: 10 }}
                    placeholder={t("Напр.: Вітаємо! Дякуємо за повідомлення — відповімо найближчим часом.")}
                    value={autoGreetTemplate}
                    onChange={(e) => setAutoGreetTemplate(e.target.value)}
                    maxLength={1000}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
                    <div
                      className="nav-item"
                      style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: savingAutoGreet ? 0.5 : 1, pointerEvents: savingAutoGreet ? "none" : "auto" }}
                      onClick={saveAutoGreetTemplate}
                    >
                      {t("Зберегти текст")}
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                  {AUTO_GREET_PLATFORMS.map((p) => {
                    const on = !!autoGreetPlatforms[p.key];
                    return (
                      <div key={p.key} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                        <div
                          className={`nav-item ${on ? "active" : ""}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            border: "1px solid var(--border)",
                            opacity: savingAutoGreet ? 0.5 : 1,
                            pointerEvents: savingAutoGreet ? "none" : "auto",
                          }}
                          onClick={() => toggleAutoGreetPlatform(p.key)}
                        >
                          <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            {p.icon} {p.label}
                          </span>
                          <span style={{ fontSize: 11 }}>{on ? t("Увімкнено") : t("Вимкнено")}</span>
                        </div>
                        <textarea
                          className="cost-input"
                          style={{ width: "100%", minHeight: 60, padding: 10, resize: "vertical", fontFamily: "inherit", marginTop: 8 }}
                          placeholder={t("Напр.: Вітаємо! Дякуємо за повідомлення — відповімо найближчим часом.")}
                          value={autoGreetTemplates[p.key] || ""}
                          onChange={(e) => setAutoGreetTemplates((prev) => ({ ...prev, [p.key]: e.target.value }))}
                          maxLength={1000}
                        />
                        <div
                          className="nav-item"
                          style={{ display: "inline-flex", border: "1px solid var(--border)", marginTop: 8, opacity: savingAutoGreet ? 0.5 : 1, pointerEvents: savingAutoGreet ? "none" : "auto" }}
                          onClick={() => saveAutoGreetPlatformTemplate(p.key)}
                        >
                          {t("Зберегти текст")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {autoGreetNotice && <p style={{ fontSize: 12, color: "var(--green)", marginTop: 10 }}>{autoGreetNotice}</p>}
            </>
          )}
      </div>
      )}

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Send size={15} /> {t("Автоповідомлення клієнту при відправці")}
          </div>
          {savingAutoShip && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t("За бажанням: щойно Нова Пошта підтвердить, що посилку реально відправлено (а не просто створено накладну), клієнту автоматично надсилається повідомлення з номером для відстеження. Використай {{ttn}} у тексті — воно заміниться на реальний номер.")}
        </p>
        <div
          className={`nav-item ${autoShipEnabled ? "active" : ""}`}
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            marginBottom: 12,
            opacity: savingAutoShip ? 0.5 : 1,
            pointerEvents: savingAutoShip ? "none" : "auto",
          }}
          onClick={() => toggleAutoShip(!autoShipEnabled)}
        >
          {autoShipEnabled ? t("Увімкнено") : t("Вимкнено")}
        </div>
        <textarea
          className="cost-input"
          style={{ width: "100%", minHeight: 80, padding: 10, resize: "vertical", fontFamily: "inherit" }}
          value={autoShipTemplate}
          onChange={(e) => setAutoShipTemplate(e.target.value)}
          disabled={!autoShipEnabled}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
          <div
            className="nav-item"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              opacity: savingAutoShip || !autoShipEnabled ? 0.5 : 1,
              pointerEvents: savingAutoShip || !autoShipEnabled ? "none" : "auto",
            }}
            onClick={saveAutoShipTemplate}
          >
            {t("Зберегти")}
          </div>
          {autoShipNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{autoShipNotice}</span>}
        </div>

        <div style={{ borderTop: "1px solid var(--border)", marginTop: 16, paddingTop: 16 }}>
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13 }}>
            <Handshake size={14} /> {t("Автоповідомлення дроперу при відправці")}
          </div>
          <p className="panel-note" style={{ margin: "6px 0 12px", lineHeight: 1.5 }}>
            {t("Те саме, але окремо для замовлень від дроперів/партнерів (вкладка «Дропери» в чатах) — можна увімкнути незалежно від повідомлення клієнту вище й задати інший текст. Використай {{ttn}} у тексті — воно заміниться на реальний номер.")}
          </p>
          <div
            className={`nav-item ${autoShipDropEnabled ? "active" : ""}`}
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              marginBottom: 12,
              opacity: savingAutoShipDrop ? 0.5 : 1,
              pointerEvents: savingAutoShipDrop ? "none" : "auto",
            }}
            onClick={() => toggleAutoShipDrop(!autoShipDropEnabled)}
          >
            {autoShipDropEnabled ? t("Увімкнено") : t("Вимкнено")}
          </div>
          <textarea
            className="cost-input"
            style={{ width: "100%", minHeight: 80, padding: 10, resize: "vertical", fontFamily: "inherit" }}
            value={autoShipDropTemplate}
            onChange={(e) => setAutoShipDropTemplate(e.target.value)}
            disabled={!autoShipDropEnabled}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
            <div
              className="nav-item"
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: savingAutoShipDrop || !autoShipDropEnabled ? 0.5 : 1,
                pointerEvents: savingAutoShipDrop || !autoShipDropEnabled ? "none" : "auto",
              }}
              onClick={saveAutoShipDropTemplate}
            >
              {t("Зберегти")}
            </div>
            {autoShipDropNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{autoShipDropNotice}</span>}
          </div>
        </div>
      </div>
      )}
    </>
  );
}
