import { CURRENCY_OPTIONS } from '../constants/defaults';
import type { CurrencyCode } from '../types/finance';

export function getCurrencyMeta(currency: CurrencyCode) {
  return CURRENCY_OPTIONS.find((c) => c.code === currency) ?? CURRENCY_OPTIONS[0];
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { maximumFractionDigits?: number; showPlus?: boolean }
): string {
  const meta = getCurrencyMeta(currency);
  const maxDigits =
    options?.maximumFractionDigits ?? (currency === 'JPY' ? 0 : Number.isInteger(amount) ? 0 : 2);
  const absFormatted = new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: currency === 'JPY' ? 0 : Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: maxDigits,
  }).format(Math.abs(amount));

  if (amount < 0) return `-${absFormatted}`;
  if (options?.showPlus && amount > 0) return `+${absFormatted}`;
  return absFormatted;
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const meta = getCurrencyMeta(currency);
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (currency === 'INR') {
    if (abs >= 1_00_00_000) return `${sign}${meta.symbol}${(abs / 1_00_00_000).toFixed(1)}Cr`;
    if (abs >= 1_00_000) return `${sign}${meta.symbol}${(abs / 1_00_000).toFixed(1)}L`;
    if (abs >= 1_000) return `${sign}${meta.symbol}${(abs / 1_000).toFixed(1)}K`;
    return `${sign}${meta.symbol}${Math.round(abs)}`;
  }

  if (abs >= 1_000_000) return `${sign}${meta.symbol}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${meta.symbol}${(abs / 1_000).toFixed(1)}K`;
  return `${sign}${meta.symbol}${Math.round(abs)}`;
}

export function formatIndianDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatMonthLabel(yearMonth: string): string {
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth;
  const [y, m] = yearMonth.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatPercent(value: number, showPlus = false): string {
  const fixed = Math.abs(value).toFixed(1);
  if (value < 0) return `-${fixed}%`;
  if (showPlus && value > 0) return `+${fixed}%`;
  return `${fixed}%`;
}
