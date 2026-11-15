

// Розмітка блоку GuestBanner — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; GuestBanner нічого не зберігає сам.
export function GuestBanner({
  hasSoftContact, openGuestRegister, openGuestSoftContact, t,
}) {
  return (
    <div className="install-banner">
      <div className="install-banner-content install-banner-desktop">
        <span>
          {hasSoftContact
            ? t("Дякуємо за контакт — ми зв'яжемось. Дані все ще лише на цьому пристрої, реєстрація закріпить їх остаточно.")
            : t("Це гостьовий режим — дані живуть лише на цьому пристрої. Зареєструйся, щоб не втратити їх.")}
        </span>
        <div className="install-banner-actions">
          <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={openGuestRegister}>
            {t("Зареєструватись")}
          </div>
          {/* Окрема кнопка, не через "Зареєструватись" — той, хто не хоче реєструватись,
              не натисне кнопку реєстрації, щоб знайти легшу альтернативу (2026-09-14). */}
          {!hasSoftContact && (
            <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={openGuestSoftContact}>
              {t("Просто лиши контакт")}
            </div>
          )}
        </div>
      </div>
      <div className="install-banner-content install-banner-mobile">
        <span>
          {hasSoftContact
            ? t("Дякуємо за контакт — ми зв'яжемось. Можеш і зареєструватись, щоб закріпити дані.")
            : t("Гостьовий режим — зареєструйся, щоб не втратити дані.")}
        </span>
        <div className="install-banner-actions" style={{ flexShrink: 0 }}>
          <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={openGuestRegister}>
            {t("Реєстрація")}
          </div>
          {!hasSoftContact && (
            <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)" }} onClick={openGuestSoftContact}>
              {t("Контакт")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
