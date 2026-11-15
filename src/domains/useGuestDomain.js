import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { GUEST_NAG_REPEAT_MS } from "../lib/config.js";

// Стан і дії домену, якими користується лише GuestRegisterModal, GuestBanner. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useGuestDomain({
  business, dismissBillingWarning, isGuestBusiness, onBusinessUpdate, setGuestModalOpen, setGuestTelegramLinkUrl,
}) {
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [guestPassword, setGuestPassword] = useState("");
  const [guestSubmitting, setGuestSubmitting] = useState(false);
  const [guestError, setGuestError] = useState(null);

  // Легша альтернатива повній реєстрації (власник 2026-09-13: "просто втрачати їх — теж таке
  // собі") — гість, що не готовий заводити пароль, може лише лишити контакт для РУЧНОГО
  // зв'язку (POST /api/auth/leave-contact) — без пароля/назви, один рядок. Не логін-контакт,
  // ніде більше не використовується, крім показу в /platform-admin.
  const hasSoftContact = !!business?.softContact;
  const [guestSoftMode, setGuestSoftMode] = useState(false);
  const [guestSoftContact, setGuestSoftContact] = useState("");
  const [guestSoftSubmitting, setGuestSoftSubmitting] = useState(false);
  const [guestSoftError, setGuestSoftError] = useState(null);
  const [guestSoftDone, setGuestSoftDone] = useState(false);

  // "Перейти до огляду CRM" (не "Надіслати") — власник 2026-09-14: попап має вилізти рівно
  // раз, і після ЦІЄЇ кнопки теж більше не повертатись — не лише після реальної відправки
  // контакту (hasSoftContact нижче). Раніше цей клік просто закривав попап на один раз
  // (closeGuestModal), а 3-хвилинний таймер (GUEST_NAG_REPEAT_MS) все одно відкривав його знову
  // й знову, бо hasSoftContact лишався false — людина, яка явно сказала "не зараз", однаково
  // бачила той самий попап знову за 3 хвилини. localStorage, не бекенд-поле — той самий підхід,
  // що вже є для installBannerDismissed нижче: суто "не набридай МЕНІ на цьому пристрої", не
  // бізнес-дані, які мали б жити на сервері.
  const [guestSoftNagDismissed, setGuestSoftNagDismissed] = useState(
    () => localStorage.getItem("wardrobe_guest_soft_nag_dismissed") === "1"
  );

  useEffect(() => {
    // hasSoftContact — уже лишив контакт цього разу, наполягати ще раз кожні 3 хв більше немає
    // сенсу (banner нижче й так лишається видимим, якщо захоче сам зареєструватись).
    // guestSoftNagDismissed — явно сказав "перейти до огляду CRM" замість лишити контакт.
    if (!isGuestBusiness || hasSoftContact || guestSoftNagDismissed) return;
    // guestSoftMode=true — відкриваємо одразу в режимі "лиши контакт", не повної реєстрації
    // (власник 2026-09-14, див. коментар вище). openGuestRegister нижче явно перемикає назад
    // у повну реєстрацію для того, хто сам натисне "Зареєструватись" у банері.
    // setTimeout(...,0), а не прямий виклик у тілі ефекту — react-hooks/set-state-in-effect
    // (той самий підхід, що й був тут раніше з GUEST_NAG_FIRST_DELAY_MS): 0мс не відчутно
    // людиною як затримка, але формально виносить setState за межі синхронного тіла ефекту.
    const openSoft = () => {
      setGuestSoftMode(true);
      setGuestModalOpen(true);
    };
    const first = setTimeout(openSoft, 0);
    const repeat = setInterval(openSoft, GUEST_NAG_REPEAT_MS);
    return () => {
      clearTimeout(first);
      clearInterval(repeat);
    };
  }, [isGuestBusiness, hasSoftContact, guestSoftNagDismissed]);

  const submitGuestSoftContact = async (e) => {
    e.preventDefault();
    setGuestSoftError(null);
    setGuestSoftSubmitting(true);
    try {
      const data = await api("/api/auth/leave-contact", {
        method: "POST",
        body: JSON.stringify({ contact: guestSoftContact }),
      });
      onBusinessUpdate(data.business);
      setGuestSoftDone(true);
    } catch (err) {
      setGuestSoftError(err.message);
    } finally {
      setGuestSoftSubmitting(false);
    }
  };

  // Закриває попап і скидає його на дефолтний (повна реєстрація) режим — інакше наступне
  // авто-відкриття (GUEST_NAG_REPEAT_MS) могло б показати людині забутий стан "лиш контакт"
  // чи "дякуємо", в якому вона його востаннє закрила.
  const closeGuestModal = () => {
    setGuestModalOpen(false);
    setGuestSoftMode(false);
    setGuestSoftDone(false);
    setGuestSoftError(null);
  };

  // "Перейти до огляду CRM" у режимі "лиши контакт" — на відміну від closeGuestModal вище
  // (X-кнопка/клік по фону — той самий тимчасовий "закрити на цей раз", попап повернеться
  // через GUEST_NAG_REPEAT_MS), ця кнопка — явна відмова людини від пропозиції, тож більше
  // не показуємо попап на цьому пристрої взагалі.
  const dismissGuestSoftNagPermanently = () => {
    setGuestSoftNagDismissed(true);
    localStorage.setItem("wardrobe_guest_soft_nag_dismissed", "1");
    closeGuestModal();
  };

  // Кнопки з банера мають ЗАВЖДИ відкривати попап, навіть коли зверху ще висить попап
  // "перший місяць безкоштовно" (billingWarningCopy) — інакше клік по банеру виглядає так,
  // ніби взагалі нічого не відбулось (guestModalOpen ставав true, але рендер модалки й так
  // гейтиться тим самим !billingWarningCopy, що й авто-нагадування, — власник підмітив
  // 2026-09-14 живим тестом). dismissBillingWarning тут безпечний no-op, якщо той попап і
  // так не показаний.
  const openGuestRegister = () => {
    dismissBillingWarning();
    // Явно вимикаємо soft-режим — авто-нагадування тепер за замовчуванням відкриває попап у
    // режимі "лиши контакт" (див. useEffect вище), тож без цього кнопка "Зареєструватись" могла
    // б відкрити не ту форму, якщо востаннє попап показувався в soft-режимі.
    setGuestSoftMode(false);
    setGuestModalOpen(true);
  };

  // Пряма кнопка з банера (не через "Зареєструватись") — людина, яка не хоче реєструватись,
  // навряд чи сама здогадається натиснути кнопку реєстрації, щоб знайти легшу альтернативу
  // (власник підмітив 2026-09-14). Відкриває той самий попап одразу в режимі "лиши контакт".
  const openGuestSoftContact = () => {
    dismissBillingWarning();
    setGuestModalOpen(true);
    setGuestSoftMode(true);
  };

  const submitGuestRegistration = async (e) => {
    e.preventDefault();
    setGuestError(null);
    setGuestSubmitting(true);
    try {
      const data = await api("/api/auth/complete-registration", {
        method: "POST",
        body: JSON.stringify({ name: guestName, contact: guestContact, password: guestPassword }),
      });
      // Той самий businessId, просто вже НЕ isGuest — усе, що людина встигла зробити гостем
      // (товари/клієнти/замовлення), лишається на місці, нічого не перестворюється.
      onBusinessUpdate(data.business);
      // Реальна реєстрація (той самий tier, що й пряма форма LoginScreen нижче, власник
      // 2026-09-14) — eventId той самий, що бекенд уже відправив через Meta CAPI/TikTok Events
      // API (routes/auth.js) — дедуплікація client pixel + server-side події однієї дії.
      if (data.pixelEventId) {
        try {
          window.fbq?.("track", "CompleteRegistration", { value: 30, currency: "UAH" }, { eventID: data.pixelEventId });
          window.ttq?.track("CompleteRegistration", { value: 30, currency: "UAH" }, { event_id: data.pixelEventId });
        } catch {
          // трекінг ніколи не повинен зламати реєстрацію
        }
      }
      if (data.telegramLinkUrl) setGuestTelegramLinkUrl(data.telegramLinkUrl);
      else setGuestModalOpen(false);
    } catch (err) {
      setGuestError(err.message);
    } finally {
      setGuestSubmitting(false);
    }
  };

  return {
    closeGuestModal, dismissGuestSoftNagPermanently, guestContact, guestError, guestName, guestPassword,
    guestSoftContact, guestSoftDone, guestSoftError, guestSoftMode, guestSoftSubmitting, guestSubmitting,
    hasSoftContact, openGuestRegister, openGuestSoftContact, setGuestContact, setGuestName, setGuestPassword,
    setGuestSoftContact, setGuestSoftMode, submitGuestRegistration, submitGuestSoftContact,
  };
}
