import { MessageCircle, X } from "lucide-react";

// Переписки по лістингах і вікно активної переписки.
// Частина вкладки «Ринок»: лише розмітка, стан і обробники приходять пропсами.
export function MarketConversations({
  activeConversation, business, conversationMessages, conversations, messageText, openConversation,
  sendMarketplaceMessage, setActiveConversation, setMessageText, t,
}) {
  return (
    <>
      {conversations.length > 0 && (
        <>
          <h2 className="section-label">
            {t("Переписки")} <span className="section-count">{conversations.length}</span>
          </h2>
          <div className="panel" style={{ padding: 0, marginBottom: 14 }}>
            {conversations.map((c) => (
              <div
                key={`${c.listingId}:${c.otherBusinessId}`}
                className="conversation-item"
                onClick={() => openConversation(c.listingId, c.otherBusinessId, c.otherBusinessName)}
              >
                <div className="conversation-avatar">
                  <MessageCircle size={15} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="chat-name" style={{ fontWeight: c.unreadCount > 0 ? 700 : 500 }}>
                    {c.otherBusinessName} <span style={{ color: "var(--text-faint)" }}>· {c.listingName}</span>
                  </div>
                  <div
                    className="chat-msg"
                    style={{
                      fontWeight: c.unreadCount > 0 ? 600 : 400,
                      color: c.unreadCount > 0 ? "var(--text)" : "var(--text-muted)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {c.lastMessage}
                  </div>
                </div>
                {c.unreadCount > 0 && <span className="unread-badge">{c.unreadCount}</span>}
              </div>
            ))}
          </div>
        </>
      )}

      {activeConversation && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 13 }}>
              {activeConversation.otherBusinessName}
            </strong>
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
    </>
  );
}
