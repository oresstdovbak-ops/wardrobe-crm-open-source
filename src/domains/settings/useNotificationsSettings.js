import { useState } from "react";
import { api } from "../../lib/api.js";

// Куди надсилати сповіщення власнику і повідомлення клієнтів у Telegram.
// Стан і дії цієї секції «Налаштувань» (розмітка — tabs/settings/NotificationsSection.jsx). Викликається з
// useSettingsDomain, тобто в Dashboard: стан не скидається при перемиканні вкладок.
export function useNotificationsSettings({
  business, onBusinessUpdate, setError,
}) {
  const [notifyViaJarvis, setNotifyViaJarvis] = useState(business?.notifyImportantViaJarvis ?? true);
  const [notifyViaTelegram, setNotifyViaTelegram] = useState(business?.notifyImportantViaTelegram || false);

  // Окремий перемикач від notifyViaTelegram вище: той — для "важливих" системних подій, цей —
  // пересилка кожного нового вхідного повідомлення клієнта (OLX/Instagram/Telegram, усі
  // акаунти) у той самий особистий Telegram, з можливістю відповісти Reply-ом прямо звідти
  // (lib/telegramRelay.js + webhooks/telegram.js на бекенді). Той самий ownerTelegramChatId —
  // прив'язка одна на обидва канали.
  const [notifyIncomingViaTelegram, setNotifyIncomingViaTelegram] = useState(business?.notifyIncomingChatsViaTelegram || false);
  const [savingNotifyChannels, setSavingNotifyChannels] = useState(false);

  // Канали доставки "важливих" сповіщень (виплата дроперу назріла, автопілот оформив ТТН тощо) —
  // окрім дзвіночка в CRM (завжди), можна дублювати в чат Jarvis і/або в особистий Telegram
  // власника. "incomingChats" — геть інший канал (кожне нове повідомлення клієнта, а не лише
  // важливі події), той самий ownerTelegramChatId, окреме поле на бізнесі. Усі три незалежні.
  const NOTIFY_CHANNEL_FIELD = {
    jarvis: "notifyImportantViaJarvis",
    telegram: "notifyImportantViaTelegram",
    incomingChats: "notifyIncomingChatsViaTelegram",
  };
  const NOTIFY_CHANNEL_SETTER = {
    jarvis: setNotifyViaJarvis,
    telegram: setNotifyViaTelegram,
    incomingChats: setNotifyIncomingViaTelegram,
  };
  const toggleNotifyChannel = async (channel, value) => {
    const field = NOTIFY_CHANNEL_FIELD[channel];
    const localSetter = NOTIFY_CHANNEL_SETTER[channel];
    localSetter(value);
    setSavingNotifyChannels(true);
    try {
      // Мержимо ВЕСЬ результат PATCH, не лише поле, яке щойно міняли — бекенд заразом
      // повертає свіжий ownerTelegramLinked (routes/settings.js), а прив'язку Telegram
      // власник робить ЗЗОВНІ, через бота (команда "/сповіщення"), не через цей запит. Без
      // цього попередження "прив'яжи Telegram" лишалось б застарілим до наступного логіну —
      // єдине місце в застосунку, де business взагалі перечитується з сервера, це логін
      // (localStorage-кеш інакше ніхто не освіжає).
      const updated = await api("/api/settings", { method: "PATCH", body: JSON.stringify({ [field]: value }) });
      onBusinessUpdate(updated);
    } catch (e) {
      localSetter(!value);
      setError(e.message);
    } finally {
      setSavingNotifyChannels(false);
    }
  };

  // Прибрати прив'язку особистого Telegram власника для сповіщень (сама прив'язка робиться
  // з боку Telegram — команда "/сповіщення" боту, webhooks/telegram.js — тут лише скидання).
  const unlinkOwnerTelegram = async () => {
    setSavingNotifyChannels(true);
    try {
      await api("/api/settings", { method: "PATCH", body: JSON.stringify({ ownerTelegramChatId: null }) });
      onBusinessUpdate({ ownerTelegramLinked: false });
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingNotifyChannels(false);
    }
  };

  return {
    notifyIncomingViaTelegram, notifyViaJarvis, notifyViaTelegram, savingNotifyChannels, toggleNotifyChannel,
    unlinkOwnerTelegram,
  };
}
