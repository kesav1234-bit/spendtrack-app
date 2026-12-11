import type { CategoryItem, CurrencyCode, InvestmentType, SpendTrackData } from '../types/finance';

export const CURRENCY_OPTIONS: {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham (AED)', locale: 'en-AE' },
  { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar (S$)', locale: 'en-SG' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'ja-JP' },
];

export const PAYMENT_METHODS: string[] = [
  'UPI',
  'Bank Transfer',
  'Debit Card',
  'Credit Card',
  'Cash',
  'Wallet',
  'Other',
];

export const INVESTMENT_TYPES: { value: InvestmentType; label: string }[] = [
  { value: 'stocks', label: 'Stocks' },
  { value: 'mutual_funds', label: 'Mutual Funds' },
  { value: 'fixed_deposit', label: 'Fixed Deposit' },
  { value: 'gold', label: 'Gold' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'other', label: 'Other' },
];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  // Expenses
  { id: 'exp-food', name: 'Food', type: 'expense', isDefault: true },
  { id: 'exp-groceries', name: 'Groceries', type: 'expense', isDefault: true },
  { id: 'exp-clothes', name: 'Clothes', type: 'expense', isDefault: true },
  { id: 'exp-transport', name: 'Transport', type: 'expense', isDefault: true },
  { id: 'exp-housing', name: 'Housing', type: 'expense', isDefault: true },
  { id: 'exp-bills', name: 'Bills', type: 'expense', isDefault: true },
  { id: 'exp-health', name: 'Health', type: 'expense', isDefault: true },
  { id: 'exp-entertainment', name: 'Entertainment', type: 'expense', isDefault: true },
  { id: 'exp-education', name: 'Education', type: 'expense', isDefault: true },
  { id: 'exp-other', name: 'Other', type: 'expense', isDefault: true },
  // Income
  { id: 'inc-salary', name: 'Salary', type: 'income', isDefault: true },
  { id: 'inc-freelance', name: 'Freelance', type: 'income', isDefault: true },
  { id: 'inc-bonus', name: 'Bonus', type: 'income', isDefault: true },
  { id: 'inc-dividend', name: 'Dividends / Interest', type: 'income', isDefault: true },
  { id: 'inc-other', name: 'Other Income', type: 'income', isDefault: true },
  // Transfers
  { id: 'trf-family', name: 'Family Support', type: 'transfer', isDefault: true },
  { id: 'trf-friends', name: 'Friends & Split Bills', type: 'transfer', isDefault: true },
  { id: 'trf-loan', name: 'Loan / Advance', type: 'transfer', isDefault: true },
  { id: 'trf-other', name: 'Other Transfer', type: 'transfer', isDefault: true },
  // Investment contributions
  { id: 'inv-mutual-funds', name: 'Mutual Funds', type: 'investment', isDefault: true },
  { id: 'inv-stocks', name: 'Stocks', type: 'investment', isDefault: true },
  { id: 'inv-fd', name: 'Fixed Deposit', type: 'investment', isDefault: true },
  { id: 'inv-gold', name: 'Gold', type: 'investment', isDefault: true },
  { id: 'inv-crypto', name: 'Crypto', type: 'investment', isDefault: true },
  { id: 'inv-other', name: 'Other Investment', type: 'investment', isDefault: true },
];

export const createEmptyData = (): SpendTrackData => ({
  version: 1,
  transactions: [],
  investments: [],
  categories: DEFAULT_CATEGORIES,
  budgets: {
    overallMonthlyLimit: null,
    categoryLimits: {},
    warningThresholdPercent: 80,
  },
  settings: {
    currency: 'INR',
    weekStartsOn: 'monday',
    isSampleDataActive: false,
  },
});
