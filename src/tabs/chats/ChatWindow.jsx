import { X } from "lucide-react";
import { SourceIcon } from "../../components/SourceIcon.jsx";
import { LOCALE_BY_LANG } from "../../i18n.jsx";

// Вікно відкритого чату: історія повідомлень і поле відповіді.
// Частина вкладки «Чати»: лише розмітка, стан і обробники приходять пропсами.
export function ChatWindow({
  activeChat, chatMessageDraft, chatMessages, chatMessagesLoading, chatSendError, lang, sendChatMessage,
  sendingChatMessage, setActiveChat, setChatMessageDraft, t,
}) {
  return (
    <>
      {activeChat && (
        <div className="panel" style={{ marginTop: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
              <SourceIcon source={activeChat.source} size={14} />
              {activeChat.name}
            </strong>
            <button className="icon-btn" onClick={() => setActiveChat(null)}>
              <X size={13} />
            </button>
          </div>
          <div style={{ maxHeight: 320, overflowY: "auto", margin: "10px 0", display: "flex", flexDirection: "column", gap: 6 }}>
            {chatMessagesLoading && (
              <p style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Завантаження…")}</p>
            )}
            {!chatMessagesLoading && chatMessages.length === 0 && (
              <p style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("Повідомлень ще немає.")}</p>
            )}
            {chatMessages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.direction === "out" ? "flex-end" : "flex-start",
                  background: m.direction === "out" ? "rgba(227,165,66,0.14)" : "var(--panel-2)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: 12.5,
                  maxWidth: "80%",
                }}
              >
                {m.text}
                {m.createdAt && (
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text-faint)",
                      marginTop: 3,
                      textAlign: m.direction === "out" ? "right" : "left",
                    }}
                  >
                    {new Date(m.createdAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
          {chatSendError && (
            <div
              style={{
                background: "rgba(229,100,107,0.1)",
                border: "1px solid var(--red)",
                color: "var(--red)",
                borderRadius: 8,
                padding: "8px 10px",
                fontSize: 12,
                marginBottom: 8,
              }}
            >
              {chatSendError}
            </div>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="cost-input"
              style={{ flex: 1 }}
              placeholder={t("Написати повідомлення…")}
              value={chatMessageDraft}
              disabled={sendingChatMessage}
              onChange={(e) => setChatMessageDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendChatMessage()}
            />
            <div
              className="nav-item"
              style={{ display: "inline-flex", opacity: sendingChatMessage ? 0.5 : 1, pointerEvents: sendingChatMessage ? "none" : "auto" }}
              onClick={sendChatMessage}
            >
              {t("Надіслати")}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
