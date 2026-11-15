import { Users } from "lucide-react";
import { InstagramLogo, TelegramLogo, PromLogo, OlxLogo } from "../components/logos.jsx";

// Іконка + колір джерела чату — спільні для дашборду, списку переписок і шапки
// відкритого чату, щоб додавання нового каналу не вимагало правок у кожному з цих
// місць окремо.
const SOURCE_META = {
  instagram: { Logo: InstagramLogo, bg: "rgba(214,76,140,0.14)" },
  telegram: { Logo: TelegramLogo, bg: "rgba(41,169,234,0.14)" },
  prom: { Logo: PromLogo, bg: "rgba(108,46,185,0.14)" },
  olx: { Logo: OlxLogo, bg: "rgba(0,199,183,0.14)" },
  // Клієнти, занесені через "Налаштування → Імпорт з інших CRM" — не мають реальної
  // переписки/акаунту (Instagram/Telegram), тож без цього запису падали б на дефолт
  // sourceMeta (іконка Telegram), хоча вони прийшли не звідти. Users — уже імпортована
  // lucide-іконка, приймає size як і кастомні *Logo-компоненти вище, окремого SVG не треба.
  imported: { Logo: Users, bg: "rgba(134,140,124,0.14)" },
};

export function sourceMeta(source) {
  return SOURCE_META[source] || SOURCE_META.telegram;
}
