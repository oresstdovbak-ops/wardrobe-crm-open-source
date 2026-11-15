import { useState } from "react";
import { api } from "../../lib/api.js";

// Акаунт (вихід), підписка, профіль бізнесу і прив'язка Telegram для входу.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/AccountSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useAccountSettings({
  business, onBusinessUpdate, setProfileError, t,
}) {
  const [profileName, setProfileName] = useState(business?.name || "");
  const [profileEmail, setProfileEmail] = useState(business?.email || "");
  const [profilePhone, setProfilePhone] = useState(business?.phone || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);

  // Прив'язка Telegram (routes/auth.js POST /telegram-link) — той самий "лист відновлення
  // пароля туди, куди справді дійде" канал, що й на реєстрації, лише додається пізніше з
  // Налаштувань. telegramLinkUrl — поки чекаємо, що власник натисне Start у боті.
  const [telegramLinking, setTelegramLinking] = useState(false);
  const [telegramLinkUrl, setTelegramLinkUrl] = useState(null);
  const [telegramLinkError, setTelegramLinkError] = useState(null);
  const [savingLogo, setSavingLogo] = useState(false);

  const saveProfile = async () => {
    const trimmedName = profileName.trim();
    // Email/телефон обидва необов'язкові тепер (реєстрація приймає будь-який контакт) — не
    // блокуємо збереження, якщо порожні, лише саму назву вимагаємо завжди.
    const trimmedEmail = profileEmail.trim();
    const trimmedPhone = profilePhone.trim();
    if (!trimmedName) return;
    setProfileSaving(true);
    setProfileError(null);
    setProfileNotice(null);
    try {
      const updated = await api("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: trimmedName, ...(trimmedEmail ? { email: trimmedEmail } : {}), ...(trimmedPhone ? { phone: trimmedPhone } : {}) }),
      });
      onBusinessUpdate({ name: updated.name, email: updated.email, phone: updated.phone });
      setProfileNotice(t("Збережено."));
    } catch (e) {
      setProfileError(e.message);
    } finally {
      setProfileSaving(false);
    }
  };

  // Прив'язати Telegram з Налаштувань (незалежно від того, чим власник спершу реєструвався) —
  // відкриває бота в новій вкладці й опитує статус, поки власник не натисне Start там.
  // Той самий крок, що TelegramConfirmScreen на реєстрації, лише пізніше й без блокування
  // решти форми.
  const connectTelegramAuth = async () => {
    setTelegramLinking(true);
    setTelegramLinkError(null);
    try {
      const { telegramLinkUrl: url } = await api("/api/auth/telegram-link", { method: "POST" });
      if (!url) {
        setTelegramLinkError(t("Бот платформи зараз недоступний"));
        return;
      }
      setTelegramLinkUrl(url);
      window.open(url, "_blank");
      // Опитуємо статус кожні 3с до 2х хвилин — довше немає сенсу тримати вкладку відкритою
      // самим, власник побачить кнопку "Прив'язати" знову і зможе спробувати ще раз.
      const deadline = Date.now() + 120000;
      const poll = async () => {
        if (Date.now() > deadline) return;
        try {
          const status = await api("/api/auth/telegram-link-status");
          if (status.confirmed) {
            onBusinessUpdate({ telegramConfirmed: true, telegramUsername: status.telegramUsername });
            setTelegramLinkUrl(null);
            return;
          }
        } catch {
          // мережева похибка одного опитування — не критично, наступне спробує знову
        }
        setTimeout(poll, 3000);
      };
      setTimeout(poll, 3000);
    } catch (e) {
      setTelegramLinkError(e.message);
    } finally {
      setTelegramLinking(false);
    }
  };

  // Стискає аватарку до невеликого квадрата перед base64 (показується лише 26x26 у
  // сайдбарі, тож великий оригінал сенсу не має — тільки роздуває запис у БД).
  const handleLogoUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const scale = Math.max(size / img.width, size / img.height);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const dx = (size - img.width * scale) / 2;
        const dy = (size - img.height * scale) / 2;
        ctx.drawImage(img, dx, dy, img.width * scale, img.height * scale);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        saveLogoUrl(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const saveLogoUrl = async (logoUrl) => {
    setSavingLogo(true);
    setProfileError(null);
    try {
      const updated = await api("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ logoUrl }),
      });
      onBusinessUpdate({ logoUrl: updated.logoUrl });
    } catch (e) {
      setProfileError(e.message);
    } finally {
      setSavingLogo(false);
    }
  };

  return {
    connectTelegramAuth, handleLogoUpload, profileEmail, profileName, profileNotice, profilePhone, profileSaving,
    saveLogoUrl, saveProfile, savingLogo, setProfileEmail, setProfileName, setProfilePhone, telegramLinkError,
    telegramLinking, telegramLinkUrl,
  };
}
