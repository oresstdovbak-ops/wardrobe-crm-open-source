import { X } from "lucide-react";
import { KeycapLogo } from "../components/logos.jsx";

// Розмітка блоку BillingWarningModal — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; BillingWarningModal нічого не зберігає сам.
export function BillingWarningModal({
  billing, billingBusy, billingError, billingWarningCopy, billingWarningThreshold, dismissBillingWarning,
  payForSubscription, t,
}) {
  return (
    <div
      className="panel"
      style={{
        // top зсунуто нижче й right трохи більший за .web-fullscreen-btn (App.jsx ~5627:
        // той самий fixed top:12/right:12) — обидва раніше сиділи в точно тій самій точці
        // екрана, і власна кнопка "закрити" цього попапу (absolute top:8/right:8 всередині)
        // буквально збігалась з окремою глобальною кнопкою "На весь екран" (z-index 1001,
        // малює поверх) — клік по видимій іконці міг влучити не в те. 56px — висота
        // fullscreen-кнопки (32px) + її власний відступ (12px) + невеликий запас.
        position: "fixed", top: "max(56px, calc(env(safe-area-inset-top) + 56px))", right: 16, zIndex: 998,
        width: "min(240px, calc(100vw - 24px))", padding: 12, boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
      }}
    >
      <button
        type="button"
        className="icon-btn"
        title={t("Закрити")}
        onClick={dismissBillingWarning}
        style={{ position: "absolute", top: 6, right: 6 }}
      >
        <X size={11} />
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, paddingRight: 18 }}>
        <KeycapLogo size={16} />
        <h2 style={{ fontSize: 12, fontWeight: 600, margin: 0 }}>{billingWarningCopy.title}</h2>
      </div>
      <p style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.45, marginBottom: 10 }}>
        {billingWarningCopy.body}
      </p>
      {/* threshold===30 — це вітальний попап одразу після реєстрації ("Перший місяць —
          безкоштовно"), не попередження про дедлайн. Кнопка "Оплатити" тут була
          нелогічною й лякала свіжого юзера (навіщо платити, якщо щойно сказали "місяць
          безкоштовно") — власник це підмітив на живому тестовому акаунті 2026-09-10.
          Для решти порогів (14/5/0 днів тріалу, і будь-який поріг для вже оплаченої
          підписки — там billingWarningThreshold ніколи не 30, бо TRIAL_WARNING_THRESHOLDS_SUBSCRIBED
          інший набір) кнопка "Оплатити" лишається — там це вже реальний дедлайн. */}
      {!billing.subscriptionActive && billingWarningThreshold === 30 ? (
        <div
          className="nav-item"
          style={{ display: "inline-flex", border: "1px solid var(--border)", justifyContent: "center", width: "100%", fontSize: 11, padding: "6px 0" }}
          onClick={dismissBillingWarning}
        >
          {t("Зрозуміло")}
        </div>
      ) : !billing.subscriptionActive && (
        <div
          className="nav-item"
          style={{
            display: "inline-flex", border: "1px solid var(--border)", justifyContent: "center",
            width: "100%", fontSize: 11, padding: "6px 0",
            opacity: billingBusy ? 0.5 : 1, pointerEvents: billingBusy ? "none" : "auto",
          }}
          onClick={payForSubscription}
        >
          {billingBusy ? t("Переходжу до оплати…") : t("Оплатити {{price}} грн", { price: billing.priceUah })}
        </div>
      )}
      {billingError && <p style={{ fontSize: 10.5, color: "var(--red)", marginTop: 6 }}>{billingError}</p>}
    </div>
  );
}
