import React, { useEffect, useRef } from 'react';
import {
  ArrowLeftRight,
  Info,
  LayoutDashboard,
  LogOut,
  PieChart,
  Plus,
  Settings,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import type { AppPage } from '../types/finance';

interface LayoutProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'investments', label: 'Investments', icon: TrendingUp },
  { id: 'budgets', label: 'Budgets', icon: PieChart },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV_ITEMS: typeof NAV_ITEMS = [
  ...NAV_ITEMS,
  { id: 'about', label: 'About', icon: Info },
];

export const Layout: React.FC<LayoutProps> = ({ currentPage, onNavigate, children }) => {
  const { data, openAddTransaction, clearAllData, syncError } = useFinance();
  const { activeUser, logout } = useAuth();
  const auraRef = useRef<HTMLDivElement | null>(null);
  const displayName = activeUser
    ? [activeUser.name, activeUser.lastName].filter(Boolean).join(' ')
    : '';

  useEffect(() => {
    const aura = auraRef.current;
    if (!aura || !window.matchMedia('(pointer: fine)').matches) return;

    let rafId = 0;
    let latestX = window.innerWidth / 2;
    let latestY = window.innerHeight / 3;

    const update = () => {
      aura.style.background = `radial-gradient(650px circle at ${latestX}px ${latestY}px, rgba(139, 220, 186, 0.085), rgba(96, 165, 250, 0.035) 35%, transparent 70%)`;
      rafId = 0;
    };

    const handleMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const currentLabel =
    currentPage === 'about'
      ? 'About Us'
      : currentPage === 'profile'
        ? 'My Profile'
        : NAV_ITEMS.find((n) => n.id === currentPage)?.label ?? 'Dashboard';

  return (
    <div className="app-shell relative min-h-screen bg-[#f4f7f6] text-slate-900">
      {/* Subtle static ambient mesh + cursor-reactive glow */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(at 15% 10%, rgba(16, 185, 129, 0.07) 0px, transparent 45%), radial-gradient(at 88% 12%, rgba(56, 189, 248, 0.06) 0px, transparent 45%)',
        }}
      />
      <div
        ref={auraRef}
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
      />

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-xl lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              SpendTrack
            </span>
            <span className="block text-xs text-slate-500">Personal Finance</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-emerald-50/90 text-emerald-900 shadow-2xs ring-1 ring-emerald-200/70'
                    : 'text-slate-600 hover:translate-x-1 hover:bg-slate-100/70 hover:text-slate-900'
                }`}
              >
                {active && (
                  <span className="absolute left-0 h-5 w-1 rounded-r-full bg-emerald-600" />
                )}
                <Icon
                  className={`h-4 w-4 transition-transform duration-150 group-hover:scale-110 ${
                    active ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-700'
                  }`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="btn-magnetic flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500 hover:shadow-md hover:shadow-emerald-600/25"
          >
            <Info className="h-4 w-4" />
            About Us
          </button>
          {activeUser && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-2">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label={`View profile details for ${displayName}`}
                className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
              >
                {activeUser.avatarDataUrl ? (
                  <img
                    src={activeUser.avatarDataUrl}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="sidebar-avatar-initial flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                    {activeUser.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-700">
                    {displayName}
                  </span>
                  <span className="block truncate text-[10px] text-slate-400">
                    @{activeUser.username}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-500 hover:bg-slate-200 hover:text-slate-800"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-h-screen flex-col lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
          <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs lg:hidden">
                <Wallet className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                  {currentLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {activeUser && (
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-2xs hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  title={`Log out ${displayName}`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openAddTransaction('expense')}
                className="btn-magnetic inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500 hover:shadow-md sm:px-4 sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add transaction</span>
              </button>
            </div>
          </div>

          {syncError && (
            <div className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-center text-xs font-medium text-rose-800 sm:px-6">
              Your latest changes could not be saved to the server: {syncError}
            </div>
          )}

          {data.settings.isSampleDataActive && (
            <div className="border-t border-amber-200/80 bg-amber-50/90 px-4 py-2 backdrop-blur-sm sm:px-6">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  Sample data is active so you can explore SpendTrack.
                </span>
                <button
                  type="button"
                  onClick={clearAllData}
                  className="btn-magnetic inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <X className="h-3.5 w-3.5" />
                  Remove sample data
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:pb-10">
          <div key={currentPage} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-xl lg:hidden"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-6">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-transform ${
                    active ? 'scale-110 text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
