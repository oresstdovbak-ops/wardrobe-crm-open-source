

// Мінілоготипи джерел — замість generic-іконок з lucide-react (Send/MessageCircle/Store
// підходили, поки джерел було 2-3, але з 5+ уже читаються як випадкові смайлики, а не
// бренди). Кожен — самодостатній SVG із власним фірмовим кольором/формою, без градієнтів
// (при 15-22px градієнт однаково непомітний, а плоский колір безпечніший щодо дублікатів
// id при повторному рендері на сторінці).
export function TelegramLogo({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="12" fill="#29A9EA" />
      <path
        d="M5.7 12.1l12.1-4.66c.56-.2 1.05.14.87.98l-2.06 9.7c-.15.7-.56.87-1.13.54l-3.1-2.29-1.5 1.45c-.17.17-.31.31-.62.31l.22-3.1 5.66-5.12c.25-.22-.05-.34-.38-.12l-6.99 4.41-3.02-.94c-.65-.2-.66-.65.14-.96z"
        fill="#fff"
      />
    </svg>
  );
}

export function InstagramLogo({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#C13584" />
      <rect x="6.5" y="6.5" width="11" height="11" rx="3.5" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="16.4" cy="7.6" r="1.1" fill="#fff" />
    </svg>
  );
}

export function PromLogo({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#6C2EB9" />
      <path
        d="M7.5 9.2a4.5 4.5 0 0 1 9 0v.6h1.3l.7 9.2H5.5l.7-9.2h1.3v-.6zm1.8 0v.6h5.4v-.6a2.7 2.7 0 0 0-5.4 0z"
        fill="#fff"
      />
    </svg>
  );
}

export function OlxLogo({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#00C7B7" />
      <text x="12" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill="#fff">
        OLX
      </text>
    </svg>
  );
}

// Справжній логотип Нової Пошти — растровий файл (public/nova-poshta-logo.png), а не
// намальований вручну SVG: спроби відтворити фірмовий знак (4 стрілки, що читаються як
// "Н") координатами вручну виходили недостатньо точними.
export function NovaPoshtaLogo({ size = 15 }) {
  return (
    <img
      src="/nova-poshta-logo.png"
      alt="Нова Пошта"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.25, border: "1px solid var(--border)", objectFit: "cover", display: "block" }}
    />
  );
}

// Checkbox/Rozetka/Kasta/Епіцентр (сторінка "Інтеграції") — до цього показувались
// однаковими сірими lucide-іконками (Receipt/Store), не читались як окремі бренди в
// списку. Спершу тут була вручну перемальована SVG-реконструкція за фото від власника —
// власник справедливо забракував це як "перемальовку" й попросив реальні файли лого.
// Тепер так само, як NovaPoshtaLogo вище: растрові файли (public/*-logo.png), завантажені
// напряму з офіційних джерел (checkbox.ua structured-data, favicon-сервіс Google як проксі
// до реального favicon кожного сайту) — жодної намальованої вручну геометрії.
export function CheckboxLogo({ size = 15 }) {
  return (
    <img
      src="/checkbox-logo.png"
      alt="Checkbox"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.25, objectFit: "cover", display: "block" }}
    />
  );
}

export function RozetkaLogo({ size = 15 }) {
  return (
    <img
      src="/rozetka-logo.png"
      alt="Rozetka"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.25, objectFit: "cover", display: "block" }}
    />
  );
}

export function KastaLogo({ size = 15 }) {
  return (
    <img
      src="/kasta-logo.png"
      alt="Kasta"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.25, objectFit: "cover", display: "block" }}
    />
  );
}

// Claude (Jarvis) у списку інтеграцій — той самий рядок раніше показував generic
// lucide-іконку KeyRound (як і будь-яке інше API-ключ-підключення), а не бренд. Той самий
// підхід, що й вище: реальний файл лого (фірмовий "зірковий" символ Anthropic/Claude на
// теракотовому фоні), не намальований вручну.
export function ClaudeLogo({ size = 15 }) {
  return (
    <img
      src="/claude-logo.png"
      alt="Claude"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.25, objectFit: "cover", display: "block" }}
    />
  );
}

export function EpicentrLogo({ size = 15 }) {
  return (
    <img
      src="/epicentr-logo.png"
      alt="Епіцентр"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.25, objectFit: "cover", display: "block" }}
    />
  );
}

