import { useState } from "react";
import { api } from "../../lib/api.js";

// Форма «Помилка або пропозиція».
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/FeedbackSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useFeedbackSettings({
  setError, t,
}) {
  const [feedbackType, setFeedbackType] = useState("bug");

 // "bug" | "idea"
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState(null);

  const submitFeedback = async () => {
    if (!feedbackText.trim()) return;
    setFeedbackSending(true);
    setFeedbackNotice(null);
    try {
      await api("/api/feedback", {
        method: "POST",
        body: JSON.stringify({ type: feedbackType, text: feedbackText.trim() }),
      });
      setFeedbackText("");
      setFeedbackNotice(
        feedbackType === "bug"
          ? t("Дякуємо! Повідомлення про помилку надіслано.")
          : t("Дякуємо! Пропозицію надіслано.")
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setFeedbackSending(false);
    }
  };

  return {
    feedbackNotice, feedbackSending, feedbackText, feedbackType, setFeedbackText, setFeedbackType, submitFeedback,
  };
}
