import { KeycapLogo } from "../components/logos.jsx";

// Розмітка блоку BillingPaywall — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; BillingPaywall нічого не зберігає сам.
export function BillingPaywall({
  billing, billingBusy, billingError, payForSubscription, t,
}) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999,
        background: "rgba(12,14,11,0.92)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div className="panel" style={{ maxWidth: 380, textAlign: "center", padding: 28 }}>
        <div style={{ margin: "0 auto 14px", display: "flex", justifyContent: "center" }}>
          <KeycapLogo size={32} />
        </div>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>{t("Безкоштовний період закінчився")}</h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 18 }}>
          {t("Щоб продовжити користуватись Wardrobe CRM — підключи підписку {{price}} грн/міс. Дані нікуди не зникли, все з'явиться одразу після оплати.", { price: billing.priceUah })}
        </p>
        <div
          className="nav-item"
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            justifyContent: "center",
            width: "100%",
            marginBottom: 10,
            opacity: billingBusy ? 0.5 : 1,
            pointerEvents: billingBusy ? "none" : "auto",
          }}
          onClick={payForSubscription}
        >
          {billingBusy ? t("Переходжу до оплати…") : t("Оплатити {{price}} грн", { price: billing.priceUah })}
        </div>
        {billingError && <p style={{ fontSize: 12, color: "var(--red)", marginBottom: 8 }}>{billingError}</p>}
        <p style={{ fontSize: 11, color: "var(--text-faint)" }}>
          {t("Оплата карткою через Монобанк · ")}
          <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text-faint)" }}>{t("умови")}</a>
        </p>
      </div>
    </div>
  );
}
