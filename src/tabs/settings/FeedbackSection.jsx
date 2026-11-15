import { Bug, MessageSquarePlus, Sparkles } from "lucide-react";

// Форма «Помилка або пропозиція».
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function FeedbackSection({
  feedbackNotice, feedbackSending, feedbackText, feedbackType, setFeedbackText, setFeedbackType, submitFeedback, t,
}) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <MessageSquarePlus size={15} /> {t("Помилка або пропозиція")}
        </div>
      </div>
      <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
        {t(
          "Опиши, що сталось або що хотілось би додати. Якщо це помилка — виправимо. Якщо це пропозиція — обговоримо, як і чи варто це робити."
        )}
      </p>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <div
          className={`nav-item ${feedbackType === "bug" ? "active" : ""}`}
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => setFeedbackType("bug")}
        >
          <Bug size={13} style={{ marginRight: 5 }} /> {t("Помилка (баг)")}
        </div>
        <div
          className={`nav-item ${feedbackType === "idea" ? "active" : ""}`}
          style={{ display: "inline-flex", border: "1px solid var(--border)" }}
          onClick={() => setFeedbackType("idea")}
        >
          <Sparkles size={13} style={{ marginRight: 5 }} /> {t("Пропозиція")}
        </div>
      </div>
      <textarea
        className="cost-input"
        style={{ width: "100%", minHeight: 90, padding: 10, resize: "vertical", fontFamily: "inherit" }}
        placeholder={
          feedbackType === "bug"
            ? t("Що сталось? Що очікував(-ла) побачити замість цього?")
            : t("Яку функцію хотілось би додати і навіщо?")
        }
        value={feedbackText}
        onChange={(e) => setFeedbackText(e.target.value)}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
        <div
          className="nav-item"
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            opacity: feedbackSending || !feedbackText.trim() ? 0.5 : 1,
            pointerEvents: feedbackSending || !feedbackText.trim() ? "none" : "auto",
          }}
          onClick={submitFeedback}
        >
          {feedbackSending ? t("Надсилаю…") : t("Надіслати")}
        </div>
        {feedbackNotice && (
          <span style={{ fontSize: 12, color: "var(--green)" }}>{feedbackNotice}</span>
        )}
      </div>
    </div>
  );
}
