import { createEmptyData, DEFAULT_CATEGORIES } from '../constants/defaults';
import type {
  BudgetConfig,
  CategoryItem,
  CurrencyCode,
  Investment,
  InvestmentType,
  SpendTrackData,
  Transaction,
  TransactionType,
} from '../types/finance';

export const STORAGE_KEY = 'spendtrack_data_v1';

const VALID_TX_TYPES = new Set<TransactionType>(['income', 'expense', 'transfer', 'investment']);
const VALID_INV_TYPES = new Set<InvestmentType>([
  'stocks',
  'mutual_funds',
  'fixed_deposit',
  'gold',
  'crypto',
  'other',
]);
const VALID_CURRENCIES = new Set<CurrencyCode>(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'JPY']);

export function loadSpendTrackData(): SpendTrackData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyData();
    const parsed = JSON.parse(raw);
    const validated = validateAndNormalizeData(parsed);
    return validated ?? createEmptyData();
  } catch {
    return createEmptyData();
  }
}

export function saveSpendTrackData(data: SpendTrackData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function validateAndNormalizeData(raw: unknown): SpendTrackData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (!Array.isArray(obj.transactions) && !Array.isArray(obj.investments)) {
    return null;
  }

  const transactions: Transaction[] = [];
  if (Array.isArray(obj.transactions)) {
    for (const item of obj.transactions) {
      if (!item || typeof item !== 'object') continue;
      const t = item as Record<string, unknown>;
      const amount = Number(t.amount);
      const date = typeof t.date === 'string' ? t.date : '';
      const type = t.type as TransactionType;
      const category = typeof t.category === 'string' ? t.category.trim() : '';
      if (!Number.isFinite(amount) || amount <= 0) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      if (!VALID_TX_TYPES.has(type)) continue;
      if (!category) continue;

      transactions.push({
        id: typeof t.id === 'string' && t.id ? t.id : crypto.randomUUID(),
        amount,
        date,
        type,
        category,
        note: typeof t.note === 'string' ? t.note : '',
        paymentMethod: typeof t.paymentMethod === 'string' && t.paymentMethod ? t.paymentMethod : undefined,
        recipient: typeof t.recipient === 'string' && t.recipient ? t.recipient : undefined,
        investmentName:
          typeof t.investmentName === 'string' && t.investmentName ? t.investmentName : undefined,
        linkedInvestmentId:
          typeof t.linkedInvestmentId === 'string' && t.linkedInvestmentId
            ? t.linkedInvestmentId
            : undefined,
        createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
      });
    }
  }

  const investments: Investment[] = [];
  if (Array.isArray(obj.investments)) {
    for (const item of obj.investments) {
      if (!item || typeof item !== 'object') continue;
      const inv = item as Record<string, unknown>;
      const name = typeof inv.name === 'string' ? inv.name.trim() : '';
      const amountInvested = Number(inv.amountInvested);
      const dateInvested = typeof inv.dateInvested === 'string' ? inv.dateInvested : '';
      const type = inv.type as InvestmentType;
      if (!name || !Number.isFinite(amountInvested) || amountInvested <= 0) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInvested)) continue;
      const safeType = VALID_INV_TYPES.has(type) ? type : 'other';
      const cv =
        inv.currentValue === null || inv.currentValue === undefined || inv.currentValue === ''
          ? null
          : Number(inv.currentValue);

      investments.push({
        id: typeof inv.id === 'string' && inv.id ? inv.id : crypto.randomUUID(),
        name,
        type: safeType,
        amountInvested,
        dateInvested,
        currentValue: cv !== null && Number.isFinite(cv) && cv >= 0 ? cv : null,
        note: typeof inv.note === 'string' ? inv.note : '',
        updatedAt: typeof inv.updatedAt === 'string' ? inv.updatedAt : new Date().toISOString(),
      });
    }
  }

  const categoriesMap = new Map<string, CategoryItem>();
  for (const def of DEFAULT_CATEGORIES) {
    categoriesMap.set(`${def.type}:${def.name.toLowerCase()}`, def);
  }
  if (Array.isArray(obj.categories)) {
    for (const item of obj.categories) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      const name = typeof c.name === 'string' ? c.name.trim() : '';
      const type = c.type as TransactionType;
      if (!name || !VALID_TX_TYPES.has(type)) continue;
      const key = `${type}:${name.toLowerCase()}`;
      if (!categoriesMap.has(key)) {
        categoriesMap.set(key, {
          id: typeof c.id === 'string' && c.id ? c.id : crypto.randomUUID(),
          name,
          type,
          isDefault: Boolean(c.isDefault),
        });
      }
    }
  }

  const rawBudgets = (obj.budgets && typeof obj.budgets === 'object' ? obj.budgets : {}) as Record<
    string,
    unknown
  >;
  const categoryLimits: Record<string, number> = {};
  if (rawBudgets.categoryLimits && typeof rawBudgets.categoryLimits === 'object') {
    for (const [k, v] of Object.entries(rawBudgets.categoryLimits as Record<string, unknown>)) {
      const num = Number(v);
      if (Number.isFinite(num) && num > 0) categoryLimits[k] = num;
    }
  }
  const overallNum = Number(rawBudgets.overallMonthlyLimit);
  const thresholdNum = Number(rawBudgets.warningThresholdPercent);
  const budgets: BudgetConfig = {
    overallMonthlyLimit:
      rawBudgets.overallMonthlyLimit !== null && Number.isFinite(overallNum) && overallNum > 0
        ? overallNum
        : null,
    categoryLimits,
    warningThresholdPercent:
      Number.isFinite(thresholdNum) && thresholdNum >= 50 && thresholdNum <= 99 ? thresholdNum : 80,
  };

  const rawSettings = (
    obj.settings && typeof obj.settings === 'object' ? obj.settings : {}
  ) as Record<string, unknown>;
  const currency = VALID_CURRENCIES.has(rawSettings.currency as CurrencyCode)
    ? (rawSettings.currency as CurrencyCode)
    : 'INR';

  return {
    version: 1,
    transactions,
    investments,
    categories: Array.from(categoriesMap.values()),
    budgets,
    settings: {
      currency,
      weekStartsOn: rawSettings.weekStartsOn === 'sunday' ? 'sunday' : 'monday',
      isSampleDataActive: Boolean(rawSettings.isSampleDataActive),
    },
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildTransactionsCSV(transactions: Transaction[]): string {
  const headers = [
    'Date',
    'Type',
    'Category',
    'Amount',
    'Payment Method',
    'Recipient / Investment',
    'Note',
  ];
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.map((tx) => [
    escapeCsvCell(tx.date),
    escapeCsvCell(tx.type),
    escapeCsvCell(tx.category),
    escapeCsvCell(tx.amount),
    escapeCsvCell(tx.paymentMethod ?? ''),
    escapeCsvCell(tx.recipient ?? tx.investmentName ?? ''),
    escapeCsvCell(tx.note),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
