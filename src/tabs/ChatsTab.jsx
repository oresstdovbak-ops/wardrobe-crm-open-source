import { ChatsToolbar } from "./chats/ChatsToolbar.jsx";
import { PartnerDealChats } from "./chats/PartnerDealChats.jsx";
import { ChatsList } from "./chats/ChatsList.jsx";
import { ChatWindow } from "./chats/ChatWindow.jsx";

// Вкладка «Чати»: лише порядок частин. Розмітка частин — у src/tabs/chats/*,
// стан і обробники — у domains/useChatsDomain (+ спільне з Dashboard) і приходять пропсами.
export function ChatsTab(props) {
  const { chatCategoryTab, t } = props;
  return (
    <>
      <p className="page-sub">
        {t("Instagram і Telegram в одному вікні · тег клієнта визначає стадію продажу")}
      </p>

      <ChatsToolbar {...props} />

      <PartnerDealChats {...props} />

      <ChatsList {...props} />

      <p style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 10 }}>
        {chatCategoryTab === "client"
          ? t("Клієнти без номера телефону тегуються вручну — платформа поки не може автоматично ототожнити анонімний профіль IG з профілем TG без спільного ідентифікатора.")
          : t("Дропери — це партнери, які продають твій товар від свого імені. Познач замовлення сумою виплати, і система нагадає, коли товар видано, а виплата ще не зроблена.")}
      </p>

      <ChatWindow {...props} />
    </>
  );
}
