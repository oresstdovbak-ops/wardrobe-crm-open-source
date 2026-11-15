import { useEffect, useState } from "react";
import { api } from "../../lib/api.js";

// Перевірені бізнеси (лише власник платформи) і команда менеджерів.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/TeamSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useTeamSettings({
  askConfirm, isMember, loadActivityLog, setError, t, tab,
}) {
  // Адмін-панель "перевірені бізнеси" — видима лише пошті(-ам) з ADMIN_EMAIL на бекенді;
  // для решти /api/admin/businesses просто повертає 403, і панель ніколи не показується.
  const [adminBusinesses, setAdminBusinesses] = useState(null);

 // null = ще не відомо, чи є доступ
  const [adminSearch, setAdminSearch] = useState("");

  const [members, setMembers] = useState([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePermissions, setInvitePermissions] = useState({
    canChats: false,
    canProducts: false,
    canNovaPoshta: false,
    canMarket: false,
    canFinance: false,
    canJarvis: false,
  });
  const [inviteSending, setInviteSending] = useState(false);
  const [inviteNotice, setInviteNotice] = useState(null);
  const [inviteError, setInviteError] = useState(null);

  useEffect(() => {
    if (tab === "settings" && !isMember) loadMembers();
    if (tab === "activitylog" && !isMember) loadActivityLog();
    if (tab === "settings" && !isMember) {
      api("/api/admin/businesses").then(setAdminBusinesses).catch(() => setAdminBusinesses(null));
    }
  }, [tab, isMember]);

  const searchAdminBusinesses = async (q) => {
    setAdminSearch(q);
    try {
      setAdminBusinesses(await api(`/api/admin/businesses${q ? `?search=${encodeURIComponent(q)}` : ""}`));
    } catch {
      // навмисно ігноруємо — це пошук-під-час-набору, не показуємо помилку на кожен символ
    }
  };
  const toggleBusinessVerified = async (id, next) => {
    try {
      await api(`/api/admin/businesses/${id}/verify`, { method: "PATCH", body: JSON.stringify({ verified: next }) });
      setAdminBusinesses((prev) => prev.map((b) => (b.id === id ? { ...b, verified: next } : b)));
    } catch (e) {
      setError(e.message);
    }
  };

  const loadMembers = async () => {
    try {
      const data = await api("/api/members");
      setMembers(data);
    } catch (e) {
      setError(e.message);
    }
  };

  const inviteMember = async () => {
    if (!inviteEmail.trim()) return;
    setInviteSending(true);
    setInviteError(null);
    setInviteNotice(null);
    try {
      await api("/api/members/invite", {
        method: "POST",
        body: JSON.stringify({ email: inviteEmail.trim(), ...invitePermissions }),
      });
      setInviteEmail("");
      setInvitePermissions({
        canChats: false,
        canProducts: false,
        canNovaPoshta: false,
        canMarket: false,
        canFinance: false,
        canJarvis: false,
      });
      setInviteNotice(t("Запрошення надіслано."));
      await loadMembers();
    } catch (e) {
      setInviteError(e.message);
    } finally {
      setInviteSending(false);
    }
  };

  const updateMemberPermission = async (memberId, field, value) => {
    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, [field]: value } : m)));
    try {
      await api(`/api/members/${memberId}`, { method: "PATCH", body: JSON.stringify({ [field]: value }) });
    } catch (e) {
      setError(e.message);
      await loadMembers();
    }
  };

  const removeMember = (memberId, email) => {
    askConfirm(t("Прибрати менеджера «{{email}}» з команди?", { email }), async () => {
      try {
        await api(`/api/members/${memberId}`, { method: "DELETE" });
        setMembers((prev) => prev.filter((m) => m.id !== memberId));
      } catch (e) {
        setError(e.message);
      }
    });
  };

  return {
    adminBusinesses, adminSearch, inviteEmail, inviteError, inviteMember, inviteNotice, invitePermissions,
    inviteSending, members, removeMember, searchAdminBusinesses, setInviteEmail, setInvitePermissions,
    toggleBusinessVerified, updateMemberPermission,
  };
}
