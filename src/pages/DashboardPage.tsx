import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  PiggyBank,
  Send,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CashFlowBarChart,
  CategoryDonutChart,
  FoodClothesTrendChart,
} from '../components/Charts';
import { InteractiveCard } from '../components/InteractiveCard';
import { useFinance } from '../context/FinanceContext';
import type { AppPage, DatePreset } from '../types/finance';
import {
  filterTransactionsByRange,
  getBudgetEvaluation,
  getExpenseBreakdownByCategory,
  getFoodAndClothesTrend,
  getMonthlySeries,
  getRecipientBreakdown,
  getThisWeekAndMonthTotals,
  getWeeklySeries,
  summarizeInvestments,
  summarizeTransactions,
} from '../utils/calculations';
import { addDaysISO, getDateRangeForPreset, getTodayISO } from '../utils/date';
import { formatCurrency, formatIndianDate, formatPercent } from '../utils/format';

interface DashboardPageProps {
  onNavigate: (page: AppPage) => void;
}

const PRESET_OPTIONS: { id: DatePreset; label: string }[] = [
  { id: 'this_week', label: 'This week' },
  { id: 'this_month', label: 'This month' },
  { id: 'last_30_days', label: 'Last 30 days' },
  { id: 'custom', label: 'Custom range' },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { data, openAddTransaction, loadSampleData } = useFinance();
  const currency = data.settings.currency;
  const weekStartsOn = data.settings.weekStartsOn;

  const [preset, setPreset] = useState<DatePreset>('this_month');
  const [customStart, setCustomStart] = useState(() => addDaysISO(getTodayISO(), -29));
  const [customEnd, setCustomEnd] = useState(() => getTodayISO());
  const [chartGranularity, setChartGranularity] = useState<'weekly' | 'monthly'>('monthly');

  const dateRange = useMemo(
    () => getDateRangeForPreset(preset, customStart, customEnd, weekStartsOn),
    [preset, customStart, customEnd, weekStartsOn]
  );

  const periodTransactions = useMemo(
    () => filterTransactionsByRange(data.transactions, dateRange.start, dateRange.end),
    [data.transactions, dateRange]
  );

  const periodSummary = useMemo(
    () => summarizeTransactions(periodTransactions),
    [periodTransactions]
  );

  const weekMonthTotals = useMemo(
    () => getThisWeekAndMonthTotals(data.transactions, weekStartsOn),
    [data.transactions, weekStartsOn]
  );

  const investmentSummary = useMemo(
    () => summarizeInvestments(data.investments),
    [data.investments]
  );

  const budgetEval = useMemo(
    () => getBudgetEvaluation(data.transactions, data.budgets),
    [data.transactions, data.budgets]
  );

  const chartSeries = useMemo(
    () =>
      chartGranularity === 'weekly'
        ? getWeeklySeries(data.transactions, 6, weekStartsOn)
        : getMonthlySeries(data.transactions, 6),
    [data.transactions, chartGranularity, weekStartsOn]
  );

  const foodClothesSeries = useMemo(
    () => getFoodAndClothesTrend(data.transactions, chartGranularity, 6, weekStartsOn),
    [data.transactions, chartGranularity, weekStartsOn]
  );

  const topCategories = useMemo(
    () => getExpenseBreakdownByCategory(periodTransactions).slice(0, 6),
    [periodTransactions]
  );

  const topRecipients = useMemo(
    () => getRecipientBreakdown(periodTransactions).slice(0, 4),
    [periodTransactions]
  );

  const recentTransactions = useMemo(
    () =>
      [...periodTransactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [periodTransactions]
  );

  const isCompletelyEmpty = data.transactions.length === 0 && data.investments.length === 0;

  if (isCompletelyEmpty) {
    return (
      <div className="space-y-7">
        <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#18213d] via-[#203754] to-[#28605c] px-6 py-8 text-white shadow-xl shadow-slate-900/10 sm:px-10 sm:py-10 lg:grid lg:min-h-[23rem] lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-300/10 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-emerald-100">
              <Sparkles className="h-3.5 w-3.5" />
              A clearer view of your money
            </span>
            <h2 className="mt-5 max-w-lg text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[2.8rem]">
              Make your money feel <span className="text-emerald-200">more manageable.</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-slate-200 sm:text-base">
              Start with one transaction. SpendTrack will help you bring spending, budgets, and investments together in one calm, personal space.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openAddTransaction('expense')}
                className="btn-magnetic inline-flex items-center gap-2 rounded-xl bg-[#b8f0d7] px-4 py-3 text-sm font-bold text-[#163c38] shadow-lg shadow-black/10 transition hover:bg-white"
              >
                <Wallet className="h-4 w-4" />
                Add your first transaction
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={loadSampleData}
                className="btn-magnetic inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Sparkles className="h-4 w-4 text-amber-200" />
                Explore sample data
              </button>
            </div>
          </div>

          <div className="relative mx-auto mt-10 w-full max-w-sm lg:mt-0">
            <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] bg-emerald-200/10 blur-xl" />
            <div className="relative rounded-[1.6rem] border border-white/60 bg-white p-5 text-slate-900 shadow-2xl shadow-black/20 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
                  <Wallet className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold">Your money, in one place</p>
                  <p className="mt-0.5 text-xs text-slate-500">A personal finance overview</p>
                </div>
              </div>
              <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your activity</p>
                    <p className="mt-1 text-sm font-bold text-slate-800">Ready when you are</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[0.65rem] font-bold text-emerald-800">START HERE</span>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-white px-3 py-3 text-xs leading-5 text-slate-500">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                    <ArrowDownLeft className="h-4 w-4" />
                  </span>
                  Your first entry will appear here.
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: 'Spending', icon: ArrowDownLeft },
                  { label: 'Budgets', icon: PiggyBank },
                  { label: 'Investments', icon: TrendingUp },
                ].map(({ label, icon: Icon }) => (
                  <div key={label} className="rounded-xl border border-slate-100 bg-white px-2 py-3 text-center">
                    <Icon className="mx-auto h-4 w-4 text-emerald-700" />
                    <p className="mt-1.5 text-[0.65rem] font-semibold text-slate-600">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-4 -left-5 hidden items-center gap-2 rounded-xl border border-white/70 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Just for you, across your devices
            </div>
          </div>
        </section>

        <section aria-labelledby="getting-started-title">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">A simple place to begin</p>
            <h3 id="getting-started-title" className="mt-1 text-lg font-bold tracking-tight text-slate-900">
              Build your picture, one step at a time
            </h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Wallet className="h-5 w-5" />
              </span>
              <h4 className="mt-3 text-sm font-bold text-slate-900">Track what comes and goes</h4>
              <p className="mt-1 text-xs leading-5 text-slate-500">Log everyday spending, income, or money sent to someone.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="group rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <PiggyBank className="h-5 w-5" />
              </span>
              <h4 className="mt-3 flex items-center gap-1 text-sm font-bold text-slate-900">
                Make room for your goals <ArrowRight className="h-3.5 w-3.5 text-emerald-700 transition-transform group-hover:translate-x-0.5" />
              </h4>
              <p className="mt-1 text-xs leading-5 text-slate-500">Set a monthly budget and keep your plans in view.</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('investments')}
              className="group rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <TrendingUp className="h-5 w-5" />
              </span>
              <h4 className="mt-3 flex items-center gap-1 text-sm font-bold text-slate-900">
                Keep an eye on investing <ArrowRight className="h-3.5 w-3.5 text-emerald-700 transition-transform group-hover:translate-x-0.5" />
              </h4>
              <p className="mt-1 text-xs leading-5 text-slate-500">Add holdings and follow their value over time.</p>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <InteractiveCard accent="emerald" tilt={false} className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Overview Period</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
              {formatIndianDate(dateRange.start)} – {formatIndianDate(dateRange.end)}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreset(opt.id)}
                className={`btn-magnetic rounded-xl px-3 py-1.5 text-xs font-medium sm:text-sm ${
                  preset === opt.id
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {preset === 'custom' && (
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2">
              <label htmlFor="dash-start" className="text-xs font-medium text-slate-600">
                From
              </label>
              <input
                id="dash-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="dash-end" className="text-xs font-medium text-slate-600">
                To
              </label>
              <input
                id="dash-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </InteractiveCard>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* Total Income */}
        <InteractiveCard accent="emerald" className="group p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Income
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(periodSummary.totalIncome, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Salary, freelance &amp; other inflows</p>
        </InteractiveCard>

        {/* Total Spending (strictly expenses) */}
        <InteractiveCard accent="rose" className="group p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Spending
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(periodSummary.totalSpending, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Purchases &amp; bills only (excludes transfers &amp; investments)
          </p>
        </InteractiveCard>

        {/* Money Transferred */}
        <InteractiveCard accent="sky" className="group p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Transferred to People
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-110">
              <Send className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(periodSummary.totalTransfers, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Sent to family, friends, or split payments
          </p>
        </InteractiveCard>

        {/* Amount Invested */}
        <InteractiveCard accent="violet" className="group p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Amount Invested
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6">
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(periodSummary.totalInvested, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Investment contributions in selected period
          </p>
        </InteractiveCard>

        {/* Remaining Budget (Monthly) */}
        <InteractiveCard
          accent={
            budgetEval.overall?.status === 'over'
              ? 'rose'
              : budgetEval.overall?.status === 'warning'
                ? 'amber'
                : 'emerald'
          }
          className="group p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Remaining Monthly Budget
            </span>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="btn-magnetic rounded-lg px-2 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Manage
            </button>
          </div>
          {budgetEval.overall ? (
            <>
              <p
                className={`mt-2.5 text-2xl font-bold tracking-tight tabular-nums ${
                  budgetEval.overall.remaining < 0 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatCurrency(budgetEval.overall.remaining, currency)}
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{ width: `${Math.min(100, budgetEval.overall.percentUsed)}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    budgetEval.overall.status === 'over'
                      ? 'bg-rose-500'
                      : budgetEval.overall.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {formatCurrency(budgetEval.overall.spent, currency)} spent of{' '}
                {formatCurrency(budgetEval.overall.limit, currency)} limit
              </p>
            </>
          ) : (
            <div className="mt-2.5">
              <p className="text-sm font-medium text-slate-700">No monthly limit set</p>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Set monthly budget <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </InteractiveCard>

        {/* Investment Portfolio Value & Gain/Loss */}
        <InteractiveCard accent="emerald" className="group p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Investment Value &amp; Gain/Loss
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          {investmentSummary.totalCount === 0 ? (
            <div className="mt-2.5">
              <p className="text-sm font-medium text-slate-700">No investments added yet</p>
              <button
                type="button"
                onClick={() => onNavigate('investments')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Add an investment <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : investmentSummary.hasAnyCurrentValue ? (
            <>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatCurrency(investmentSummary.currentTotalValue, currency)}
              </p>
              <p
                className={`mt-1 text-xs font-semibold tabular-nums ${
                  investmentSummary.gainLossAmount >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatCurrency(investmentSummary.gainLossAmount, currency, { showPlus: true })}
                {investmentSummary.gainLossPercent !== null &&
                  ` (${formatPercent(investmentSummary.gainLossPercent, true)})`}
                <span className="ml-1 font-normal text-slate-500">
                  on {investmentSummary.valuedCount}/{investmentSummary.totalCount} valued
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="mt-2.5 text-xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(investmentSummary.totalInvested, currency)}{' '}
                <span className="text-xs font-normal text-slate-500">invested</span>
              </p>
              <button
                type="button"
                onClick={() => onNavigate('investments')}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
              >
                Enter current values to see gain/loss <ArrowRight className="h-3 w-3" />
              </button>
            </>
          )}
        </InteractiveCard>
      </section>

      {/* Overall Cash Outflow Transparency Strip + Weekly & Monthly Comparison */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <InteractiveCard accent="slate" tiltStrength={2.2} className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Cash Outflow ({dateRange.label})
          </h3>
          <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(periodSummary.totalCashOutflow, currency)}
          </p>
          <div className="mt-3 space-y-1.5 text-xs text-slate-600 tabular-nums">
            <div className="interactive-row flex justify-between rounded-lg px-1.5 py-0.5 hover:bg-slate-50">
              <span>Everyday spending</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(periodSummary.totalSpending, currency)}
              </span>
            </div>
            <div className="interactive-row flex justify-between rounded-lg px-1.5 py-0.5 hover:bg-slate-50">
              <span>Transfers to people</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(periodSummary.totalTransfers, currency)}
              </span>
            </div>
            <div className="interactive-row flex justify-between rounded-lg px-1.5 py-0.5 hover:bg-slate-50">
              <span>Investment contributions</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(periodSummary.totalInvested, currency)}
              </span>
            </div>
          </div>
        </InteractiveCard>

        <InteractiveCard accent="emerald" tiltStrength={2.2} className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            This Week Snapshot
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-xl bg-rose-50/60 p-2.5">
              <span className="text-slate-500">Spending</span>
              <p className="mt-0.5 text-base font-bold text-rose-700">
                {formatCurrency(weekMonthTotals.thisWeek.totalSpending, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/60 p-2.5">
              <span className="text-slate-500">Income</span>
              <p className="mt-0.5 text-base font-bold text-emerald-700">
                {formatCurrency(weekMonthTotals.thisWeek.totalIncome, currency)}
              </p>
            </div>
            <div className="px-1">
              <span className="text-slate-500">Transfers</span>
              <p className="mt-0.5 text-sm font-semibold text-sky-700">
                {formatCurrency(weekMonthTotals.thisWeek.totalTransfers, currency)}
              </p>
            </div>
            <div className="px-1">
              <span className="text-slate-500">Invested</span>
              <p className="mt-0.5 text-sm font-semibold text-violet-700">
                {formatCurrency(weekMonthTotals.thisWeek.totalInvested, currency)}
              </p>
            </div>
          </div>
        </InteractiveCard>

        <InteractiveCard accent="sky" tiltStrength={2.2} className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            This Month Snapshot
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-xl bg-rose-50/60 p-2.5">
              <span className="text-slate-500">Spending</span>
              <p className="mt-0.5 text-base font-bold text-rose-700">
                {formatCurrency(weekMonthTotals.thisMonth.totalSpending, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/60 p-2.5">
              <span className="text-slate-500">Income</span>
              <p className="mt-0.5 text-base font-bold text-emerald-700">
                {formatCurrency(weekMonthTotals.thisMonth.totalIncome, currency)}
              </p>
            </div>
            <div className="px-1">
              <span className="text-slate-500">Transfers</span>
              <p className="mt-0.5 text-sm font-semibold text-sky-700">
                {formatCurrency(weekMonthTotals.thisMonth.totalTransfers, currency)}
              </p>
            </div>
            <div className="px-1">
              <span className="text-slate-500">Invested</span>
              <p className="mt-0.5 text-sm font-semibold text-violet-700">
                {formatCurrency(weekMonthTotals.thisMonth.totalInvested, currency)}
              </p>
            </div>
          </div>
        </InteractiveCard>
      </section>

      {/* Cash Flow Over Time Chart */}
      <InteractiveCard accent="emerald" tilt={false} className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Money Flow Over Time</h2>
            <p className="text-xs text-slate-500">
              Hover over any period to inspect income, spending, transfers, and investments
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setChartGranularity('weekly')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                chartGranularity === 'weekly'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setChartGranularity('monthly')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                chartGranularity === 'monthly'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
        <CashFlowBarChart points={chartSeries} currency={currency} />
      </InteractiveCard>

      {/* Food & Clothes Trend + Interactive Category Donut */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InteractiveCard accent="amber" tilt={false} className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Food &amp; Clothes Over Time
              </h3>
              <p className="text-xs text-slate-500">
                {chartGranularity === 'weekly' ? 'Last 6 weeks' : 'Last 6 months'} spending trend
              </p>
            </div>
          </div>
          <FoodClothesTrendChart points={foodClothesSeries} currency={currency} />
        </InteractiveCard>

        <InteractiveCard accent="emerald" tilt={false} className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Spending Breakdown ({dateRange.label})
              </h3>
              <p className="text-xs text-slate-500">Hover any slice or category to inspect</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="btn-magnetic rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
            >
              Full breakdown
            </button>
          </div>

          <CategoryDonutChart items={topCategories} currency={currency} />
        </InteractiveCard>
      </section>

      {/* Transfers by Person + Recent Activity */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InteractiveCard accent="sky" tiltStrength={1.8} className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                People You Sent Money To
              </h3>
              <p className="text-xs text-slate-500">Transfers in {dateRange.label.toLowerCase()}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="btn-magnetic rounded-lg px-2 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50"
            >
              View all
            </button>
          </div>
          {topRecipients.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No transfers recorded in this period.
            </p>
          ) : (
            <ul className="space-y-1">
              {topRecipients.map((r) => (
                <li
                  key={r.recipient}
                  className="interactive-row flex items-center justify-between rounded-xl px-2 py-2.5 text-sm hover:bg-sky-50/50"
                >
                  <div>
                    <p className="font-medium text-slate-900">{r.recipient}</p>
                    <p className="text-xs text-slate-500">
                      {r.count} transfer{r.count > 1 ? 's' : ''} · Last on{' '}
                      {formatIndianDate(r.lastDate)}
                    </p>
                  </div>
                  <span className="font-semibold text-sky-700 tabular-nums">
                    {formatCurrency(r.totalSent, currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </InteractiveCard>

        <InteractiveCard accent="slate" tiltStrength={1.8} className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Latest entries in {dateRange.label.toLowerCase()}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="btn-magnetic rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
            >
              Manage all
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No transactions in this period.
            </p>
          ) : (
            <ul className="space-y-1">
              {recentTransactions.map((tx) => (
                <li
                  key={tx.id}
                  className="interactive-row flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-sm hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {tx.type === 'transfer' && tx.recipient
                        ? `To ${tx.recipient}`
                        : tx.type === 'investment' && tx.investmentName
                          ? tx.investmentName
                          : tx.category}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {formatIndianDate(tx.date)} · {tx.category}
                      {tx.note ? ` · ${tx.note}` : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-700'
                        : tx.type === 'transfer'
                          ? 'text-sky-700'
                          : tx.type === 'investment'
                            ? 'text-violet-700'
                            : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </InteractiveCard>
      </section>
    </div>
  );
};
