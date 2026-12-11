import React from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { InteractiveCard } from './InteractiveCard';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  steps?: string[];
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  showLoadSample?: boolean;
  onLoadSample?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  steps,
  primaryActionLabel,
  onPrimaryAction,
  showLoadSample = false,
  onLoadSample,
}) => {
  return (
    <InteractiveCard
      accent="emerald"
      tiltStrength={1.5}
      className="border-dashed border-slate-300 p-6 text-center sm:p-10"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-700 shadow-xs">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">{description}</p>

      {steps && steps.length > 0 && (
        <ol className="mx-auto mt-5 max-w-md space-y-2 rounded-xl border border-slate-200/70 bg-slate-50/90 p-4 text-left text-xs text-slate-700 sm:text-sm">
          {steps.map((step, idx) => (
            <li key={idx} className="interactive-row flex items-start gap-2.5 rounded-lg p-1">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}

      {(onPrimaryAction || (showLoadSample && onLoadSample)) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onPrimaryAction && primaryActionLabel && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="btn-magnetic inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500"
            >
              <Plus className="h-4 w-4" />
              {primaryActionLabel}
            </button>
          )}
          {showLoadSample && onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              className="btn-magnetic inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Sparkles className="h-4 w-4 text-amber-500" />
              Load sample data
            </button>
          )}
        </div>
      )}
    </InteractiveCard>
  );
};
