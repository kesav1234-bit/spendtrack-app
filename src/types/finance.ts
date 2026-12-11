export type TransactionType = 'income' | 'expense' | 'transfer' | 'investment';

export type InvestmentType =
  | 'stocks'
  | 'mutual_funds'
  | 'fixed_deposit'
  | 'gold'
  | 'crypto'
  | 'other';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD' | 'JPY';

export type DatePreset = 'this_week' | 'this_month' | 'last_30_days' | 'custom';

export type AppPage =
  | 'dashboard'
  | 'transactions'
  | 'investments'
  | 'budgets'
  | 'settings'
  | 'about'
  | 'profile';

export interface CategoryItem {
  id: string;
  name: string;
  type: TransactionType;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  note: string;
  paymentMethod?: string;
  recipient?: string; // for transfer
  investmentName?: string; // for investment contribution
  linkedInvestmentId?: string;
  createdAt: string;
}

export interface Investment {
  id: string;
  name: string;
  type: InvestmentType;
  amountInvested: number;
  dateInvested: string; // YYYY-MM-DD
  currentValue: number | null; // null if not yet entered
  note: string;
  updatedAt: string;
}

export interface BudgetConfig {
  overallMonthlyLimit: number | null;
  categoryLimits: Record<string, number>; // category name -> monthly limit
  warningThresholdPercent: number; // default 80
}

export interface AppSettings {
  currency: CurrencyCode;
  weekStartsOn: 'monday' | 'sunday';
  isSampleDataActive: boolean;
}

export interface SpendTrackData {
  version: number;
  transactions: Transaction[];
  investments: Investment[];
  categories: CategoryItem[];
  budgets: BudgetConfig;
  settings: AppSettings;
}

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  label: string;
}
