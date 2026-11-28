import { useState, useEffect } from "react";
import { LangProvider, useLang } from "./i18n.jsx";
import { TOKEN_KEY, BUSINESS_KEY, MEMBER_KEY, getToken, clearSession } from "./lib/api.js";
import { DashboardBoundary } from "./components/ErrorBoundary.jsx";
import { LoginScreen, ResetPasswordScreen, AcceptInviteScreen } from "./AuthScreens.jsx";

import { Dashboard } from "./Dashboard.jsx";

// Синхронізує LangProvider з мовою, яку віддав бекенд на бізнесі (напр. одразу
// після входу, якщо мову раніше змінили з іншого пристрою).
function LangSync({ language }) {
  const { setLang } = useLang();
  useEffect(() => {
    if (language) setLang(language);
  }, [language]);
  return null;
}

export default function App() {
  const [session, setSession] = useState(() => {
    const token = getToken();
    const rawBusiness = localStorage.getItem(BUSINESS_KEY);
    const rawMember = localStorage.getItem(MEMBER_KEY);
    return token && rawBusiness
      ? { token, business: JSON.parse(rawBusiness), member: rawMember ? JSON.parse(rawMember) : null }
      : null;
  });
  const [setupSignIn, setSetupSignIn] = useState(false);
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get("resetToken"));
  const [inviteToken] = useState(() => new URLSearchParams(window.location.search).get("inviteToken"));
  const finishAuth = (token, business, member = null) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(BUSINESS_KEY, JSON.stringify(business));
    if (member) localStorage.setItem(MEMBER_KEY, JSON.stringify(member));
    else localStorage.removeItem(MEMBER_KEY);
    window.history.replaceState({}, "", window.location.pathname);
    setSession({ token, business, member });
    setSetupSignIn(false);
  };

  // Коли мову міняють у "Налаштуваннях", тримаємо кешований business (localStorage +
  // сесія) в курсі, щоб після перезавантаження сторінки не відкотилось на стару мову.
  const handleLangChange = (next) => {
    setSession((s) => {
      if (!s) return s;
      const business = { ...s.business, language: next };
      localStorage.setItem(BUSINESS_KEY, JSON.stringify(business));
      return { ...s, business };
    });
  };

  // Той самий підхід для решти полів business (назва/пошта/aiProvider), які можна
  // змінити в "Налаштуваннях" — тримає localStorage-кеш і сесію в курсі без релогіну.
  const handleBusinessUpdate = (patch) => {
    setSession((s) => {
      if (!s) return s;
      const business = { ...s.business, ...patch };
      localStorage.setItem(BUSINESS_KEY, JSON.stringify(business));
      return { ...s, business };
    });
  };

  return (
    <LangProvider initialLang={session?.business?.language} onChange={handleLangChange}>
      <LangSync language={session?.business?.language} />
      {resetToken && !session ? (
        <ResetPasswordScreen resetToken={resetToken} onDone={finishAuth} />
      ) : inviteToken && !session ? (
        <AcceptInviteScreen inviteToken={inviteToken} onDone={finishAuth} />
      ) : !session ? (
        <LoginScreen onAuth={finishAuth} />
      ) : setupSignIn && session.business.isGuest ? (
        <LoginScreen existingSessionToken={session.token} onAuth={finishAuth} onCancel={() => setSetupSignIn(false)} />
      ) : (
        <DashboardBoundary>
        <Dashboard
          business={session.business}
          member={session.member}
          onBusinessUpdate={handleBusinessUpdate}
          onSwitchBusiness={finishAuth}
          onSetupSignIn={() => setSetupSignIn(true)}
          onLogout={() => {
            clearSession();
            setSession(null);
          }}
        />
        </DashboardBoundary>
      )}
    </LangProvider>
  );
}
