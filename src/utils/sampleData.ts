import { DEFAULT_CATEGORIES } from '../constants/defaults';
import type { Investment, SpendTrackData, Transaction } from '../types/finance';
import { addDaysISO, getTodayISO } from './date';

export function generateSampleData(): SpendTrackData {
  const today = getTodayISO();
  const ym = today.slice(0, 7);
  const prevMonthDate = addDaysISO(`${ym}-01`, -10);
  const prevYm = prevMonthDate.slice(0, 7);
  const twoMonthsAgoDate = addDaysISO(`${prevYm}-01`, -10);
  const twoMonthsAgoYm = twoMonthsAgoDate.slice(0, 7);

  const inv1Id = 'sample-inv-1';
  const inv2Id = 'sample-inv-2';
  const inv3Id = 'sample-inv-3';
  const inv4Id = 'sample-inv-4';

  const investments: Investment[] = [
    {
      id: inv1Id,
      name: 'Nifty 50 Index Fund',
      type: 'mutual_funds',
      amountInvested: 45000,
      dateInvested: `${twoMonthsAgoYm}-05`,
      currentValue: 49200,
      note: 'Monthly SIP in direct growth plan',
      updatedAt: new Date().toISOString(),
    },
    {
      id: inv2Id,
      name: 'Tata Consultancy Services',
      type: 'stocks',
      amountInvested: 32000,
      dateInvested: `${prevYm}-12`,
      currentValue: 34150,
      note: 'Long-term equity holding',
      updatedAt: new Date().toISOString(),
    },
    {
      id: inv3Id,
      name: 'Sovereign Gold Bond / ETF',
      type: 'gold',
      amountInvested: 18000,
      dateInvested: `${prevYm}-20`,
      currentValue: 19100,
      note: 'Portfolio hedge',
      updatedAt: new Date().toISOString(),
    },
    {
      id: inv4Id,
      name: 'HDFC 1-Year Fixed Deposit',
      type: 'fixed_deposit',
      amountInvested: 50000,
      dateInvested: `${twoMonthsAgoYm}-18`,
      currentValue: 51400,
      note: '7.1% p.a. emergency reserve',
      updatedAt: new Date().toISOString(),
    },
  ];

  const tx = (
    id: string,
    date: string,
    type: Transaction['type'],
    category: string,
    amount: number,
    note: string,
    extra?: Partial<Transaction>
  ): Transaction => ({
    id,
    date: date > today ? today : date,
    type,
    category,
    amount,
    note,
    createdAt: new Date().toISOString(),
    ...extra,
  });

  const transactions: Transaction[] = [
    // Current month & this week
    tx('s-1', `${ym}-01`, 'income', 'Salary', 92000, 'Monthly salary credit', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-2', `${ym}-02`, 'expense', 'Housing', 22000, 'Apartment rent', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-3', `${ym}-03`, 'investment', 'Mutual Funds', 15000, 'Monthly Nifty 50 SIP', {
      paymentMethod: 'UPI',
      investmentName: 'Nifty 50 Index Fund',
      linkedInvestmentId: inv1Id,
    }),
    tx('s-4', `${ym}-04`, 'expense', 'Bills', 3250, 'Electricity + Fiber broadband', {
      paymentMethod: 'UPI',
    }),
    tx('s-5', `${ym}-05`, 'transfer', 'Family Support', 8000, 'Sent home to Mom', {
      paymentMethod: 'UPI',
      recipient: 'Mom',
    }),
    tx('s-6', addDaysISO(today, -6), 'expense', 'Groceries', 2480, 'Weekly vegetables, milk, staples', {
      paymentMethod: 'UPI',
    }),
    tx('s-7', addDaysISO(today, -5), 'expense', 'Food', 920, 'Lunch with team & filter coffee', {
      paymentMethod: 'UPI',
    }),
    tx('s-8', addDaysISO(today, -4), 'expense', 'Clothes', 3499, 'Work shirts and cotton trousers', {
      paymentMethod: 'Credit Card',
    }),
    tx('s-9', addDaysISO(today, -3), 'transfer', 'Friends & Split Bills', 1450, 'Dinner bill split', {
      paymentMethod: 'UPI',
      recipient: 'Rohan',
    }),
    tx('s-10', addDaysISO(today, -2), 'expense', 'Transport', 1200, 'Metro card recharge & cab', {
      paymentMethod: 'UPI',
    }),
    tx('s-11', addDaysISO(today, -1), 'expense', 'Food', 680, 'South Indian dinner & snacks', {
      paymentMethod: 'UPI',
    }),
    tx('s-12', today, 'expense', 'Groceries', 1350, 'Fresh fruits and pantry restock', {
      paymentMethod: 'UPI',
    }),
    tx('s-13', addDaysISO(today, -8), 'expense', 'Health', 1450, 'Pharmacy & vitamin supplements', {
      paymentMethod: 'Debit Card',
    }),
    tx('s-14', addDaysISO(today, -10), 'expense', 'Food', 1850, 'Weekend dinner', {
      paymentMethod: 'Credit Card',
    }),
    tx('s-15', addDaysISO(today, -12), 'transfer', 'Friends & Split Bills', 2200, 'Shared concert tickets', {
      paymentMethod: 'UPI',
      recipient: 'Ananya',
    }),

    // Previous month
    tx('s-16', `${prevYm}-01`, 'income', 'Salary', 92000, 'Monthly salary credit', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-17', `${prevYm}-14`, 'income', 'Freelance', 14500, 'UI audit consulting', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-18', `${prevYm}-02`, 'expense', 'Housing', 22000, 'Apartment rent', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-19', `${prevYm}-06`, 'expense', 'Groceries', 5400, 'Monthly supermarket run', {
      paymentMethod: 'Debit Card',
    }),
    tx('s-20', `${prevYm}-11`, 'expense', 'Food', 4200, 'Dining out & office lunches', {
      paymentMethod: 'UPI',
    }),
    tx('s-21', `${prevYm}-16`, 'expense', 'Clothes', 2799, 'Running shoes', {
      paymentMethod: 'Credit Card',
    }),
    tx('s-22', `${prevYm}-12`, 'investment', 'Stocks', 16000, 'TCS shares purchase', {
      paymentMethod: 'Bank Transfer',
      investmentName: 'Tata Consultancy Services',
      linkedInvestmentId: inv2Id,
    }),
    tx('s-23', `${prevYm}-20`, 'investment', 'Gold', 9000, 'Gold ETF addition', {
      paymentMethod: 'UPI',
      investmentName: 'Sovereign Gold Bond / ETF',
      linkedInvestmentId: inv3Id,
    }),
    tx('s-24', `${prevYm}-08`, 'transfer', 'Family Support', 8000, 'Sent home to Mom', {
      paymentMethod: 'UPI',
      recipient: 'Mom',
    }),
    tx('s-25', `${prevYm}-22`, 'expense', 'Bills', 3100, 'Electricity, gas & mobile', {
      paymentMethod: 'UPI',
    }),

    // Two months ago
    tx('s-26', `${twoMonthsAgoYm}-01`, 'income', 'Salary', 90000, 'Monthly salary credit', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-27', `${twoMonthsAgoYm}-02`, 'expense', 'Housing', 22000, 'Apartment rent', {
      paymentMethod: 'Bank Transfer',
    }),
    tx('s-28', `${twoMonthsAgoYm}-09`, 'expense', 'Food', 3600, 'Cafes and meals', {
      paymentMethod: 'UPI',
    }),
    tx('s-29', `${twoMonthsAgoYm}-19`, 'expense', 'Clothes', 1950, 'Casual wear', {
      paymentMethod: 'Debit Card',
    }),
    tx('s-30', `${twoMonthsAgoYm}-05`, 'investment', 'Mutual Funds', 15000, 'Monthly Nifty 50 SIP', {
      paymentMethod: 'UPI',
      investmentName: 'Nifty 50 Index Fund',
      linkedInvestmentId: inv1Id,
    }),
  ];

  return {
    version: 1,
    transactions,
    investments,
    categories: DEFAULT_CATEGORIES,
    budgets: {
      overallMonthlyLimit: 45000,
      categoryLimits: {
        Food: 4500,
        Clothes: 4000,
        Groceries: 6000,
        Transport: 3000,
      },
      warningThresholdPercent: 80,
    },
    settings: {
      currency: 'INR',
      weekStartsOn: 'monday',
      isSampleDataActive: true,
    },
  };
}
