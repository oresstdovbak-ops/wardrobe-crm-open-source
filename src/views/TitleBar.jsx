import { Download, Maximize2, Menu, Minimize2, Minus, X } from "lucide-react";
import { KeycapLogo } from "../components/logos.jsx";

// Розмітка блоку TitleBar — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; TitleBar нічого не зберігає сам.
export function TitleBar({
  fullscreenSupported, isElectron, isStandalone, mobileNavOpen, setMobileNavOpen, t, toggleWebFullscreen,
  webFullscreen, winState,
}) {
  return (
    isElectron ? (
     <div className="app-titlebar">
       <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
         <KeycapLogo size={16} />
         <span style={{ fontFamily: "'Onest', sans-serif", fontWeight: 700 }}>Wardrobe CRM</span>
       </div>
       <div className="titlebar-controls">
         <button
           type="button"
           className="tb-btn"
           title={t("Згорнути")}
           onClick={() => window.windowControls?.minimize()}
         >
           <Minus size={13} />
         </button>
         <button
           type="button"
           className="tb-btn"
           title={winState.isFullScreen || winState.isMaximized ? t("Відновити") : t("Розгорнути")}
           onClick={() => window.windowControls?.maximize()}
         >
           {winState.isFullScreen || winState.isMaximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
         </button>
         <button
           type="button"
           className="tb-btn tb-btn-close"
           title={t("Закрити")}
           onClick={() => window.windowControls?.close()}
         >
           <X size={13} />
         </button>
       </div>
     </div>
   ) : (
     <>
       {/* Ховаємо кнопку лише коли isStandalone І Fullscreen API недоступний (це саме
           iOS Safari, встановлений на головний екран — там і чистити нема чого, весь чужий
           інтерфейс Safari вже сам приховав). На Windows/desktop встановлений PWA теж
           isStandalone, але fullscreenSupported там true — нативна кнопка "розгорнути" у
           шапці Chrome/Edge лише maximize (таскбар лишається), тож саме тут кнопка й
           потрібна: requestFullscreen() ховає і таскбар. Було `!isStandalone` — ховало
           кнопку і на десктопі, де вона єдиний спосіб прибрати таскбар. */}
       {!(isStandalone && !fullscreenSupported) && (
         <button
           type="button"
           className="web-fullscreen-btn"
           title={
             !fullscreenSupported
               ? t("Safari не вміє ховати свій інтерфейс — встанови застосунок на головний екран")
               : webFullscreen
               ? t("Вийти з повноекранного режиму")
               : t("На весь екран")
           }
           onClick={toggleWebFullscreen}
         >
           {!fullscreenSupported ? <Download size={15} /> : webFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
         </button>
       )}
       {/* Гамбургер — лише на вузьких екранах (сховано на десктопі через CSS нижче), бо на
           мобільному сайдбар більше не в потоці, немає іншого способу його відкрити. Коли
           шухляда вже відкрита — сама кнопка не рендериться (закриття через тап на затемнення
           чи вибір пункту меню), інакше вона накладалась би на "шапку" відкритого сайдбару. */}
       {!mobileNavOpen && (
         <button
           type="button"
           className="mobile-hamburger-btn"
           title={t("Меню")}
           onClick={() => setMobileNavOpen(true)}
         >
           <Menu size={18} />
         </button>
       )}
     </>
   )
  );
}