// Логотип — клавіатурна клавіша "W": помаранчеве лице, чорні стінки (об'ємний ефект
// через дві накладені прямокутні "плашки" зі зсувом).
// Реальна кейкапа, вигляд майже прямо: рівномірна чорна рамка (боки клавіші)
// з усіх сторін, дуже заокруглені кути, велика буква на помаранчевому лиці.
export function KeycapLogo({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="keycapFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F7B96A" />
          <stop offset="100%" stopColor="#E3821E" />
        </linearGradient>
      </defs>
      {/* Суцільна темна підложка на весь квадрат — без неї кути між заокругленим корпусом і
          рамкою SVG лишались прозорими (то й проявлялось білим на іконці застосунку iOS, де
          прозорість не підтримується). Той самий колір, що й боки клавіші нижче, тож збігається
          з ними в одну товщу рамку — власнику цей вигляд сподобався більше за тонку рамку. */}
      <rect width="100" height="100" fill="#0C0E0B" />
      {/* Чорні боки клавіші — рівномірна рамка з усіх сторін */}
      <rect x="4" y="4" width="92" height="92" rx="28" fill="#0C0E0B" />
      {/* Помаранчеве лице */}
      <rect x="13" y="13" width="74" height="74" rx="20" fill="url(#keycapFace)" />
      <text
        x="50"
        y="70"
        textAnchor="middle"
        fontFamily="'Onest', sans-serif"
        fontWeight="800"
        fontSize="56"
        fill="#0C0E0B"
      >
        W
      </text>
    </svg>
  );
}

// Макет панелі інструментів Chrome/Edge з підсвіченою іконкою "Застосунки" (сітка квадратиків
// з плюсиком) — та сама форма й позиція, що й у реальному браузері: ПРАВОРУЧ ВІД адресного
// рядка, серед інших іконок (зірочка "Обране", пазл розширень), а НЕ всередині самого
// адресного рядка. Використовується в модалці "Завантажити застосунок" (App).
//
// Живий баг №1 (перша версія цієї ілюстрації): малював монітор зі стрілкою вниз усередині
// адресного рядка — власник надіслав реальний скріншот свого Edge: справжня іконка виглядає
// й розташована зовсім інакше (сітка 2x2 + бейдж "+", у панелі інструментів, не в рядку).
// Живий баг №2: текст-інструкція також стверджував, що є запасний шлях через меню ⋮ →
// "Встановити…" — власник перевірив живе меню Edge: такого пункту там просто нема. Обидва
// здогади виправлено за реальним скріншотом, а не за загальними уявленнями про Chrome/Edge UI.
export function BrowserAddressBarIllustration() {
  return (
    <svg viewBox="0 0 200 44" width="100%" style={{ display: "block", maxWidth: 220 }} aria-hidden="true">
      <rect x="0.5" y="2.5" width="199" height="34" rx="8" fill="var(--panel-2)" stroke="var(--border)" />
      {/* Підсвічена іконка "Застосунки" — сітка 2x2 + бейдж "+" знизу-праворуч */}
      <circle cx="34" cy="19" r="15" fill="none" stroke="var(--amber)" strokeWidth="2" />
      <rect x="26" y="11" width="7" height="7" rx="1.6" fill="none" stroke="var(--amber)" strokeWidth="1.5" />
      <rect x="35" y="11" width="7" height="7" rx="1.6" fill="none" stroke="var(--amber)" strokeWidth="1.5" />
      <rect x="26" y="20" width="7" height="7" rx="1.6" fill="none" stroke="var(--amber)" strokeWidth="1.5" />
      <rect x="35" y="20" width="7" height="7" rx="1.6" fill="none" stroke="var(--amber)" strokeWidth="1.5" />
      <circle cx="43" cy="28" r="6" fill="var(--panel-2)" stroke="var(--amber)" strokeWidth="1.3" />
      <path d="M43 25.5 v5 M40.5 28 h5" stroke="var(--amber)" strokeWidth="1.3" strokeLinecap="round" />
      {/* Сусідні іконки панелі інструментів (зірочка "Обране", пазл розширень) — приглушені,
          лише для контексту "це одна з кількох іконок у ряд", без претензії на пікселі. */}
      <circle cx="100" cy="19" r="9" fill="none" stroke="var(--text-faint)" strokeWidth="1.3" />
      <rect x="128" y="10" width="18" height="18" rx="4" fill="none" stroke="var(--text-faint)" strokeWidth="1.3" />
      <circle cx="172" cy="19" r="9" fill="var(--panel)" stroke="var(--text-faint)" strokeWidth="1.3" />
    </svg>
  );
}
