import { Bell, Sparkles } from "lucide-react";
import { TelegramLogo } from "../../components/logos.jsx";

// Куди надсилати сповіщення власнику і повідомлення клієнтів у Telegram.
// Частина вкладки «Налаштування»: лише розмітка, стан і обробники приходять пропсами.
export function NotificationsSection({
  business, connectedTypes, isMember, notifyIncomingViaTelegram, notifyViaJarvis, notifyViaTelegram,
  savingNotifyChannels, t, toggleNotifyChannel, unlinkOwnerTelegram,
}) {
  return (
    <>
      {/* Раніше це був один розділ під заголовком "Дані для ШІ" разом з панеллю вище —
          довгий список підрозділів (сповіщення, пересилка, автовітання) під заголовком,
          який стосувався лише текстового поля над ними, вводив в оману й виглядав
          суцільною купою. Розбито на окремі панелі — той самий підхід, що вже
          використовується для сусідньої "Автоповідомлення клієнту при відправці". */}
      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Bell size={15} /> {t("Куди надсилати важливі сповіщення")}
          </div>
          {savingNotifyChannels && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
          <p className="panel-note" style={{ margin: "6px 0 12px", lineHeight: 1.5 }}>
            {t("Напр.: автопілот оформив ТТН, дроперу пора платити. Такі події завжди з'являються в дзвіночку CRM — тут додатково обери, куди їх дублювати.")}
          </p>
          {/* Найчастіша плутанина: власник уже прив'язав Telegram у "Профіль" (для входу/
              відновлення пароля, платформний бот, telegramConfirmed) і вважає питання
              закритим — але сповіщення нижче залежать від ІНШОЇ прив'язки
              (ownerTelegramChatId, команда "/сповіщення" ВЛАСНОМУ боту з "Інтеграцій").
              Явно розводимо це тут, а не лише сподіваємось, що знайдуть різницю самі. */}
          <p className="panel-note" style={{ margin: "0 0 12px", lineHeight: 1.5, fontSize: 11, opacity: 0.8 }}>
            {t("⚠️ Це ІНША прив'язка, ніж «Telegram підтверджено» в Профілі (той — лише для входу/відновлення пароля). Тут потрібен твій ВЛАСНИЙ бот з «Інтеграцій» і команда «/сповіщення», написана саме йому.")}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div
              className={`nav-item ${notifyViaJarvis ? "active" : ""}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                border: "1px solid var(--border)",
                opacity: savingNotifyChannels ? 0.5 : 1,
                pointerEvents: savingNotifyChannels ? "none" : "auto",
              }}
              onClick={() => toggleNotifyChannel("jarvis", !notifyViaJarvis)}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Sparkles size={13} /> {t("Прямо в CRM через Jarvis")}
              </span>
              <span style={{ fontSize: 11 }}>{notifyViaJarvis ? t("Увімкнено") : t("Вимкнено")}</span>
            </div>
            <div
              className={`nav-item ${notifyViaTelegram ? "active" : ""}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                border: "1px solid var(--border)",
                opacity: savingNotifyChannels ? 0.5 : 1,
                pointerEvents: savingNotifyChannels ? "none" : "auto",
              }}
              onClick={() => toggleNotifyChannel("telegram", !notifyViaTelegram)}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <TelegramLogo size={13} /> {t("В особистий Telegram")}
              </span>
              <span style={{ fontSize: 11 }}>{notifyViaTelegram ? t("Увімкнено") : t("Вимкнено")}</span>
            </div>
          </div>
          {/* Вмикання цього перемикача саме по собі НІЧОГО не прив'язує — реальна доставка в
              Telegram запрацює лише після команди "/сповіщення" боту (нижче). Без цього
              попередження власник вмикав перемикач, вважав питання закритим, а сповіщення
              й далі тихо йшли лише в CRM (через notifyImportantViaJarvis, який лишається
              увімкненим за замовчуванням) — і виглядало це як "просив Telegram, а воно в CRM". */}
          {notifyViaTelegram && !business?.ownerTelegramLinked && (
            <p
              className="panel-note"
              style={{ marginTop: 10, lineHeight: 1.5, fontSize: 11, color: "var(--amber)", display: "flex", gap: 6, alignItems: "flex-start" }}
            >
              <span>⚠️</span>
              <span>
                {t("Перемикач сам по собі ще не прив'язує Telegram — поки не напишеш боту команду \"/сповіщення\" (інструкція нижче), сповіщення й далі йтимуть лише в дзвіночок CRM.")}
              </span>
            </p>
          )}
          <p className="panel-note" style={{ marginTop: 10, lineHeight: 1.5, fontSize: 11 }}>
            {business?.ownerTelegramLinked ? (
              <>
                {t("✅ Особистий Telegram прив'язано.")}{" "}
                <span style={{ color: "var(--red)", cursor: "pointer" }} onClick={unlinkOwnerTelegram}>
                  {t("Відв'язати")}
                </span>
              </>
            ) : connectedTypes.has("telegram") ? (
              t('Щоб отримувати сповіщення в Telegram: напиши своєму підключеному боту команду "/сповіщення" зі свого особистого Telegram (не з чату клієнта).')
            ) : (
              t("Спершу підключи бота Telegram у вкладці «Інтеграції», тоді напиши йому команду \"/сповіщення\" зі свого особистого Telegram.")
            )}
          </p>
      </div>
      )}

      {!isMember && (
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <TelegramLogo size={15} /> {t("Повідомлення клієнтів у Telegram")}
          </div>
          {savingNotifyChannels && <div className="panel-note">{t("Зберігаю…")}</div>}
        </div>
          <p className="panel-note" style={{ margin: "6px 0 12px", lineHeight: 1.5 }}>
            {t("Кожне нове повідомлення клієнта (OLX, Instagram, Prom — усі акаунти) пересилається в той самий особистий Telegram. Повідомлення з самого Telegram нікуди не дублюються — вони й так вже там. Щоб відповісти — зроби Reply прямо на переслане повідомлення в Telegram, і відповідь піде клієнту в потрібний чат і акаунт.")}
          </p>
          <div
            className={`nav-item ${notifyIncomingViaTelegram ? "active" : ""}`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              border: "1px solid var(--border)",
              opacity: savingNotifyChannels ? 0.5 : 1,
              pointerEvents: savingNotifyChannels ? "none" : "auto",
            }}
            onClick={() => toggleNotifyChannel("incomingChats", !notifyIncomingViaTelegram)}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <TelegramLogo size={13} /> {t("Пересилати нові повідомлення клієнтів")}
            </span>
            <span style={{ fontSize: 11 }}>{notifyIncomingViaTelegram ? t("Увімкнено") : t("Вимкнено")}</span>
          </div>
          {notifyIncomingViaTelegram && !business?.ownerTelegramLinked && (
            <p
              className="panel-note"
              style={{ marginTop: 10, lineHeight: 1.5, fontSize: 11, color: "var(--amber)", display: "flex", gap: 6, alignItems: "flex-start" }}
            >
              <span>⚠️</span>
              <span>{t("Прив'яжи особистий Telegram (розділ вище), інакше пересилати нікуди.")}</span>
            </p>
          )}
      </div>
      )}
    </>
  );
}
