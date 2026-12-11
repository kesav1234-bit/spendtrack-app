import type { DatePreset, DateRange } from '../types/finance';

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getCurrentMonthISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = parseISODate(dateStr);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function getStartOfWeekISO(
  referenceDateStr: string,
  weekStartsOn: 'monday' | 'sunday' = 'monday'
): string {
  const d = parseISODate(referenceDateStr);
  const day = d.getDay(); // 0 = Sun, 1 = Mon...
  const diff = weekStartsOn === 'monday' ? (day === 0 ? -6 : 1 - day) : -day;
  d.setDate(d.getDate() + diff);
  return toISODate(d);
}

export function getEndOfWeekISO(
  referenceDateStr: string,
  weekStartsOn: 'monday' | 'sunday' = 'monday'
): string {
  return addDaysISO(getStartOfWeekISO(referenceDateStr, weekStartsOn), 6);
}

export function getStartOfMonthISO(yearMonth: string): string {
  return `${yearMonth}-01`;
}

export function getEndOfMonthISO(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const lastDay = new Date(y, m, 0);
  return toISODate(lastDay);
}

export function getDateRangeForPreset(
  preset: DatePreset,
  customStart: string,
  customEnd: string,
  weekStartsOn: 'monday' | 'sunday' = 'monday',
  todayStr: string = getTodayISO()
): DateRange {
  if (preset === 'this_week') {
    const start = getStartOfWeekISO(todayStr, weekStartsOn);
    const end = getEndOfWeekISO(todayStr, weekStartsOn);
    return { start, end, label: 'This week' };
  }
  if (preset === 'this_month') {
    const ym = todayStr.slice(0, 7);
    return {
      start: getStartOfMonthISO(ym),
      end: getEndOfMonthISO(ym),
      label: 'This month',
    };
  }
  if (preset === 'last_30_days') {
    return {
      start: addDaysISO(todayStr, -29),
      end: todayStr,
      label: 'Last 30 days',
    };
  }
  const start = customStart || addDaysISO(todayStr, -29);
  const end = customEnd || todayStr;
  return start <= end
    ? { start, end, label: 'Custom range' }
    : { start: end, end: start, label: 'Custom range' };
}

export function isDateInRange(dateStr: string, start: string, end: string): boolean {
  return dateStr >= start && dateStr <= end;
}

export function getRecentMonthKeys(count: number, refToday: string = getTodayISO()): string[] {
  const [y, m] = refToday.slice(0, 7).split('-').map(Number);
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return keys;
}

export function getRecentWeekRanges(
  count: number,
  weekStartsOn: 'monday' | 'sunday' = 'monday',
  refToday: string = getTodayISO()
): { start: string; end: string; key: string }[] {
  const currentWeekStart = getStartOfWeekISO(refToday, weekStartsOn);
  const ranges: { start: string; end: string; key: string }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = addDaysISO(currentWeekStart, -i * 7);
    const end = addDaysISO(start, 6);
    ranges.push({ start, end, key: start });
  }
  return ranges;
}
