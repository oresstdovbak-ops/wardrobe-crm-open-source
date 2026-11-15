import { useState } from "react";
import { api } from "../../lib/api.js";

// Зміна пароля, відділення відправки Нової Пошти, мова інтерфейсу.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/BasicsSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useBasicsSettings({
  lang, setError, setLang, t,
}) {
  const [savingLang, setSavingLang] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  const saveLanguage = async (next) => {
    if (next === lang) return;
    setSavingLang(true);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ language: next }) });
      setLang(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingLang(false);
    }
  };

  const savePassword = async () => {
    if (!currentPassword || !newPassword) return;
    setPasswordSaving(true);
    setPasswordError(null);
    setPasswordNotice(null);
    try {
      await api("/api/auth/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordNotice(t("Пароль змінено."));
    } catch (e) {
      setPasswordError(e.message);
    } finally {
      setPasswordSaving(false);
    }
  };

  const saveMemberPassword = async () => {
    if (!currentPassword || !newPassword) return;
    setPasswordSaving(true);
    setPasswordError(null);
    setPasswordNotice(null);
    try {
      await api("/api/members/me/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordNotice(t("Пароль змінено."));
    } catch (e) {
      setPasswordError(e.message);
    } finally {
      setPasswordSaving(false);
    }
  };

  return {
    currentPassword, newPassword, passwordError, passwordNotice, passwordSaving, saveLanguage, saveMemberPassword,
    savePassword, savingLang, setCurrentPassword, setNewPassword,
  };
}
