import React from "react";
import { useLang } from "../i18n.jsx";

// Ловить помилку рендеру в піддереві (одна вкладка Dashboard) і показує фолбек-панель
// замість чорного/білого екрана на весь застосунок (чорний екран у проді 18–19.09.2026).
// key={tab} на місці використання — при переході на іншу вкладку React пересоздає це
// піддерево (новий key), і стан помилки автоматично скидається без ручного "onReset".
export class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary] Помилка рендеру вкладки:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const t = this.props.t || ((key) => key);
    // fullScreen — верхня межа навколо всього Dashboard (див. DashboardBoundary нижче): там
    // упала вся сторінка, тож фраза "решта CRM працює" була б неправдою, а сама панель
    // має стояти по центру екрана, а не в кутку порожнього вікна.
    const fullScreen = !!this.props.fullScreen;
    const panel = (
      <div
        className="panel"
        style={{ borderColor: "var(--red)", color: "var(--red)", fontSize: 12.5, ...(fullScreen ? { maxWidth: 460 } : null) }}
      >
        <div className="panel-title" style={{ color: "var(--red)", marginBottom: 6 }}>
          {fullScreen ? t("У CRM сталась помилка") : t("Ця вкладка зламалась")}
        </div>
        <p style={{ marginBottom: 10 }}>
          {fullScreen
            ? t("Спробуй ще раз, а якщо не допоможе — перезавантаж сторінку.")
            : t("Решта CRM працює як звичайно — спробуй ще раз або відкрий іншу вкладку зліва.")}
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn" onClick={() => this.setState({ error: null })}>
            {t("Спробувати ще раз")}
          </button>
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            {t("Перезавантажити сторінку")}
          </button>
        </div>
      </div>
    );
    if (!fullScreen) return panel;
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        {panel}
      </div>
    );
  }
}

// Верхня межа навколо ВСЬОГО Dashboard. Межа навколо вкладок (key={tab}) ловить лише падіння
// дочірніх компонентів, а вміст вкладок написаний прямо в тілі Dashboard: помилка у виразі
// JSX, у тілі функції чи в useEffect самого Dashboard (саме так було 18–19.09.2026:
// setPromSyncNotice(null) в ефекті) вилітає ВИЩЕ за ту межу. Тут її ловимо й показуємо панель
// замість чорного екрана. Окремий компонент — бо App стоїть поза LangProvider і не має useLang.
export function DashboardBoundary({ children }) {
  const { t } = useLang();
  return (
    <ErrorBoundary t={t} fullScreen>
      {children}
    </ErrorBoundary>
  );
}
