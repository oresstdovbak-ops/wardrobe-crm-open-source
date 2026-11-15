import { Plus, Store } from "lucide-react";
import { KeycapLogo } from "../../components/logos.jsx";
import { PasswordInput } from "../../components/PasswordInput.jsx";

// «Мої бізнеси»: перемикання між бізнесами одного власника і додавання нового.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function BusinessesSection({
  isMember, linkBusinessBusy, linkBusinessContact, linkBusinessError, linkBusinessFormOpen, linkBusinessName,
  linkBusinessPassword, linkedBusinesses, setLinkBusinessContact, setLinkBusinessError, setLinkBusinessFormOpen,
  setLinkBusinessName, setLinkBusinessPassword, submitLinkBusiness, switchingBusinessId, switchToBusiness, t,
}) {
  return (
    <>
      {/* Кілька повністю автономних бізнесів одного власника — окремий каталог/чати/
          інтеграції в кожного, спільне лише те, що керує ними та сама людина.
          Перемикання без релогіну: switchToBusiness видає новий токен на вже
          підтверджений (той самий ownerGroupId) сусідній бізнес. */}
      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Store size={15} /> {t("Мої бізнеси")}
          </div>
        </div>
        <p className="panel-note" style={{ marginBottom: 10 }}>
          {t("Кожен бізнес тут — повністю окремий: свій каталог, чати, інтеграції. Перемикайся без виходу з акаунту.")}
        </p>
        {linkedBusinesses.length > 0 && (
          <div style={{ marginBottom: 10 }}>
            {linkedBusinesses.map((b) => (
              <div
                key={b.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                {b.logoUrl ? (
                  <img src={b.logoUrl} alt="" style={{ width: 28, height: 28, borderRadius: 6, objectFit: "cover", flexShrink: 0 }} />
                ) : (
                  <KeycapLogo size={28} />
                )}
                <span style={{ flex: 1, fontSize: 13 }}>{b.name}</span>
                <div
                  className="nav-item"
                  style={{
                    display: "inline-flex",
                    border: "1px solid var(--border)",
                    opacity: switchingBusinessId ? 0.5 : 1,
                    pointerEvents: switchingBusinessId ? "none" : "auto",
                  }}
                  onClick={() => switchToBusiness(b.id)}
                >
                  {switchingBusinessId === b.id ? t("Перемикаю…") : t("Перемкнутись")}
                </div>
              </div>
            ))}
          </div>
        )}
        {!linkBusinessFormOpen ? (
          <div
            className="nav-item"
            style={{ display: "inline-flex", border: "1px solid var(--border)" }}
            onClick={() => {
              setLinkBusinessFormOpen(true);
              setLinkBusinessError(null);
            }}
          >
            <Plus size={13} style={{ marginRight: 4 }} /> {t("Додати ще один бізнес")}
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              className="cost-input"
              style={{ minWidth: 160, flex: 1 }}
              placeholder={t("Назва бізнесу")}
              value={linkBusinessName}
              onChange={(e) => setLinkBusinessName(e.target.value)}
            />
            <input
              className="cost-input"
              style={{ minWidth: 200, flex: 1 }}
              placeholder={t("Email, телефон або Telegram (@юзернейм)")}
              value={linkBusinessContact}
              onChange={(e) => setLinkBusinessContact(e.target.value)}
            />
            <PasswordInput
              className="cost-input"
              style={{ minWidth: 160, flex: 1 }}
              placeholder={t("Пароль")}
              value={linkBusinessPassword}
              onChange={(e) => setLinkBusinessPassword(e.target.value)}
            />
            <div
              className="nav-item"
              style={{ display: "inline-flex", opacity: linkBusinessBusy ? 0.5 : 1, pointerEvents: linkBusinessBusy ? "none" : "auto" }}
              onClick={submitLinkBusiness}
            >
              {linkBusinessBusy ? t("Створюю…") : t("Створити")}
            </div>
            <div className="nav-item" style={{ display: "inline-flex" }} onClick={() => setLinkBusinessFormOpen(false)}>
              {t("Скасувати")}
            </div>
            {linkBusinessError && <span style={{ fontSize: 11.5, color: "var(--red)", width: "100%" }}>{linkBusinessError}</span>}
          </div>
        )}
      </div>
      )}
    </>
  );
}
