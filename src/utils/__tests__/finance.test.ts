import { describe, expect, it } from 'vitest';
import type { BudgetConfig, Investment, Transaction } from '../../types/finance';
import {
  getBudgetEvaluation,
  getFoodAndClothesTrend,
  getRecipientBreakdown,
  summarizeInvestments,
  summarizeTransactions,
} from '../calculations';
import { getDateRangeForPreset } from '../date';
import { formatCurrency } from '../format';
import { buildTransactionsCSV, validateAndNormalizeData } from '../storage';

const makeTx = (overrides: Partial<Transaction>): Transaction => ({
  id: 'tx-1',
  amount: 1000,
  date: '2026-12-10',
  type: 'expense',
  category: 'Food',
  note: '',
  createdAt: '2026-12-10T10:00:00Z',
  ...overrides,
});

describe('SpendTrack financial calculations', () => {
  it('separates expenses, transfers, and investments strictly', () => {
    const txs: Transaction[] = [
      makeTx({ id: '1', type: 'income', category: 'Salary', amount: 80000 }),
      makeTx({ id: '2', type: 'expense', category: 'Food', amount: 2500 }),
      makeTx({ id: '3', type: 'expense', category: 'Clothes', amount: 3500 }),
      makeTx({ id: '4', type: 'transfer', category: 'Family Support', recipient: 'Mom', amount: 10000 }),
      makeTx({ id: '5', type: 'investment', category: 'Mutual Funds', investmentName: 'Nifty 50', amount: 15000 }),
    ];

    const summary = summarizeTransactions(txs);
    expect(summary.totalIncome).toBe(80000);
    expect(summary.totalSpending).toBe(6000); // ONLY Food + Clothes
    expect(summary.totalTransfers).toBe(10000);
    expect(summary.totalInvested).toBe(15000);
    expect(summary.totalCashOutflow).toBe(31000);
    expect(summary.netCashFlow).toBe(49000);
  });

  it('evaluates budgets using only expense transactions and triggers warning/over states', () => {
    const txs: Transaction[] = [
      makeTx({ id: '1', type: 'expense', category: 'Food', amount: 4200, date: '2026-12-05' }),
      makeTx({ id: '2', type: 'expense', category: 'Clothes', amount: 5500, date: '2026-12-06' }),
      makeTx({ id: '3', type: 'transfer', category: 'Friends', recipient: 'Raj', amount: 20000, date: '2026-12-07' }),
      makeTx({ id: '4', type: 'investment', category: 'Stocks', amount: 30000, date: '2026-12-08' }),
    ];

    const budgets: BudgetConfig = {
      overallMonthlyLimit: 10000,
      categoryLimits: { Food: 5000, Clothes: 4000 },
      warningThresholdPercent: 80,
    };

    const result = getBudgetEvaluation(txs, budgets, '2026-12');
    expect(result.monthSpending).toBe(9700);
    expect(result.overall?.status).toBe('warning'); // 97% >= 80%
    expect(result.overall?.remaining).toBe(300);

    const food = result.categories.find((c) => c.name === 'Food')!;
    expect(food.status).toBe('warning'); // 4200/5000 = 84%
    expect(food.remaining).toBe(800);

    const clothes = result.categories.find((c) => c.name === 'Clothes')!;
    expect(clothes.status).toBe('over'); // 5500/4000 = 137.5%
    expect(clothes.remaining).toBe(-1500);
  });

  it('computes investment totals and gain/loss only for valued holdings', () => {
    const investments: Investment[] = [
      {
        id: '1',
        name: 'Index Fund',
        type: 'mutual_funds',
        amountInvested: 20000,
        dateInvested: '2026-10-01',
        currentValue: 23000,
        note: '',
        updatedAt: '2026-12-01',
      },
      {
        id: '2',
        name: 'Gold ETF',
        type: 'gold',
        amountInvested: 10000,
        dateInvested: '2026-11-01',
        currentValue: null,
        note: '',
        updatedAt: '2026-12-01',
      },
    ];

    const summary = summarizeInvestments(investments);
    expect(summary.totalInvested).toBe(30000);
    expect(summary.valuedInvestedBasis).toBe(20000);
    expect(summary.currentTotalValue).toBe(23000);
    expect(summary.hasAnyCurrentValue).toBe(true);
    expect(summary.gainLossAmount).toBe(3000);
    expect(summary.gainLossPercent).toBeCloseTo(15, 5);
  });

  it('computes recipient totals and Food & Clothes monthly trend', () => {
    const txs: Transaction[] = [
      makeTx({ id: '1', type: 'transfer', category: 'Family', recipient: 'Mom', amount: 5000 }),
      makeTx({ id: '2', type: 'transfer', category: 'Family', recipient: 'Mom', amount: 3000 }),
      makeTx({ id: '3', type: 'transfer', category: 'Friends', recipient: 'Rohan', amount: 1200 }),
      makeTx({ id: '4', type: 'expense', category: 'Food', amount: 1500, date: '2026-12-03' }),
      makeTx({ id: '5', type: 'expense', category: 'Clothes', amount: 2200, date: '2026-12-04' }),
    ];

    const recipients = getRecipientBreakdown(txs);
    expect(recipients[0].recipient).toBe('Mom');
    expect(recipients[0].totalSent).toBe(8000);
    expect(recipients[0].count).toBe(2);

    const trend = getFoodAndClothesTrend(txs, 'monthly', 2, 'monday', '2026-12-11');
    const dec = trend.find((t) => t.key === '2026-12')!;
    expect(dec.food).toBe(1500);
    expect(dec.clothes).toBe(2200);
  });

  it('resolves date presets accurately and formats INR', () => {
    const week = getDateRangeForPreset('this_week', '', '', 'monday', '2026-12-11'); // Friday
    expect(week.start).toBe('2026-12-07');
    expect(week.end).toBe('2026-12-13');

    const month = getDateRangeForPreset('this_month', '', '', 'monday', '2026-12-11');
    expect(month.start).toBe('2026-12-01');
    expect(month.end).toBe('2026-12-31');

    const custom = getDateRangeForPreset('custom', '2026-12-20', '2026-12-01', 'monday', '2026-12-11');
    expect(custom.start).toBe('2026-12-01');
    expect(custom.end).toBe('2026-12-20');

    expect(formatCurrency(125000, 'INR')).toContain('1,25,000');
    expect(formatCurrency(125000, 'INR')).toContain('₹');
  });

  it('exports valid CSV and validates JSON backup imports', () => {
    const csv = buildTransactionsCSV([
      makeTx({ id: '1', note: 'Lunch, "team"', amount: 450 }),
    ]);
    expect(csv).toContain('Date,Type,Category,Amount');
    expect(csv).toContain('"Lunch, ""team"""');

    expect(validateAndNormalizeData(null)).toBeNull();
    expect(validateAndNormalizeData({ foo: 'bar' })).toBeNull();

    const valid = validateAndNormalizeData({
      transactions: [
        { id: 'a', amount: 500, date: '2026-12-01', type: 'expense', category: 'Food', note: 'Tea' },
        { id: 'bad', amount: -50, date: '2026-12-01', type: 'expense', category: 'Food', note: '' },
      ],
      investments: [],
    });
    expect(valid?.transactions).toHaveLength(1);
    expect(valid?.transactions[0].amount).toBe(500);
  });
});
