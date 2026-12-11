import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Pencil,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Trash2,
  Utensils,
} from 'lucide-react';
import { FoodClothesTrendChart } from '../components/Charts';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { InteractiveCard } from '../components/InteractiveCard';
import { PAYMENT_METHODS } from '../constants/defaults';
import { useFinance } from '../context/FinanceContext';
import type { DatePreset, Transaction, TransactionType } from '../types/finance';
import {
  filterTransactionsByRange,
  getFoodAndClothesTrend,
  getRecipientBreakdown,
  getThisWeekAndMonthTotals,
} from '../utils/calculations';
import { addDaysISO, getDateRangeForPreset, getTodayISO } from '../utils/date';
import { formatCurrency, formatIndianDate } from '../utils/format';

const TYPE_BADGES: Record<TransactionType, { label: string; textClass: string }> = {
  expense: { label: 'Expense', textClass: 'text-rose-700' },
  income: { label: 'Income', textClass: 'text-emerald-700' },
  transfer: { label: 'Transfer', textClass: 'text-sky-700' },
  investment: { label: 'Investment', textClass: 'text-violet-700' },
};

export const TransactionsPage: React.FC = () => {
  const {
    data,
    openAddTransaction,
    openEditTransaction,
    deleteTransaction,
    loadSampleData,
  } = useFinance();

  const currency = data.settings.currency;
  const weekStartsOn = data.settings.weekStartsOn;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | DatePreset>('all');
  const [customStart, setCustomStart] = useState(() => addDaysISO(getTodayISO(), -29));
  const [customEnd, setCustomEnd] = useState(() => getTodayISO());
  const [trendGranularity, setTrendGranularity] = useState<'weekly' | 'monthly'>('monthly');

  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    for (const c of data.categories) set.add(c.name);
    for (const tx of data.transactions) set.add(tx.category);
    return Array.from(set).sort();
  }, [data.categories, data.transactions]);

  const activeRange = useMemo(() => {
    if (dateFilter === 'all') return null;
    return getDateRangeForPreset(dateFilter, customStart, customEnd, weekStartsOn);
  }, [dateFilter, customStart, customEnd, weekStartsOn]);

  const filteredTransactions = useMemo(() => {
    let list = data.transactions;
    if (activeRange) {
      list = filterTransactionsByRange(list, activeRange.start, activeRange.end);
    }
    if (typeFilter !== 'all') {
      list = list.filter((tx) => tx.type === typeFilter);
    }
    if (categoryFilter !== 'all') {
      list = list.filter((tx) => tx.category === categoryFilter);
    }
    if (paymentFilter !== 'all') {
      list = list.filter((tx) => (tx.paymentMethod ?? '') === paymentFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (tx) =>
          tx.category.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q) ||
          (tx.recipient ?? '').toLowerCase().includes(q) ||
          (tx.investmentName ?? '').toLowerCase().includes(q) ||
          (tx.paymentMethod ?? '').toLowerCase().includes(q)
      );
    }
    return [...list].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    );
  }, [data.transactions, activeRange, typeFilter, categoryFilter, paymentFilter, search]);

  const weekMonthTotals = useMemo(
    () => getThisWeekAndMonthTotals(data.transactions, weekStartsOn),
    [data.transactions, weekStartsOn]
  );

  const [transferScope, setTransferScope] = useState<'this_month' | 'this_week' | 'all'>(
    'this_month'
  );

  const transferScopeTransactions = useMemo(() => {
    if (transferScope === 'this_week') {
      return filterTransactionsByRange(
        data.transactions,
        weekMonthTotals.weekRange.start,
        weekMonthTotals.weekRange.end
      );
    }
    if (transferScope === 'this_month') {
      return filterTransactionsByRange(
        data.transactions,
        weekMonthTotals.monthRange.start,
        weekMonthTotals.monthRange.end
      );
    }
    return data.transactions;
  }, [data.transactions, transferScope, weekMonthTotals]);

  const recipientBreakdown = useMemo(
    () => getRecipientBreakdown(transferScopeTransactions),
    [transferScopeTransactions]
  );

  const foodClothesTrend = useMemo(
    () => getFoodAndClothesTrend(data.transactions, trendGranularity, 6, weekStartsOn),
    [data.transactions, trendGranularity, weekStartsOn]
  );

  const foodAndClothesTotals = useMemo(() => {
    const monthTx = filterTransactionsByRange(
      data.transactions,
      weekMonthTotals.monthRange.start,
      weekMonthTotals.monthRange.end
    ).filter((tx) => tx.type === 'expense');

    const foodMonth = monthTx
      .filter((tx) => tx.category.toLowerCase() === 'food')
      .reduce((s, t) => s + t.amount, 0);
    const clothesMonth = monthTx
      .filter((tx) => tx.category.toLowerCase() === 'clothes')
      .reduce((s, t) => s + t.amount, 0);

    return { foodMonth, clothesMonth };
  }, [data.transactions, weekMonthTotals]);

  if (data.transactions.length === 0) {
    return (
      <EmptyState
        icon={<ArrowLeftRight className="h-6 w-6" />}
        title="No transactions yet"
        description="Log expenses, income, transfers to people, and investment contributions to build your financial picture."
        steps={[
          'Use "Expense" for everyday purchases and bills (Food, Groceries, Clothes, Bills, etc.).',
          'Use "Transfer" when sending money to family or friends so it stays separate from spending.',
          'Use "Investment" to track money put into mutual funds, stocks, gold, or fixed deposits.',
        ]}
        primaryActionLabel="Add your first transaction"
        onPrimaryAction={() => openAddTransaction('expense')}
        showLoadSample
        onLoadSample={loadSampleData}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Insights Strip: Transfers by Person + Food & Clothes Tracker */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Transfers to People Card */}
        <InteractiveCard accent="sky" tiltStrength={1.8} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Send className="h-4 w-4 text-sky-600" />
                Money Sent to People
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                This week:{' '}
                <strong className="text-slate-800 tabular-nums">
                  {formatCurrency(weekMonthTotals.thisWeek.totalTransfers, currency)}
                </strong>{' '}
                · This month:{' '}
                <strong className="text-slate-800 tabular-nums">
                  {formatCurrency(weekMonthTotals.thisMonth.totalTransfers, currency)}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddTransaction('transfer')}
              className="btn-magnetic inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Record transfer
            </button>
          </div>

          <div className="mt-3 flex gap-1.5">
            {(
              [
                { id: 'this_week', label: 'This week' },
                { id: 'this_month', label: 'This month' },
                { id: 'all', label: 'All time' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTransferScope(tab.id)}
                className={`btn-magnetic rounded-lg px-2.5 py-1 text-xs font-medium ${
                  transferScope === tab.id
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {recipientBreakdown.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No transfers in this selected period.
            </p>
          ) : (
            <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto">
              {recipientBreakdown.map((item) => (
                <li
                  key={item.recipient}
                  className="interactive-row flex items-center justify-between rounded-xl px-2 py-2 text-sm hover:bg-slate-50"
                >
                  <div>
                    <span className="font-medium text-slate-900">{item.recipient}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      ({item.count}x · {formatIndianDate(item.lastDate)})
                    </span>
                  </div>
                  <span className="font-semibold text-sky-700 tabular-nums">
                    {formatCurrency(item.totalSent, currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </InteractiveCard>

        {/* Food & Clothes Tracker */}
        <InteractiveCard accent="amber" tilt={false} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Food &amp; Clothes Spending
              </h2>
              <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Utensils className="h-3.5 w-3.5 text-amber-600" />
                  Food (month):{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(foodAndClothesTotals.foodMonth, currency)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShoppingBag className="h-3.5 w-3.5 text-indigo-600" />
                  Clothes (month):{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(foodAndClothesTotals.clothesMonth, currency)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setTrendGranularity('weekly')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  trendGranularity === 'weekly'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setTrendGranularity('monthly')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  trendGranularity === 'monthly'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="mt-3">
            <FoodClothesTrendChart points={foodClothesTrend} currency={currency} />
          </div>
        </InteractiveCard>
      </div>

      {/* Filters & Search */}
      <InteractiveCard accent="slate" tilt={false} className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search notes, categories, recipients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            aria-label="Filter by type"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
            <option value="transfer">Transfers</option>
            <option value="investment">Investments</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All categories</option>
            {uniqueCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | DatePreset)}
            aria-label="Filter by date range"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All dates</option>
            <option value="this_week">This week</option>
            <option value="this_month">This month</option>
            <option value="last_30_days">Last 30 days</option>
            <option value="custom">Custom range</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">Any payment method</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            {dateFilter === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-slate-800"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-slate-800"
                />
              </div>
            )}
          </div>

          <span className="text-xs text-slate-500">
            Showing {filteredTransactions.length} of {data.transactions.length} transactions
          </span>
        </div>
      </InteractiveCard>

      {/* Transactions List / Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No transactions match your current filters. Try clearing a filter or search term.
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Category &amp; Details</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((tx) => {
                    const badge = TYPE_BADGES[tx.type];
                    return (
                      <tr
                        key={tx.id}
                        className="group transition-colors duration-150 hover:bg-emerald-50/35"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600 tabular-nums">
                          {formatIndianDate(tx.date)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`text-xs font-medium ${badge.textClass}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {tx.category}
                            {tx.recipient && (
                              <span className="ml-1.5 text-sky-700">→ {tx.recipient}</span>
                            )}
                            {tx.investmentName && (
                              <span className="ml-1.5 text-violet-700">
                                ({tx.investmentName})
                              </span>
                            )}
                          </div>
                          {tx.note && <div className="text-xs text-slate-500">{tx.note}</div>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                          {tx.paymentMethod || '—'}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${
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
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => openEditTransaction(tx)}
                              className="btn-magnetic rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label="Edit transaction"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(tx)}
                              className="btn-magnetic rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              aria-label="Delete transaction"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filteredTransactions.map((tx) => {
                const badge = TYPE_BADGES[tx.type];
                return (
                  <li key={tx.id} className="p-4 transition-colors hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-medium ${badge.textClass}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-xs text-slate-500">
                            {formatIndianDate(tx.date)}
                          </span>
                        </div>
                        <p className="mt-1 font-medium text-slate-900">
                          {tx.category}
                          {tx.recipient && (
                            <span className="ml-1 text-sky-700">→ {tx.recipient}</span>
                          )}
                          {tx.investmentName && (
                            <span className="ml-1 text-violet-700">({tx.investmentName})</span>
                          )}
                        </p>
                        {tx.note && <p className="mt-0.5 text-xs text-slate-500">{tx.note}</p>}
                        {tx.paymentMethod && (
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Paid via {tx.paymentMethod}
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <p
                          className={`text-sm font-bold tabular-nums ${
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
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTransaction(tx)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                            aria-label="Edit transaction"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(tx)}
                            className="rounded-lg border border-slate-200 p-1.5 text-rose-600"
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete transaction?"
        description={
          pendingDelete
            ? `This will permanently delete "${pendingDelete.category}" (${formatCurrency(pendingDelete.amount, currency)}) on ${formatIndianDate(pendingDelete.date)}.`
            : ''
        }
        confirmLabel="Delete transaction"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteTransaction(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
