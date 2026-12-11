import React, { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, PieChart, Plus, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { InteractiveCard } from '../components/InteractiveCard';
import { useFinance } from '../context/FinanceContext';
import {
  filterTransactionsByRange,
  getBudgetEvaluation,
  getExpenseBreakdownByCategory,
  getWeeklySeries,
} from '../utils/calculations';
import {
  getCurrentMonthISO,
  getEndOfMonthISO,
  getStartOfMonthISO,
} from '../utils/date';
import { formatCurrency, formatMonthLabel, getCurrencyMeta } from '../utils/format';

export const BudgetsPage: React.FC = () => {
  const { data, updateBudgets, openAddTransaction, loadSampleData } = useFinance();
  const currency = data.settings.currency;
  const currencyMeta = getCurrencyMeta(currency);

  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonthISO());

  const [overallInput, setOverallInput] = useState(() =>
    data.budgets.overallMonthlyLimit ? String(data.budgets.overallMonthlyLimit) : ''
  );
  const [overallMsg, setOverallMsg] = useState('');

  const expenseCategories = useMemo(
    () => data.categories.filter((c) => c.type === 'expense').map((c) => c.name),
    [data.categories]
  );
  const [catName, setCatName] = useState(expenseCategories[0] ?? 'Food');
  const [catLimitInput, setCatLimitInput] = useState('');
  const [catMsg, setCatMsg] = useState('');

  const evaluation = useMemo(
    () => getBudgetEvaluation(data.transactions, data.budgets, selectedMonth),
    [data.transactions, data.budgets, selectedMonth]
  );

  const monthExpenses = useMemo(() => {
    const start = getStartOfMonthISO(selectedMonth);
    const end = getEndOfMonthISO(selectedMonth);
    return filterTransactionsByRange(data.transactions, start, end);
  }, [data.transactions, selectedMonth]);

  const categoryBreakdown = useMemo(
    () => getExpenseBreakdownByCategory(monthExpenses),
    [monthExpenses]
  );

  const weeklySummary = useMemo(
    () => getWeeklySeries(data.transactions, 5, data.settings.weekStartsOn),
    [data.transactions, data.settings.weekStartsOn]
  );

  const handleSaveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = overallInput.trim();
    if (trimmed === '') {
      updateBudgets({ overallMonthlyLimit: null });
      setOverallMsg('Overall monthly limit cleared.');
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) {
      setOverallMsg('Please enter a positive limit amount.');
      return;
    }
    updateBudgets({ overallMonthlyLimit: Math.round(num * 100) / 100 });
    setOverallMsg('Overall monthly limit updated.');
  };

  const handleSaveCategoryLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(catLimitInput);
    if (!catName) {
      setCatMsg('Select a category.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setCatMsg('Limit must be greater than 0.');
      return;
    }
    updateBudgets({
      categoryLimits: {
        ...data.budgets.categoryLimits,
        [catName]: Math.round(num * 100) / 100,
      },
    });
    setCatLimitInput('');
    setCatMsg(`Saved monthly limit for ${catName}.`);
  };

  const handleRemoveCategoryLimit = (category: string) => {
    const next = { ...data.budgets.categoryLimits };
    delete next[category];
    updateBudgets({ categoryLimits: next });
  };

  const renderProgressRow = (
    item: {
      name: string;
      limit: number;
      spent: number;
      remaining: number;
      percentUsed: number;
      status: 'ok' | 'warning' | 'over';
    },
    onRemove?: () => void
  ) => {
    const barColor =
      item.status === 'over'
        ? 'bg-rose-500'
        : item.status === 'warning'
          ? 'bg-amber-500'
          : 'bg-emerald-500';

    const accent =
      item.status === 'over' ? 'rose' : item.status === 'warning' ? 'amber' : 'emerald';

    return (
      <InteractiveCard key={item.name} accent={accent} tiltStrength={2.2} className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900">{item.name}</h3>
              {item.status === 'over' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  <AlertCircle className="h-3 w-3" />
                  Over limit
                </span>
              )}
              {item.status === 'warning' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  <AlertTriangle className="h-3 w-3" />
                  Close to limit ({item.percentUsed.toFixed(0)}%)
                </span>
              )}
              {item.status === 'ok' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  On track
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Used{' '}
              <strong className="text-slate-900">{formatCurrency(item.spent, currency)}</strong> of{' '}
              {formatCurrency(item.limit, currency)} ({item.percentUsed.toFixed(0)}%)
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="block text-[11px] text-slate-500">
                {item.remaining < 0 ? 'Over by' : 'Remaining'}
              </span>
              <span
                className={`text-sm font-bold tabular-nums ${
                  item.remaining < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {formatCurrency(Math.abs(item.remaining), currency)}
              </span>
            </div>
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="btn-magnetic rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Remove ${item.name} budget`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            style={{ width: `${Math.min(100, item.percentUsed)}%` }}
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          />
        </div>
      </InteractiveCard>
    );
  };

  const maxWeeklySpend = Math.max(1, ...weeklySummary.map((w) => w.spending));

  return (
    <div className="space-y-6">
      {/* Month selector + info */}
      <InteractiveCard
        accent="emerald"
        tilt={false}
        className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Budgets &amp; Spending Control — {formatMonthLabel(selectedMonth)}
          </h2>
          <p className="text-xs text-slate-500">
            Only everyday expenses count toward budgets (transfers &amp; investments are excluded).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="budget-month" className="text-xs font-medium text-slate-600">
            Month:
          </label>
          <input
            id="budget-month"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </InteractiveCard>

      {/* Budget Editors */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InteractiveCard accent="emerald" tilt={false} className="p-5">
          <form onSubmit={handleSaveOverall}>
            <h3 className="text-sm font-semibold text-slate-900">Overall Monthly Spending Limit</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Set a total cap for all everyday expenses per month.
            </p>
            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">
                  {currencyMeta.symbol}
                </span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g., 45000 (blank to clear)"
                  value={overallInput}
                  onChange={(e) => {
                    setOverallInput(e.target.value);
                    setOverallMsg('');
                  }}
                  className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="btn-magnetic rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Save
              </button>
            </div>
            {overallMsg && <p className="mt-2 text-xs text-emerald-700">{overallMsg}</p>}
          </form>
        </InteractiveCard>

        <InteractiveCard accent="emerald" tilt={false} className="p-5">
          <form onSubmit={handleSaveCategoryLimit}>
            <h3 className="text-sm font-semibold text-slate-900">Set Category Spending Limit</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Control individual categories such as Food, Clothes, or Entertainment.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <select
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  setCatMsg('');
                }}
                aria-label="Select category for budget"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                {expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="relative min-w-[140px] flex-1">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">
                  {currencyMeta.symbol}
                </span>
                <input
                  type="number"
                  step="any"
                  min="1"
                  placeholder="Monthly limit"
                  value={catLimitInput}
                  onChange={(e) => {
                    setCatLimitInput(e.target.value);
                    setCatMsg('');
                  }}
                  className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="btn-magnetic inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Set limit
              </button>
            </div>
            {catMsg && <p className="mt-2 text-xs text-emerald-700">{catMsg}</p>}
          </form>
        </InteractiveCard>
      </section>

      {/* Active Budget Progress Bars */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">Budget Progress</h3>
        {!evaluation.hasAnyBudget ? (
          <EmptyState
            icon={<PieChart className="h-6 w-6" />}
            title="No monthly budgets set yet"
            description="Set an overall monthly limit or category limits above (like Food or Clothes) to track how much remains and get warnings before overspending."
            primaryActionLabel="Add an expense"
            onPrimaryAction={() => openAddTransaction('expense')}
            showLoadSample={data.transactions.length === 0}
            onLoadSample={loadSampleData}
          />
        ) : (
          <div className="space-y-3">
            {evaluation.overall && renderProgressRow(evaluation.overall)}
            {evaluation.categories.length > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {evaluation.categories.map((cat) =>
                  renderProgressRow(cat, () => handleRemoveCategoryLimit(cat.name))
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Weekly Spending Summary + Monthly Category Breakdown */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InteractiveCard accent="emerald" tiltStrength={1.6} className="p-5">
          <h3 className="text-base font-semibold text-slate-900">Weekly Spending Summary</h3>
          <p className="text-xs text-slate-500">
            Everyday expense totals across the last 5 weeks
          </p>

          {weeklySummary.every((w) => w.spending === 0) ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No weekly expenses recorded yet.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {weeklySummary.map((w, idx) => {
                const isCurrent = idx === weeklySummary.length - 1;
                const widthPct = (w.spending / maxWeeklySpend) * 100;
                return (
                  <div
                    key={w.key}
                    className="interactive-row rounded-xl p-1.5 hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        Week of {w.label}{' '}
                        {isCurrent && (
                          <span className="ml-1 rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Current
                          </span>
                        )}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(w.spending, currency)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${Math.max(w.spending > 0 ? 3 : 0, widthPct)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          isCurrent ? 'bg-emerald-600' : 'bg-slate-400'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </InteractiveCard>

        <InteractiveCard accent="violet" tiltStrength={1.6} className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Category Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                Highest spending areas in {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              {formatCurrency(evaluation.monthSpending, currency)}
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No expenses recorded in {formatMonthLabel(selectedMonth)}.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {categoryBreakdown.map((item) => {
                const limit = data.budgets.categoryLimits[item.category];
                return (
                  <div
                    key={item.category}
                    className="interactive-row rounded-xl p-1.5 hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {item.category}
                        <span className="ml-1.5 text-slate-400">({item.count} tx)</span>
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(item.amount, currency)} · {item.sharePercent.toFixed(0)}%
                        {limit ? (
                          <span className="ml-1 text-[11px] font-normal text-slate-500">
                            / {formatCurrency(limit, currency)}
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                        className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </InteractiveCard>
      </section>
    </div>
  );
};
