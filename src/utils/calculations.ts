import type { BudgetConfig, Investment, Transaction } from '../types/finance';
import {
  getCurrentMonthISO,
  getEndOfMonthISO,
  getEndOfWeekISO,
  getRecentMonthKeys,
  getRecentWeekRanges,
  getStartOfMonthISO,
  getStartOfWeekISO,
  getTodayISO,
  isDateInRange,
} from './date';
import { formatMonthLabel, formatShortDate } from './format';

export interface PeriodSummary {
  totalIncome: number;
  totalSpending: number; // strictly expense transactions
  totalTransfers: number; // strictly transfer transactions
  totalInvested: number; // strictly investment contribution transactions
  totalCashOutflow: number; // spending + transfers + invested
  netCashFlow: number; // income - totalCashOutflow
  transactionCount: number;
}

export interface InvestmentPortfolioSummary {
  totalInvested: number;
  valuedInvestedBasis: number;
  currentTotalValue: number;
  hasAnyCurrentValue: boolean;
  valuedCount: number;
  totalCount: number;
  gainLossAmount: number;
  gainLossPercent: number | null;
}

export interface BudgetStatusItem {
  name: string;
  limit: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  status: 'ok' | 'warning' | 'over';
}

export interface RecipientBreakdownItem {
  recipient: string;
  totalSent: number;
  count: number;
  lastDate: string;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  income: number;
  spending: number;
  transfers: number;
  invested: number;
}

export interface CategoryTrendPoint {
  key: string;
  label: string;
  food: number;
  clothes: number;
}

export function summarizeTransactions(transactions: Transaction[]): PeriodSummary {
  let totalIncome = 0;
  let totalSpending = 0;
  let totalTransfers = 0;
  let totalInvested = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') totalIncome += tx.amount;
    else if (tx.type === 'expense') totalSpending += tx.amount;
    else if (tx.type === 'transfer') totalTransfers += tx.amount;
    else if (tx.type === 'investment') totalInvested += tx.amount;
  }

  const totalCashOutflow = totalSpending + totalTransfers + totalInvested;
  return {
    totalIncome,
    totalSpending,
    totalTransfers,
    totalInvested,
    totalCashOutflow,
    netCashFlow: totalIncome - totalCashOutflow,
    transactionCount: transactions.length,
  };
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  start: string,
  end: string
): Transaction[] {
  return transactions.filter((tx) => isDateInRange(tx.date, start, end));
}

export function summarizeInvestments(investments: Investment[]): InvestmentPortfolioSummary {
  let totalInvested = 0;
  let valuedInvestedBasis = 0;
  let currentTotalValue = 0;
  let valuedCount = 0;

  for (const inv of investments) {
    totalInvested += inv.amountInvested;
    if (inv.currentValue !== null && Number.isFinite(inv.currentValue)) {
      valuedInvestedBasis += inv.amountInvested;
      currentTotalValue += inv.currentValue;
      valuedCount += 1;
    }
  }

  const hasAnyCurrentValue = valuedCount > 0;
  const gainLossAmount = hasAnyCurrentValue ? currentTotalValue - valuedInvestedBasis : 0;
  const gainLossPercent =
    hasAnyCurrentValue && valuedInvestedBasis > 0
      ? (gainLossAmount / valuedInvestedBasis) * 100
      : null;

  return {
    totalInvested,
    valuedInvestedBasis,
    currentTotalValue,
    hasAnyCurrentValue,
    valuedCount,
    totalCount: investments.length,
    gainLossAmount,
    gainLossPercent,
  };
}

