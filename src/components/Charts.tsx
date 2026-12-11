import React, { useState } from 'react';
import type { CurrencyCode } from '../types/finance';
import type { CategoryTrendPoint, TimeSeriesPoint } from '../utils/calculations';
import { formatCompactCurrency, formatCurrency } from '../utils/format';

interface CashFlowBarChartProps {
  points: TimeSeriesPoint[];
  currency: CurrencyCode;
}

export const CashFlowBarChart: React.FC<CashFlowBarChartProps> = ({ points, currency }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  const hasAnyValue = points.some(
    (p) => p.income > 0 || p.spending > 0 || p.transfers > 0 || p.invested > 0
  );

  if (!hasAnyValue) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500">
        No transactions recorded for these periods yet. Add a transaction to see your trend chart.
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...points.flatMap((p) => [p.income, p.spending, p.transfers, p.invested])
  );

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  const handleAreaMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursorPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div>
      {/* Legend + active period readout */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500 shadow-xs" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500 shadow-xs" />
            Spending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-500 shadow-xs" />
            Transfers
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-violet-500 shadow-xs" />
            Invested
          </span>
        </div>

        {activePoint && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-1.5 text-slate-700 tabular-nums transition-all">
            <span className="font-semibold text-slate-900">{activePoint.label}:</span>{' '}
            <span className="text-emerald-700">
              In {formatCompactCurrency(activePoint.income, currency)}
            </span>
            {' · '}
            <span className="text-rose-700">
              Spend {formatCompactCurrency(activePoint.spending, currency)}
            </span>
            {' · '}
            <span className="text-sky-700">
              Trf {formatCompactCurrency(activePoint.transfers, currency)}
            </span>
            {' · '}
            <span className="text-violet-700">
              Inv {formatCompactCurrency(activePoint.invested, currency)}
            </span>
          </div>
        )}
      </div>

      {/* Bar chart area */}
      <div
        className="relative flex h-56 items-end gap-2 border-b border-slate-200 pt-6 pb-1 sm:gap-4"
        onMouseMove={handleAreaMouseMove}
        onMouseLeave={() => {
          setHoveredIndex(null);
          setCursorPos(null);
        }}
      >
        {/* Horizontal reference lines */}
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-1 flex flex-col justify-between">
          {[1, 0.5, 0].map((ratio) => (
            <div key={ratio} className="flex items-center border-t border-dashed border-slate-100">
              <span className="chart-reference-label -mt-4 bg-white/90 pr-1 text-[10px] text-slate-400 tabular-nums">
                {ratio > 0 ? formatCompactCurrency(maxVal * ratio, currency) : ''}
              </span>
            </div>
          ))}
        </div>

        {/* Floating cursor tooltip on desktop hover */}
        {hoveredIndex !== null && cursorPos && points[hoveredIndex] && (
          <div
            style={{
              left: `${Math.min(Math.max(cursorPos.x, 80), 420)}px`,
              top: `${Math.max(cursorPos.y - 84, 4)}px`,
              transform: 'translateX(-50%)',
            }}
            className="pointer-events-none absolute z-30 hidden w-48 rounded-xl border border-slate-200 bg-slate-900/95 p-2.5 text-[11px] text-white shadow-xl backdrop-blur-md transition-all duration-75 sm:block"
          >
            <div className="mb-1 border-b border-white/10 pb-1 font-semibold text-emerald-300">
              {points[hoveredIndex].label}
            </div>
            <div className="space-y-0.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-300">Income</span>
                <span className="font-medium text-emerald-300">
                  {formatCurrency(points[hoveredIndex].income, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Spending</span>
                <span className="font-medium text-rose-300">
                  {formatCurrency(points[hoveredIndex].spending, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Transfers</span>
                <span className="font-medium text-sky-300">
                  {formatCurrency(points[hoveredIndex].transfers, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Invested</span>
                <span className="font-medium text-violet-300">
                  {formatCurrency(points[hoveredIndex].invested, currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {points.map((point, idx) => {
          const isHovered = hoveredIndex === idx;
          const isDimmed = hoveredIndex !== null && hoveredIndex !== idx;
          const h = (val: number) => `${Math.max(val > 0 ? 4 : 0, (val / maxVal) * 100)}%`;

          return (
            <button
              key={point.key}
              type="button"
              onMouseEnter={() => setHoveredIndex(idx)}
              onFocus={() => setHoveredIndex(idx)}
              onClick={() => setHoveredIndex(idx)}
              className={`group relative z-10 flex h-full flex-1 flex-col items-center justify-end rounded-xl px-1 pt-2 transition-all duration-200 ${
                isHovered
                  ? 'bg-emerald-50/70 ring-1 ring-emerald-200/80'
                  : isDimmed
                    ? 'opacity-55'
                    : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex h-44 w-full max-w-[68px] items-end justify-center gap-0.5 sm:gap-1">
                <div
                  style={{ height: h(point.income) }}
                  className={`w-1/4 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300 ${
                    isHovered ? 'scale-y-103 brightness-110' : ''
                  }`}
                />
                <div
                  style={{ height: h(point.spending) }}
                  className={`w-1/4 rounded-t-md bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-300 ${
                    isHovered ? 'scale-y-103 brightness-110' : ''
                  }`}
                />
                <div
                  style={{ height: h(point.transfers) }}
                  className={`w-1/4 rounded-t-md bg-gradient-to-t from-sky-600 to-sky-400 transition-all duration-300 ${
                    isHovered ? 'scale-y-103 brightness-110' : ''
                  }`}
                />
                <div
                  style={{ height: h(point.invested) }}
                  className={`w-1/4 rounded-t-md bg-gradient-to-t from-violet-600 to-violet-400 transition-all duration-300 ${
                    isHovered ? 'scale-y-103 brightness-110' : ''
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* X-axis labels */}
      <div className="mt-2 flex gap-2 sm:gap-4">
        {points.map((point, idx) => (
          <div
            key={point.key}
            className={`flex-1 truncate text-center text-[11px] transition-colors ${
              hoveredIndex === idx ? 'font-semibold text-emerald-700' : 'text-slate-500'
            }`}
          >
            {point.label}
          </div>
        ))}
      </div>
    </div>
  );
};

interface FoodClothesTrendChartProps {
  points: CategoryTrendPoint[];
  currency: CurrencyCode;
}

export const FoodClothesTrendChart: React.FC<FoodClothesTrendChartProps> = ({
  points,
  currency,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const hasData = points.some((p) => p.food > 0 || p.clothes > 0);

  if (!hasData) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500">
        No Food or Clothes expenses recorded in these periods yet.
      </div>
    );
  }

  const maxVal = Math.max(1, ...points.flatMap((p) => [p.food, p.clothes]));
  const active = selectedIdx !== null ? points[selectedIdx] : points[points.length - 1];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
            Food
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" />
            Clothes
          </span>
        </div>
        {active && (
          <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-slate-700 tabular-nums">
            <span className="font-semibold text-slate-900">{active.label}:</span>{' '}
            <span className="text-amber-700">Food {formatCurrency(active.food, currency)}</span>
            {' · '}
            <span className="text-indigo-700">
              Clothes {formatCurrency(active.clothes, currency)}
            </span>
          </div>
        )}
      </div>

      <div
        className="flex h-36 items-end gap-3 border-b border-slate-200 pt-2 pb-1"
        onMouseLeave={() => setSelectedIdx(null)}
      >
        {points.map((p, idx) => {
          const isHovered = selectedIdx === idx;
          const isDimmed = selectedIdx !== null && selectedIdx !== idx;
          const fh = `${Math.max(p.food > 0 ? 5 : 0, (p.food / maxVal) * 100)}%`;
          const ch = `${Math.max(p.clothes > 0 ? 5 : 0, (p.clothes / maxVal) * 100)}%`;
          return (
            <button
              key={p.key}
              type="button"
              onMouseEnter={() => setSelectedIdx(idx)}
              onFocus={() => setSelectedIdx(idx)}
              onClick={() => setSelectedIdx(idx)}
              className={`flex h-full flex-1 items-end justify-center gap-1.5 rounded-xl px-1 pt-2 transition-all duration-200 ${
                isHovered
                  ? 'bg-amber-50/70 ring-1 ring-amber-200/80'
                  : isDimmed
                    ? 'opacity-55'
                    : 'hover:bg-slate-50'
              }`}
            >
              <div
                style={{ height: fh }}
                className={`w-3.5 rounded-t-md bg-gradient-to-t from-amber-600 to-amber-400 transition-all duration-300 sm:w-5 ${
                  isHovered ? 'scale-x-110 brightness-105' : ''
                }`}
                title={`Food: ${formatCurrency(p.food, currency)}`}
              />
              <div
                style={{ height: ch }}
                className={`w-3.5 rounded-t-md bg-gradient-to-t from-indigo-600 to-indigo-400 transition-all duration-300 sm:w-5 ${
                  isHovered ? 'scale-x-110 brightness-105' : ''
                }`}
                title={`Clothes: ${formatCurrency(p.clothes, currency)}`}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-1.5 flex gap-3">
        {points.map((p, idx) => (
          <div
            key={p.key}
            className={`flex-1 truncate text-center text-[11px] transition-colors ${
              selectedIdx === idx ? 'font-semibold text-slate-900' : 'text-slate-500'
            }`}
          >
            {p.label}
          </div>
        ))}
      </div>
    </div>
  );
};

interface CategoryDonutChartProps {
  items: { category: string; amount: number; count: number; sharePercent: number }[];
  currency: CurrencyCode;
}

const SLICE_COLORS = [
  '#10b981', // emerald
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#0ea5e9', // sky
  '#f43f5e', // rose
  '#8b5cf6', // violet
];

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({ items, currency }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        No everyday expenses recorded in this period.
      </p>
    );
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = items.map((item, idx) => {
    const pct = total > 0 ? item.amount / total : 0;
    const strokeLength = pct * circumference;
    const dashOffset = -cumulativePercent * circumference;
    cumulativePercent += pct;
    return {
      ...item,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
      strokeLength,
      dashOffset,
    };
  });

  const activeItem = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      {/* Interactive SVG Donut */}
      <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90 overflow-visible">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="18"
          />
          {segments.map((seg, idx) => {
            const isHovered = hoveredIdx === idx;
            const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
            return (
              <circle
                key={seg.category}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 23 : 18}
                strokeDasharray={`${Math.max(0, seg.strokeLength - 1.5)} ${circumference}`}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer transition-all duration-200"
                style={{ opacity: isDimmed ? 0.45 : 1 }}
              />
            );
          })}
        </svg>

        {/* Center Live Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="max-w-[92px] truncate text-[11px] font-medium text-slate-500">
            {activeItem ? activeItem.category : 'Total Spending'}
          </span>
          <span className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
            {formatCompactCurrency(activeItem ? activeItem.amount : total, currency)}
          </span>
          {activeItem && (
            <span className="text-[10px] font-semibold text-emerald-700 tabular-nums">
              {activeItem.sharePercent.toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      {/* Interactive Legend */}
      <div className="w-full flex-1 space-y-2">
        {segments.map((seg, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={seg.category}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`interactive-row cursor-pointer rounded-xl px-2.5 py-1.5 ${
                isHovered
                  ? 'chart-category-active bg-slate-100/90 shadow-2xs'
                  : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                  <span
                    className="h-2.5 w-2.5 rounded-full transition-transform"
                    style={{
                      backgroundColor: seg.color,
                      transform: isHovered ? 'scale(1.35)' : 'scale(1)',
                    }}
                  />
                  {seg.category}
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(seg.amount, currency)}{' '}
                  <span className="font-normal text-slate-500">
                    ({seg.sharePercent.toFixed(0)}%)
                  </span>
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{
                    width: `${Math.min(100, seg.sharePercent)}%`,
                    backgroundColor: seg.color,
                  }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
