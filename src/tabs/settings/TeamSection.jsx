import { Star, Users, X } from "lucide-react";

// Перевірені бізнеси (лише власник платформи) і команда менеджерів.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function TeamSection({
  adminBusinesses, adminSearch, inviteEmail, inviteError, inviteMember, inviteNotice, invitePermissions,
  inviteSending, isMember, members, removeMember, searchAdminBusinesses, setInviteEmail, setInvitePermissions, t,
  toggleBusinessVerified, updateMemberPermission,
}) {
  return (
    <>
      {!isMember && adminBusinesses !== null && (
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Star size={15} /> {t("Перевірені бізнеси (адмін)")}
            </div>
          </div>
          <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
            {t("Ручна позначка «перевірений» для бізнесів на Ринку — видно лише тобі як власнику платформи.")}
          </p>
          <input
            className="cost-input"
            style={{ width: "100%", marginBottom: 10 }}
            placeholder={t("Пошук за назвою чи поштою…")}
            value={adminSearch}
            onChange={(e) => searchAdminBusinesses(e.target.value)}
          />
          <div style={{ maxHeight: 300, overflowY: "auto" }}>
            {adminBusinesses.map((b) => (
              <div key={b.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                <div>
                  <div style={{ fontSize: 13 }}>{b.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{b.email}</div>
                </div>
                <div
                  className={`nav-item ${b.verified ? "active" : ""}`}
                  style={{ display: "inline-flex", fontSize: 11, padding: "3px 8px", border: "1px solid var(--border)" }}
                  onClick={() => toggleBusinessVerified(b.id, !b.verified)}
                >
                  {b.verified ? t("Перевірено ✓") : t("Позначити перевіреним")}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isMember && (
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Users size={15} /> {t("Команда")}
            </div>
          </div>
          <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
            {t("Запроси менеджера поштою і обери, до яких розділів йому відкрити доступ. Налаштування, Інтеграції та керування командою завжди лишаються тільки в тебе.")}
          </p>

          {members.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              {members.map((m) => (
                <div key={m.id} style={{ borderBottom: "1px solid var(--border)", padding: "10px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{m.name || m.email}</div>
                      <div style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
                        {m.email} · {m.status === "active" ? t("активний") : t("очікує запрошення")}
                      </div>
                    </div>
                    <button className="icon-btn" title={t("Прибрати")} onClick={() => removeMember(m.id, m.email)}>
                      <X size={12} />
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {[
                      ["canChats", "Чати"],
                      ["canProducts", "Товари"],
                      ["canNovaPoshta", "Нова Пошта"],
                      ["canMarket", "Ринок"],
                      ["canFinance", "Фінанси"],
                      ["canJarvis", "Jarvis"],
                    ].map(([field, label]) => (
                      <div
                        key={field}
                        className={`nav-item ${m[field] ? "active" : ""}`}
                        style={{ display: "inline-flex", fontSize: 11, padding: "3px 8px", border: "1px solid var(--border)" }}
                        onClick={() => updateMemberPermission(m.id, field, !m[field])}
                      >
                        {field === "canJarvis" ? label : t(label)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 8 }}>{t("Запросити менеджера")}</div>
          <input
            className="cost-input"
            type="email"
            style={{ width: "100%", marginBottom: 10 }}
            placeholder={t("Пошта менеджера")}
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {[
              ["canChats", "Чати"],
              ["canProducts", "Товари"],
              ["canNovaPoshta", "Нова Пошта"],
              ["canMarket", "Ринок"],
              ["canFinance", "Фінанси"],
              ["canJarvis", "Jarvis"],
            ].map(([field, label]) => (
              <div
                key={field}
                className={`nav-item ${invitePermissions[field] ? "active" : ""}`}
                style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 9px", border: "1px solid var(--border)" }}
                title={field === "canJarvis" ? t("Jarvis може діяти в усіх розділах — обирай обережно") : undefined}
                onClick={() => setInvitePermissions((p) => ({ ...p, [field]: !p[field] }))}
              >
                {field === "canJarvis" ? label : t(label)}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              className="nav-item"
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: inviteSending || !inviteEmail.trim() ? 0.5 : 1,
                pointerEvents: inviteSending || !inviteEmail.trim() ? "none" : "auto",
              }}
              onClick={inviteMember}
            >
              {inviteSending ? t("Надсилаю…") : t("Запросити")}
            </div>
            {inviteNotice && <span style={{ fontSize: 12, color: "var(--green)" }}>{inviteNotice}</span>}
            {inviteError && <span style={{ fontSize: 12, color: "var(--red)" }}>{inviteError}</span>}
          </div>
        </div>
      )}
    </>
  );
}