export function getExpenseBreakdownByCategory(
  transactions: Transaction[]
): { category: string; amount: number; count: number; sharePercent: number }[] {
  const expenses = transactions.filter((tx) => tx.type === 'expense');
  const total = expenses.reduce((sum, tx) => sum + tx.amount, 0);
  const map = new Map<string, { amount: number; count: number }>();

  for (const tx of expenses) {
    const existing = map.get(tx.category) ?? { amount: 0, count: 0 };
    existing.amount += tx.amount;
    existing.count += 1;
    map.set(tx.category, existing);
  }

  return Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      sharePercent: total > 0 ? (data.amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getBudgetEvaluation(
  transactions: Transaction[],
  budgets: BudgetConfig,
  yearMonth: string = getCurrentMonthISO()
): {
  overall: BudgetStatusItem | null;
  categories: BudgetStatusItem[];
  monthSpending: number;
  hasAnyBudget: boolean;
} {
  const monthStart = getStartOfMonthISO(yearMonth);
  const monthEnd = getEndOfMonthISO(yearMonth);
  const monthExpenses = transactions.filter(
    (tx) => tx.type === 'expense' && isDateInRange(tx.date, monthStart, monthEnd)
  );

  const monthSpending = monthExpenses.reduce((sum, tx) => sum + tx.amount, 0);
  const threshold = budgets.warningThresholdPercent || 80;

  const evaluate = (name: string, limit: number, spent: number): BudgetStatusItem => {
    const remaining = limit - spent;
    const percentUsed = limit > 0 ? (spent / limit) * 100 : 0;
    const status = percentUsed > 100 ? 'over' : percentUsed >= threshold ? 'warning' : 'ok';
    return { name, limit, spent, remaining, percentUsed, status };
  };

  const overall =
    budgets.overallMonthlyLimit && budgets.overallMonthlyLimit > 0
      ? evaluate('Overall Monthly Budget', budgets.overallMonthlyLimit, monthSpending)
      : null;

  const spentByCategory = new Map<string, number>();
  for (const tx of monthExpenses) {
    spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
  }

  const categories = Object.entries(budgets.categoryLimits)
    .filter(([, limit]) => limit > 0)
    .map(([cat, limit]) => evaluate(cat, limit, spentByCategory.get(cat) ?? 0))
    .sort((a, b) => b.percentUsed - a.percentUsed);

  return {
    overall,
    categories,
    monthSpending,
    hasAnyBudget: Boolean(overall) || categories.length > 0,
  };
}

export function getRecipientBreakdown(transactions: Transaction[]): RecipientBreakdownItem[] {
  const transfers = transactions.filter((tx) => tx.type === 'transfer');
  const map = new Map<string, { totalSent: number; count: number; lastDate: string }>();

  for (const tx of transfers) {
    const name = tx.recipient?.trim() || 'Unspecified recipient';
    const existing = map.get(name) ?? { totalSent: 0, count: 0, lastDate: tx.date };
    existing.totalSent += tx.amount;
    existing.count += 1;
    if (tx.date > existing.lastDate) existing.lastDate = tx.date;
    map.set(name, existing);
  }

  return Array.from(map.entries())
    .map(([recipient, info]) => ({
      recipient,
      totalSent: info.totalSent,
      count: info.count,
      lastDate: info.lastDate,
    }))
    .sort((a, b) => b.totalSent - a.totalSent);
}

export function getWeeklySeries(
  transactions: Transaction[],
  weeksCount = 6,
  weekStartsOn: 'monday' | 'sunday' = 'monday',
  refToday: string = getTodayISO()
): TimeSeriesPoint[] {
  const ranges = getRecentWeekRanges(weeksCount, weekStartsOn, refToday);
  return ranges.map((r) => {
    const inWeek = filterTransactionsByRange(transactions, r.start, r.end);
    const s = summarizeTransactions(inWeek);
    return {
      key: r.key,
      label: `${formatShortDate(r.start)}`,
      income: s.totalIncome,
      spending: s.totalSpending,
      transfers: s.totalTransfers,
      invested: s.totalInvested,
    };
  });
}

export function getMonthlySeries(
  transactions: Transaction[],
  monthsCount = 6,
  refToday: string = getTodayISO()
): TimeSeriesPoint[] {
  const monthKeys = getRecentMonthKeys(monthsCount, refToday);
  return monthKeys.map((ym) => {
    const start = getStartOfMonthISO(ym);
    const end = getEndOfMonthISO(ym);
    const inMonth = filterTransactionsByRange(transactions, start, end);
    const s = summarizeTransactions(inMonth);
    return {
      key: ym,
      label: formatMonthLabel(ym),
      income: s.totalIncome,
      spending: s.totalSpending,
      transfers: s.totalTransfers,
      invested: s.totalInvested,
    };
  });
}

export function getFoodAndClothesTrend(
  transactions: Transaction[],
  granularity: 'weekly' | 'monthly',
  count = 6,
  weekStartsOn: 'monday' | 'sunday' = 'monday',
  refToday: string = getTodayISO()
): CategoryTrendPoint[] {
  const matchCat = (cat: string, target: 'food' | 'clothes') =>
    cat.trim().toLowerCase() === target;

  if (granularity === 'weekly') {
    const ranges = getRecentWeekRanges(count, weekStartsOn, refToday);
    return ranges.map((r) => {
      const inWeek = filterTransactionsByRange(transactions, r.start, r.end).filter(
        (tx) => tx.type === 'expense'
      );
      return {
        key: r.key,
        label: formatShortDate(r.start),
        food: inWeek
          .filter((tx) => matchCat(tx.category, 'food'))
          .reduce((sum, tx) => sum + tx.amount, 0),
        clothes: inWeek
          .filter((tx) => matchCat(tx.category, 'clothes'))
          .reduce((sum, tx) => sum + tx.amount, 0),
      };
    });
  }

  const monthKeys = getRecentMonthKeys(count, refToday);
  return monthKeys.map((ym) => {
    const start = getStartOfMonthISO(ym);
    const end = getEndOfMonthISO(ym);
    const inMonth = filterTransactionsByRange(transactions, start, end).filter(
      (tx) => tx.type === 'expense'
    );
    return {
      key: ym,
      label: formatMonthLabel(ym),
      food: inMonth
        .filter((tx) => matchCat(tx.category, 'food'))
        .reduce((sum, tx) => sum + tx.amount, 0),
      clothes: inMonth
        .filter((tx) => matchCat(tx.category, 'clothes'))
        .reduce((sum, tx) => sum + tx.amount, 0),
    };
  });
}

export function getThisWeekAndMonthTotals(
  transactions: Transaction[],
  weekStartsOn: 'monday' | 'sunday' = 'monday',
  refToday: string = getTodayISO()
) {
  const weekStart = getStartOfWeekISO(refToday, weekStartsOn);
  const weekEnd = getEndOfWeekISO(refToday, weekStartsOn);
  const ym = refToday.slice(0, 7);
  const monthStart = getStartOfMonthISO(ym);
  const monthEnd = getEndOfMonthISO(ym);

  return {
    thisWeek: summarizeTransactions(filterTransactionsByRange(transactions, weekStart, weekEnd)),
    thisMonth: summarizeTransactions(filterTransactionsByRange(transactions, monthStart, monthEnd)),
    weekRange: { start: weekStart, end: weekEnd },
    monthRange: { start: monthStart, end: monthEnd },
  };
}
