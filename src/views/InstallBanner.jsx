import { Download, Monitor, Smartphone, X } from "lucide-react";

// Розмітка блоку InstallBanner — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; InstallBanner нічого не зберігає сам.
export function InstallBanner({
  dismissInstallBanner, installPromptEvent, isIOS, setInstallModalOpen, t,
}) {
  return (
    <div className="install-banner">
      <div className="install-banner-content install-banner-desktop">
        <Monitor size={16} style={{ flexShrink: 0 }} />
        <span>{t("Встанови Wardrobe CRM як застосунок на цей комп'ютер — швидший вхід, своя іконка.")}</span>
        <div className="install-banner-actions">
          {/* Одна кнопка, завжди відкриває модалку з покроковою інструкцією (installModalOpen
              нижче) — власник побачив реальне живе неполадки: не можна покладатись на те, чи
              вискочить нативний installPromptEvent (Chrome/Edge вирішує це самі евристикою),
              тож інструкція — основний шлях, а не кнопка "тільки якщо пощастило". */}
          <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={() => setInstallModalOpen(true)}>
            <Download size={13} style={{ marginRight: 5 }} /> {t("Як встановити")}
          </div>
        </div>
      </div>
      <div className="install-banner-content install-banner-mobile">
        <Smartphone size={16} style={{ flexShrink: 0 }} />
        {isIOS ? (
          <span>{t("Встанови застосунок: кнопка Поділитися внизу екрана → «На початковий екран».")}</span>
        ) : installPromptEvent ? (
          <span>{t("Встанови Wardrobe CRM як застосунок на телефон — швидший вхід, на весь екран.")}</span>
        ) : (
          <span>{t("Встанови застосунок: меню браузера (⋮) → «Додати на головний екран» / «Встановити застосунок».")}</span>
        )}
        {!isIOS && installPromptEvent && (
          <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)", flexShrink: 0 }} onClick={() => setInstallModalOpen(true)}>
            <Download size={13} style={{ marginRight: 5 }} /> {t("Встановити")}
          </div>
        )}
      </div>
      <button type="button" className="install-banner-close" title={t("Закрити")} onClick={dismissInstallBanner}>
        <X size={14} />
      </button>
    </div>
  );
}
