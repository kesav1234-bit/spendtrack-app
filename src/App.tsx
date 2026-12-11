import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Layout } from './components/Layout';
import { TransactionModal } from './components/TransactionModal';
import { AuthPage } from './components/AuthPage';
import { OpeningIntro } from './components/OpeningIntro';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AboutUsPage } from './pages/AboutUsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { DashboardPage } from './pages/DashboardPage';
import { InvestmentsPage } from './pages/InvestmentsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import type { AppPage } from './types/finance';

const SpendTrackShell: React.FC = () => {
  const [page, setPage] = useState<AppPage>('dashboard');
  const { isLoading, loadError } = useFinance();
  const { logout } = useAuth();
  const { theme } = useTheme();
  const themeClass = theme === 'dark' ? 'app-shell-dark' : 'app-shell-light';

  if (isLoading) {
    return (
      <div className={`app-theme-root grid min-h-screen place-items-center text-sm font-medium ${themeClass} ${theme === 'light' ? 'bg-[#f4f7f6] text-slate-600' : ''}`}>
        Loading your account data...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={`app-theme-root grid min-h-screen place-items-center p-6 ${themeClass} ${theme === 'light' ? 'bg-[#f4f7f6]' : ''}`}>
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">Could not load your account</h1>
          <p className="mt-2 text-sm text-rose-700">{loadError}</p>
          <button type="button" onClick={logout} className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            Back to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-theme-root min-h-screen ${theme === 'dark' ? 'app-shell-dark' : 'app-shell-light'}`}>
      <Layout currentPage={page} onNavigate={setPage}>
        {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
        {page === 'transactions' && <TransactionsPage />}
        {page === 'investments' && <InvestmentsPage />}
        {page === 'budgets' && <BudgetsPage />}
        {page === 'settings' && <SettingsPage />}
        {page === 'about' && <AboutUsPage />}
        {page === 'profile' && <ProfilePage />}
      </Layout>
      <TransactionModal />
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ThemeProvider>
  );
}

function AppShell() {
  const { activeUser } = useAuth();
  const [authVisible, setAuthVisible] = useState(false);

  const openAuth = () => {
    if (
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      typeof document.startViewTransition === 'function'
    ) {
      document.startViewTransition(() => {
        flushSync(() => setAuthVisible(true));
      });
      return;
    }

    setAuthVisible(true);
  };

  useEffect(() => {
    if (!activeUser) setAuthVisible(false);
  }, [activeUser]);

  if (!activeUser) {
    return authVisible
      ? <AuthPage />
      : <OpeningIntro onComplete={openAuth} />;
  }

  return (
    <FinanceProvider userId={activeUser.id}>
      <SpendTrackShell />
    </FinanceProvider>
  );
}

export default App;
