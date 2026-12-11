import React, { useEffect, useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { PAYMENT_METHODS } from '../constants/defaults';
import { useFinance } from '../context/FinanceContext';
import type { TransactionType } from '../types/finance';
import { getTodayISO } from '../utils/date';
import { getCurrencyMeta } from '../utils/format';

const TYPE_META: {
  type: TransactionType;
  label: string;
  hint: string;
  activeClass: string;
}[] = [
  {
    type: 'expense',
    label: 'Expense',
    hint: 'Purchases, groceries, food, clothes, and bills',
    activeClass: 'border-rose-500 bg-rose-50 text-rose-800',
  },
  {
    type: 'income',
    label: 'Income',
    hint: 'Salary, freelance, bonus, dividends, or refunds',
    activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-800',
  },
  {
    type: 'transfer',
    label: 'Transfer',
    hint: 'Money sent to family, friends, or split bills (not counted as expense)',
    activeClass: 'border-sky-500 bg-sky-50 text-sky-800',
  },
  {
    type: 'investment',
    label: 'Investment',
    hint: 'Contribution to mutual funds, stocks, FD, gold, etc. (not counted as expense)',
    activeClass: 'border-violet-500 bg-violet-50 text-violet-800',
  },
];

export const TransactionModal: React.FC = () => {
  const {
    data,
    txModalOpen,
    txModalInitialType,
    editingTransaction,
    closeTransactionModal,
    addTransaction,
    updateTransaction,
    addCategory,
  } = useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [recipient, setRecipient] = useState('');
  const [investmentName, setInvestmentName] = useState('');
  const [error, setError] = useState('');

  // Inline custom category state
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [catError, setCatError] = useState('');

  const categoriesForType = useMemo(
    () => data.categories.filter((c) => c.type === type),
    [data.categories, type]
  );

  const pastRecipients = useMemo(() => {
    const set = new Set<string>();
    for (const tx of data.transactions) {
      if (tx.type === 'transfer' && tx.recipient?.trim()) set.add(tx.recipient.trim());
    }
    return Array.from(set).sort();
  }, [data.transactions]);

  const knownInvestments = useMemo(() => {
    const set = new Set<string>();
    for (const inv of data.investments) set.add(inv.name);
    for (const tx of data.transactions) {
      if (tx.type === 'investment' && tx.investmentName?.trim()) set.add(tx.investmentName.trim());
    }
    return Array.from(set).sort();
  }, [data.investments, data.transactions]);

  useEffect(() => {
    if (!txModalOpen) return;
    setError('');
    setAddingCat(false);
    setNewCatName('');
    setCatError('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setDate(editingTransaction.date);
      setCategory(editingTransaction.category);
      setNote(editingTransaction.note);
      setPaymentMethod(editingTransaction.paymentMethod ?? '');
      setRecipient(editingTransaction.recipient ?? '');
      setInvestmentName(editingTransaction.investmentName ?? '');
    } else {
      const initType = txModalInitialType;
      setType(initType);
      setAmount('');
      setDate(getTodayISO());
      const firstCat = data.categories.find((c) => c.type === initType)?.name ?? '';
      setCategory(firstCat);
      setNote('');
      setPaymentMethod('UPI');
      setRecipient('');
      setInvestmentName('');
    }
  }, [txModalOpen, editingTransaction, txModalInitialType, data.categories]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const matching = data.categories.filter((c) => c.type === nextType);
    if (!matching.some((c) => c.name === category)) {
      setCategory(matching[0]?.name ?? '');
    }
    setAddingCat(false);
    setCatError('');
  };

  const handleCreateCategory = () => {
    const res = addCategory(newCatName, type);
    if (!res.ok) {
      setCatError(res.error ?? 'Could not add category.');
      return;
    }
    setCategory(newCatName.trim());
    setNewCatName('');
    setAddingCat(false);
    setCatError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive amount greater than 0.');
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Please choose a valid transaction date.');
      return;
    }
    if (!category.trim()) {
      setError('Please select or create a category.');
      return;
    }
    if (type === 'transfer' && !recipient.trim()) {
      setError('Please enter who you sent money to.');
      return;
    }

    const payload = {
      amount: Math.round(numericAmount * 100) / 100,
      date,
      type,
      category: category.trim(),
      note: note.trim(),
      paymentMethod: paymentMethod.trim() || undefined,
      recipient: type === 'transfer' ? recipient.trim() : undefined,
      investmentName:
        type === 'investment' && investmentName.trim() ? investmentName.trim() : undefined,
      linkedInvestmentId: editingTransaction?.linkedInvestmentId,
    };

    if (editingTransaction) {
      updateTransaction(editingTransaction.id, payload);
    } else {
      addTransaction(payload);
    }
    closeTransactionModal();
  };

  if (!txModalOpen) return null;

  const currencyMeta = getCurrencyMeta(data.settings.currency);
  const currentTypeMeta = TYPE_META.find((t) => t.type === type)!;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="animate-modal-pop max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900">
            {editingTransaction ? 'Edit transaction' : 'Add transaction'}
          </h2>
          <button
            type="button"
            onClick={closeTransactionModal}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Type selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Transaction type
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TYPE_META.map((item) => {
                const selected = type === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleTypeChange(item.type)}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                      selected
                        ? item.activeClass
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{currentTypeMeta.hint}</p>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700">
                Amount ({currencyMeta.symbol}) <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-500">
                  {currencyMeta.symbol}
                </span>
                <input
                  id="tx-amount"
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm font-medium text-slate-900 tabular-nums focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Category + inline custom category */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="tx-category" className="block text-sm font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setAddingCat((v) => !v);
                  setCatError('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingCat ? 'Cancel' : 'New category'}
              </button>
            </div>

            {addingCat ? (
              <div className="mt-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={`New ${type} category name`}
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Add
                  </button>
                </div>
                {catError && <p className="mt-1 text-xs text-rose-600">{catError}</p>}
              </div>
            ) : (
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                required
              >
                {categoriesForType.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Recipient (when transfer) */}
          {type === 'transfer' && (
            <div>
              <label htmlFor="tx-recipient" className="block text-sm font-medium text-slate-700">
                Recipient (who you sent money to) <span className="text-rose-500">*</span>
              </label>
              <input
                id="tx-recipient"
                type="text"
                list="recipient-suggestions"
                placeholder="e.g., Mom, Rohan, Landlord"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                required
              />
              <datalist id="recipient-suggestions">
                {pastRecipients.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
          )}

          {/* Investment Name (when investment contribution) */}
          {type === 'investment' && (
            <div>
              <label htmlFor="tx-inv-name" className="block text-sm font-medium text-slate-700">
                Investment name
              </label>
              <input
                id="tx-inv-name"
                type="text"
                list="investment-suggestions"
                placeholder="e.g., Nifty 50 Index Fund, PPF, Gold ETF"
                value={investmentName}
                onChange={(e) => setInvestmentName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
              <datalist id="investment-suggestions">
                {knownInvestments.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
          )}

          {/* Payment method */}
          <div>
            <label htmlFor="tx-payment" className="block text-sm font-medium text-slate-700">
              Payment method <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <select
              id="tx-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            >
              <option value="">Not specified</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700">
              Note or description{' '}
              <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder={
                type === 'transfer'
                  ? 'e.g., Dinner split or monthly family support'
                  : 'e.g., Weekly groceries at DMart'
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={closeTransactionModal}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
            >
              {editingTransaction ? 'Save changes' : 'Save transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
