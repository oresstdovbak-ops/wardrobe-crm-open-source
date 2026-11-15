import { Handshake, X } from "lucide-react";

// Переписки з Ринку по угодах (вкладка «Дропери / Співпраця»).
// Частина вкладки «Чати»: лише розмітка, стан і обробники приходять пропсами.
export function PartnerDealChats({
  activeConversation, askConfirm, business, chatCategoryTab, conversationMessages, conversations, dealsAsDropper,
  dealsAsSupplier, deleteConversation, messageText, openConversation, sendMarketplaceMessage, setActiveConversation,
  setMessageText, t,
}) {
  return (
    <>
      {chatCategoryTab === "partner" && (() => {
        const dealKeys = new Set([
          ...dealsAsDropper.map((d) => `${d.listingId}:${d.supplierBusinessId}`),
          ...dealsAsSupplier.map((d) => `${d.listingId}:${d.dropperBusinessId}`),
        ]);
        const dealConversations = conversations.filter((c) => dealKeys.has(`${c.listingId}:${c.otherBusinessId}`));
        if (dealConversations.length === 0) return null;
        return (
          <div className="panel" style={{ padding: 0, marginBottom: 14 }}>
            <p style={{ fontSize: 11.5, color: "var(--text-faint)", padding: "10px 14px 0" }}>
              {t("Переписки з ринку по угодах (взяв на дроп / у мене взяли)")}
            </p>
            {dealConversations.map((c) => (
              <div
                key={`${c.listingId}:${c.otherBusinessId}`}
                className="chat-item"
                style={{ cursor: "pointer" }}
                onClick={() => openConversation(c.listingId, c.otherBusinessId, c.otherBusinessName)}
              >
                <div className="src-icon" style={{ background: "rgba(227,165,66,0.14)" }}>
                  <Handshake size={15} color="#E3A542" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="chat-name">
                    {c.otherBusinessName}
                    {c.unreadCount > 0 && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 10,
                          background: "var(--amber)",
                          color: "#1a1a1a",
                          borderRadius: 8,
                          padding: "1px 6px",
                        }}
                      >
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="chat-msg">
                    {c.listingName}: {c.lastMessage}
                  </div>
                </div>
                <button
                  className="icon-btn"
                  title={t("Видалити чат (лише в тебе — співрозмовник і далі бачить переписку)")}
                  onClick={(e) => {
                    e.stopPropagation();
                    askConfirm(t("Прибрати цю переписку зі списку? Це лише для тебе — співрозмовник її й далі бачитиме."), () =>
                      deleteConversation(c.listingId, c.otherBusinessId)
                    );
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            {activeConversation && (
              <div style={{ padding: 12, borderTop: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 13 }}>{activeConversation.otherBusinessName}</strong>
                  <button className="icon-btn" onClick={() => setActiveConversation(null)}>
                    <X size={13} />
                  </button>
                </div>
                <div style={{ maxHeight: 220, overflowY: "auto", margin: "10px 0", display: "flex", flexDirection: "column", gap: 6 }}>
                  {conversationMessages.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        alignSelf: m.fromBusinessId === business.id ? "flex-end" : "flex-start",
                        background: "var(--panel-2)",
                        borderRadius: 8,
                        padding: "6px 10px",
                        fontSize: 12.5,
                        maxWidth: "80%",
                      }}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    className="cost-input"
                    style={{ flex: 1 }}
                    placeholder={t("Написати повідомлення…")}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMarketplaceMessage()}
                  />
                  <div className="nav-item" style={{ display: "inline-flex" }} onClick={sendMarketplaceMessage}>
                    {t("Надіслати")}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </>
  );
}
