import { useEffect, useState } from "react";
import { api } from "../lib/api.js";

// Стан і дії домену, якими користується лише Sidebar, TitleBar, InstallBanner, InstallModal, ContextMenu. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useShellDomain({
  business, isElectron, isMember, isStandalone, member, orders, products, setChatCategoryTab,
  setInstallBannerDismissed, setServerNotifs, setTab, setWasStandaloneOnFullscreenEnter, t,
}) {
  // Власник — завжди повний доступ; менеджер без явного дозволу на розділ — false.
  const can = (section) => !isMember || !!member.permissions?.[section];
  const [winState, setWinState] = useState({ isMaximized: false, isFullScreen: false });

  useEffect(() => {
    return window.windowControls?.onStateChange(setWinState);
  }, []);

  // Банер "встанови застосунок" — desktop-варіант пропонує поділитись посиланням на телефон
  // або встановити на цей ноутбук (якщо браузер підтримує beforeinstallprompt — лише Chrome/
  // Edge), мобільний — встановити з телефону (Android нативним prompt, iOS Safari програмного
  // встановлення взагалі не має, лише інструкція "Поділитися → На початковий екран"). Один
  // прапорець закриття на обидва варіанти — це той самий банер, просто різний контент.
  // Ліниве початкове значення читає window.__pwaInstallPrompt (index.html, інлайн-скрипт у
  // <head> — виконується задовго до монтування React) замість setInstallPromptEvent(...) у
  // тілі useEffect нижче: react-hooks/set-state-in-effect навмисно забороняє синхронний
  // setState прямо в тілі ефекту (може каскадувати зайві рендери) — початкове значення стейту
  // це той самий результат без порушення правила.
  const [installPromptEvent, setInstallPromptEvent] = useState(() =>
    typeof window !== "undefined" ? window.__pwaInstallPrompt : null
  );
  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  useEffect(() => {
    if (isElectron) return;
    const onPrompt = (e) => {
      e.preventDefault();
      window.__pwaInstallPrompt = e;
      setInstallPromptEvent(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, [isElectron]);

  const dismissInstallBanner = () => {
    setInstallBannerDismissed(true);
    localStorage.setItem("wardrobe_install_banner_dismissed", "1");
  };

  const triggerInstallPrompt = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  // iOS Safari (і Safari взагалі) НЕ підтримує Fullscreen API для звичайних сторінок —
  // це обмеження самого браузера, requestFullscreen() там мовчки нічого не робить
  // незалежно від коду (перевірено: document.fullscreenEnabled === false). Єдиний реальний
  // спосіб прибрати на iPhone адресний рядок і "Поділитися" знизу — застосунок, встановлений
  // на головний екран (там Safari взагалі не показує свій інтерфейс). Тому кнопка тут не
  // прикидується, що вміє повний екран там, де фізично не може — веде до встановлення.
  const fullscreenSupported = typeof document !== "undefined" && !!document.fullscreenEnabled;
  const toggleWebFullscreen = () => {
    if (fullscreenSupported) {
      if (document.fullscreenElement) document.exitFullscreen();
      else {
        // Знімок isStandalone РІВНО зараз, до того як сам вхід у фулскрін зіб'є matchMedia
        // display-mode (standalone → fullscreen) — installedContext вище звіряється саме на
        // це значення, а не на голий webFullscreen (інакше банер/кнопка ховались би і для
        // звичайної вкладки браузера, не тільки для вже встановленого застосунку).
        setWasStandaloneOnFullscreenEnter(isStandalone);
        document.documentElement.requestFullscreen().catch(() => {});
      }
      return;
    }
    localStorage.removeItem("wardrobe_install_banner_dismissed");
    setInstallBannerDismissed(false);
  };

  // execCommand застарілий, але лишається найпростішим надійним способом працювати саме
  // з тим інпутом/виділенням, яке реально активне в DOM (включно з тим, щоб React-контрольовані
  // поля коректно підхопили зміну через свій onChange) — Electron це підтримує повністю.
  const contextMenuCopy = () => document.execCommand("copy");
  const contextMenuCut = () => document.execCommand("cut");
  const contextMenuPaste = () => document.execCommand("paste");
  const contextMenuSelectAll = () => {
    const active = document.activeElement;
    if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) {
      active.select();
    } else {
      const range = document.createRange();
      range.selectNodeContents(document.body);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };
  const [notifOpen, setNotifOpen] = useState(false);

  // Ключ включає поточне значення (напр. "stock:3"), а не просто категорію — щоб клік
  // прибирав саме цей стан сповіщення, але вона з'явилась знову, якщо ситуація зміниться
  // (стало вже 4 товари без залишку, а не знову ті самі 3). Зберігається в localStorage,
  // щоб прибране сповіщення не верталось після перезавантаження сторінки.
  const notifStorageKey = business?.id ? `wardrobe_dismissed_notifs_${business.id}` : null;
  const [dismissedNotifs, setDismissedNotifs] = useState(() => {
    if (!notifStorageKey) return new Set();
    try {
      const raw = localStorage.getItem(notifStorageKey);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    if (!notifStorageKey) return;
    localStorage.setItem(notifStorageKey, JSON.stringify(Array.from(dismissedNotifs)));
  }, [dismissedNotifs, notifStorageKey]);
  const markServerNotifRead = async (id) => {
    setServerNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await api(`/api/notifications/${id}`, { method: "PATCH", body: JSON.stringify({ read: true }) });
    } catch {
      // Не критично й без банера: якщо сервер не прийняв, чергове опитування сповіщень
      // (раз на хвилину, loadServerNotifs у Dashboard) поверне справжній стан.
    }
  };
  const markAllServerNotifsRead = async () => {
    setServerNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api("/api/notifications/read-all", { method: "POST" });
    } catch {
      // Не критично й без банера: якщо сервер не прийняв, чергове опитування сповіщень
      // (раз на хвилину, loadServerNotifs у Dashboard) поверне справжній стан.
    }
  };
  const deleteServerNotif = async (id) => {
    setServerNotifs((prev) => prev.filter((n) => n.id !== id));
    try {
      await api(`/api/notifications/${id}`, { method: "DELETE" });
    } catch {
      // Не критично й без банера: якщо сервер не прийняв, чергове опитування сповіщень
      // (раз на хвилину, loadServerNotifs у Dashboard) поверне справжній стан.
    }
  };

  // "Потребує уваги" — панель сповіщень лише всередині CRM (без email/telegram), збирає
  // те, що вже є в даних, але ніде не видно одним поглядом: прострочені виплати дроперам,
  // розбіжність суми накладеного платежу (codMismatch раніше взагалі не показувався в UI)
  // і від'ємний/нульовий залишок товару.
  const duePayoutCount = orders.filter(
    (o) => o.status === "delivered" && o.payoutAmount && o.payoutStatus === "pending"
  ).length;
  const codMismatchCount = orders.filter((o) => o.codMismatch).length;
  const lowStockProducts = products.filter((p) => (p.stock ?? 0) <= 0);
  const needsAttention = [
    duePayoutCount > 0 && {
      key: `payouts:${duePayoutCount}`,
      text: t("Виплати дроперам, що чекають: {{n}}", { n: duePayoutCount }),
      onClick: () => {
        setTab("chats");
        setChatCategoryTab("partner");
        setNotifOpen(false);
      },
    },
    codMismatchCount > 0 && {
      key: `cod:${codMismatchCount}`,
      text: t("Розбіжність суми накладеного платежу: {{n}}", { n: codMismatchCount }),
      onClick: () => {
        setTab("novaposhta");
        setNotifOpen(false);
      },
    },
    lowStockProducts.length > 0 && {
      key: `stock:${lowStockProducts.length}`,
      text: t("Товарів без залишку на складі: {{n}}", { n: lowStockProducts.length }),
      onClick: () => {
        setTab("products");
        setNotifOpen(false);
      },
    },
  ]
    .filter(Boolean)
    .filter((item) => !dismissedNotifs.has(item.key));

  return {
    can, contextMenuCopy, contextMenuCut, contextMenuPaste, contextMenuSelectAll, deleteServerNotif,
    dismissInstallBanner, fullscreenSupported, installPromptEvent, isIOS, markAllServerNotifsRead,
    markServerNotifRead, needsAttention, notifOpen, setDismissedNotifs, setNotifOpen, toggleWebFullscreen,
    triggerInstallPrompt, winState,
  };
}
