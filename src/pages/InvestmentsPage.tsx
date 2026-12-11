import React, { useMemo, useState } from 'react';
import { Check, Info, Pencil, Plus, Trash2, TrendingUp, X } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { InteractiveCard } from '../components/InteractiveCard';
import { INVESTMENT_TYPES } from '../constants/defaults';
import { useFinance } from '../context/FinanceContext';
import type { Investment, InvestmentType } from '../types/finance';
import { summarizeInvestments } from '../utils/calculations';
import { getTodayISO } from '../utils/date';
import {
  formatCurrency,
  formatIndianDate,
  formatPercent,
  getCurrencyMeta,
} from '../utils/format';

const INV_TYPE_LABELS: Record<InvestmentType, string> = {
  stocks: 'Stocks',
  mutual_funds: 'Mutual Funds',
  fixed_deposit: 'Fixed Deposit',
  gold: 'Gold',
  crypto: 'Crypto',
  other: 'Other',
};

export const InvestmentsPage: React.FC = () => {
  const {
    data,
    addInvestment,
    updateInvestment,
    deleteInvestment,
    loadSampleData,
  } = useFinance();

  const currency = data.settings.currency;
  const currencyMeta = getCurrencyMeta(currency);
  const summary = useMemo(() => summarizeInvestments(data.investments), [data.investments]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingInv, setEditingInv] = useState<Investment | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<InvestmentType>('mutual_funds');
  const [amountInvested, setAmountInvested] = useState('');
  const [dateInvested, setDateInvested] = useState(getTodayISO());
  const [currentValue, setCurrentValue] = useState('');
  const [note, setNote] = useState('');
  const [alsoLogTx, setAlsoLogTx] = useState(true);
  const [formError, setFormError] = useState('');

  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineValue, setInlineValue] = useState('');
  const [inlineError, setInlineError] = useState('');

  const [pendingDelete, setPendingDelete] = useState<Investment | null>(null);

  const openAddModal = () => {
    setEditingInv(null);
    setName('');
    setType('mutual_funds');
    setAmountInvested('');
    setDateInvested(getTodayISO());
    setCurrentValue('');
    setNote('');
    setAlsoLogTx(true);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (inv: Investment) => {
    setEditingInv(inv);
    setName(inv.name);
    setType(inv.type);
    setAmountInvested(String(inv.amountInvested));
    setDateInvested(inv.dateInvested);
    setCurrentValue(inv.currentValue !== null ? String(inv.currentValue) : '');
    setNote(inv.note);
    setFormError('');
    setFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const amt = Number(amountInvested);
    const cvTrimmed = currentValue.trim();
    const cvNum = cvTrimmed === '' ? null : Number(cvTrimmed);

    if (!trimmedName) {
      setFormError('Investment name is required.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Amount invested must be a positive number greater than 0.');
      return;
    }
    if (!dateInvested || !/^\d{4}-\d{2}-\d{2}$/.test(dateInvested)) {
      setFormError('Please select a valid investment date.');
      return;
    }
    if (cvNum !== null && (!Number.isFinite(cvNum) || cvNum < 0)) {
      setFormError('Current value cannot be negative.');
      return;
    }

    if (editingInv) {
      updateInvestment(editingInv.id, {
        name: trimmedName,
        type,
        amountInvested: Math.round(amt * 100) / 100,
        dateInvested,
        currentValue: cvNum !== null ? Math.round(cvNum * 100) / 100 : null,
        note: note.trim(),
      });
    } else {
      addInvestment(
        {
          name: trimmedName,
          type,
          amountInvested: Math.round(amt * 100) / 100,
          dateInvested,
          currentValue: cvNum !== null ? Math.round(cvNum * 100) / 100 : null,
          note: note.trim(),
        },
        alsoLogTx
      );
    }
    setFormOpen(false);
  };

  const startInlineUpdate = (inv: Investment) => {
    setInlineEditId(inv.id);
    setInlineValue(inv.currentValue !== null ? String(inv.currentValue) : '');
    setInlineError('');
  };

  const saveInlineUpdate = (invId: string) => {
    const trimmed = inlineValue.trim();
    if (trimmed === '') {
      updateInvestment(invId, { currentValue: null });
      setInlineEditId(null);
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0) {
      setInlineError('Enter 0 or a positive value.');
      return;
    }
    updateInvestment(invId, { currentValue: Math.round(num * 100) / 100 });
    setInlineEditId(null);
    setInlineError('');
  };

  return (
    <div className="space-y-6">
      {/* Disclaimer banner */}
      <InteractiveCard accent="emerald" tilt={false} className="px-4 py-3 text-xs text-slate-600">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>
            <strong className="font-semibold text-slate-800">Personal tracking only:</strong>{' '}
            SpendTrack does not provide investment or financial advice. Investment contributions are
            tracked separately and are never counted as everyday expenses.
          </p>
        </div>
      </InteractiveCard>

      {data.investments.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="No investments tracked yet"
          description="Keep track of your mutual funds, stocks, fixed deposits, gold, or other investments in one place."
          steps={[
            'Click "Add investment" to log an asset with the amount invested and date.',
            'Enter or update the current value manually anytime to see your gain or loss in currency and percentage.',
            'New contributions can also be recorded as investment transactions without affecting everyday spending.',
          ]}
          primaryActionLabel="Add your first investment"
          onPrimaryAction={openAddModal}
          showLoadSample
          onLoadSample={loadSampleData}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Portfolio Overview</h2>
              <p className="text-xs text-slate-500">
                {data.investments.length} investment{data.investments.length > 1 ? 's' : ''} tracked
              </p>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="btn-magnetic inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500"
            >
              <Plus className="h-4 w-4" />
              Add investment
            </button>
          </div>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InteractiveCard accent="violet" className="p-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Amount Invested
              </span>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(summary.totalInvested, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Total principal across all holdings</p>
            </InteractiveCard>

            <InteractiveCard accent="sky" className="p-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Current Total Value
              </span>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {summary.hasAnyCurrentValue
                  ? formatCurrency(summary.currentTotalValue, currency)
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.hasAnyCurrentValue
                  ? `Based on ${summary.valuedCount} of ${summary.totalCount} holdings with current value`
                  : 'Update any holding’s current value below'}
              </p>
            </InteractiveCard>

            <InteractiveCard
              accent={summary.gainLossAmount >= 0 ? 'emerald' : 'rose'}
              className="p-5"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Gain or Loss
              </span>
              {summary.hasAnyCurrentValue ? (
                <>
                  <p
                    className={`mt-2 text-2xl font-bold tabular-nums ${
                      summary.gainLossAmount >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {formatCurrency(summary.gainLossAmount, currency, { showPlus: true })}
                  </p>
                  <p
                    className={`mt-1 text-xs font-semibold tabular-nums ${
                      summary.gainLossAmount >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {summary.gainLossPercent !== null
                      ? formatPercent(summary.gainLossPercent, true)
                      : '—'}{' '}
                    <span className="font-normal text-slate-500">
                      on {formatCurrency(summary.valuedInvestedBasis, currency)} valued
                    </span>
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-2xl font-bold text-slate-400">—</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Enter current values to calculate gain/loss
                  </p>
                </>
              )}
            </InteractiveCard>
          </section>

          {/* Holdings List */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.investments.map((inv) => {
              const hasVal = inv.currentValue !== null;
              const diff = hasVal ? inv.currentValue! - inv.amountInvested : 0;
              const pct = hasVal && inv.amountInvested > 0 ? (diff / inv.amountInvested) * 100 : null;
              const isEditingInline = inlineEditId === inv.id;

              return (
                <InteractiveCard
                  key={inv.id}
                  accent={hasVal ? (diff >= 0 ? 'emerald' : 'rose') : 'violet'}
                  tilt={!isEditingInline}
                  tiltStrength={2.4}
                  className="flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                          {INV_TYPE_LABELS[inv.type]}
                        </span>
                        <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                          {inv.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Invested on {formatIndianDate(inv.dateInvested)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(inv)}
                          className="btn-magnetic rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          aria-label="Edit investment"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(inv)}
                          className="btn-magnetic rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete investment"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {inv.note && <p className="mt-2 text-xs text-slate-600">{inv.note}</p>}
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500">Invested</span>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(inv.amountInvested, currency)}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-500">Current value</span>
                        {isEditingInline ? (
                          <div className="mt-0.5">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={inlineValue}
                                onChange={(e) => setInlineValue(e.target.value)}
                                className="w-24 rounded-lg border border-emerald-400 px-2 py-1 text-xs font-semibold text-slate-900 focus:outline-none"
                                aria-label="Update current value"
                              />
                              <button
                                type="button"
                                onClick={() => saveInlineUpdate(inv.id)}
                                className="rounded-md bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                                aria-label="Save current value"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEditId(null)}
                                className="rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-100"
                                aria-label="Cancel update"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            {inlineError && (
                              <p className="mt-1 text-[11px] text-rose-600">{inlineError}</p>
                            )}
                          </div>
                        ) : (
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-slate-900 tabular-nums">
                              {hasVal ? formatCurrency(inv.currentValue!, currency) : 'Not set'}
                            </p>
                            <button
                              type="button"
                              onClick={() => startInlineUpdate(inv)}
                              className="btn-magnetic rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                            >
                              Update
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-slate-500">Gain / Loss</span>
                        {hasVal ? (
                          <p
                            className={`mt-0.5 text-sm font-semibold tabular-nums ${
                              diff >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {formatCurrency(diff, currency, { showPlus: true })}
                            {pct !== null && (
                              <span className="block text-[11px] font-medium">
                                ({formatPercent(pct, true)})
                              </span>
                            )}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-sm text-slate-400">—</p>
                        )}
                      </div>
                    </div>
                  </div>
                </InteractiveCard>
              );
            })}
          </section>
        </>
      )}

      {/* Add / Edit Investment Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inv-modal-title"
        >
          <div className="animate-modal-pop max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="inv-modal-title" className="text-lg font-semibold text-slate-900">
                {editingInv ? 'Edit investment' : 'Add investment'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="inv-name" className="block text-sm font-medium text-slate-700">
                  Investment name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="inv-name"
                  type="text"
                  placeholder="e.g., Parag Parikh Flexi Cap, SBI FD, Nifty 50 ETF"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="inv-type" className="block text-sm font-medium text-slate-700">
                    Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="inv-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as InvestmentType)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {INVESTMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="inv-date" className="block text-sm font-medium text-slate-700">
                    Date invested <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="inv-date"
                    type="date"
                    value={dateInvested}
                    onChange={(e) => setDateInvested(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="inv-amount" className="block text-sm font-medium text-slate-700">
                    Amount invested ({currencyMeta.symbol}) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="inv-amount"
                    type="number"
                    step="any"
                    min="0.01"
                    placeholder="10000"
                    value={amountInvested}
                    onChange={(e) => setAmountInvested(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm tabular-nums focus:border-emerald-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="inv-current" className="block text-sm font-medium text-slate-700">
                    Current value ({currencyMeta.symbol}){' '}
                    <span className="text-xs font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="inv-current"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="Leave blank if unknown"
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inv-note" className="block text-sm font-medium text-slate-700">
                  Note <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="inv-note"
                  type="text"
                  placeholder="e.g., Monthly SIP or maturity date"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {!editingInv && (
                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={alsoLogTx}
                    onChange={(e) => setAlsoLogTx(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    <strong className="font-semibold text-slate-900">
                      Also record as an investment contribution transaction
                    </strong>{' '}
                    (updates Dashboard &ldquo;Amount invested&rdquo; for this date; does not count
                    as an everyday expense).
                  </span>
                </label>
              )}

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-magnetic rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {editingInv ? 'Save changes' : 'Add investment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete investment?"
        description={
          pendingDelete
            ? `This will remove "${pendingDelete.name}" (${formatCurrency(pendingDelete.amountInvested, currency)}) from your portfolio list.`
            : ''
        }
        confirmLabel="Delete investment"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteInvestment(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
