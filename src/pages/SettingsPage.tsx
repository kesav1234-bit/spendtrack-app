import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  Plus,
  Sparkles,
  Sun,
  Moon,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { InteractiveCard } from '../components/InteractiveCard';
import { CURRENCY_OPTIONS } from '../constants/defaults';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../context/ThemeContext';
import type { CurrencyCode, TransactionType } from '../types/finance';
import { getTodayISO } from '../utils/date';
import {
  buildTransactionsCSV,
  downloadTextFile,
  validateAndNormalizeData,
} from '../utils/storage';

export const SettingsPage: React.FC = () => {
  const {
    data,
    updateSettings,
    updateBudgets,
    addCategory,
    deleteCategory,
    loadSampleData,
    clearAllData,
    restoreFromBackup,
  } = useFinance();
  const { theme, setTheme } = useTheme();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [catStatus, setCatStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [dataMessage, setDataMessage] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCategory(newCatName, catType);
    if (!res.ok) {
      setCatStatus({ ok: false, msg: res.error ?? 'Could not add category.' });
      return;
    }
    setCatStatus({ ok: true, msg: `Added "${newCatName.trim()}" to ${catType} categories.` });
    setNewCatName('');
  };

  const handleExportCSV = () => {
    if (data.transactions.length === 0) {
      setDataMessage({ ok: false, msg: 'No transactions to export as CSV.' });
      return;
    }
    const csv = buildTransactionsCSV(data.transactions);
    downloadTextFile(`spendtrack-transactions-${getTodayISO()}.csv`, csv, 'text/csv;charset=utf-8');
    setDataMessage({
      ok: true,
      msg: `Exported ${data.transactions.length} transactions to CSV.`,
    });
  };

  const handleExportJSON = () => {
    const json = JSON.stringify(data, null, 2);
    downloadTextFile(
      `spendtrack-backup-${getTodayISO()}.json`,
      json,
      'application/json;charset=utf-8'
    );
    setDataMessage({ ok: true, msg: 'Full JSON backup downloaded.' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateAndNormalizeData(parsed);
      if (!validated) {
        setDataMessage({
          ok: false,
          msg: 'Invalid SpendTrack backup file. Please select a valid JSON backup.',
        });
        return;
      }
      restoreFromBackup(validated);
      setDataMessage({
        ok: true,
        msg: `Restored ${validated.transactions.length} transactions and ${validated.investments.length} investments.`,
      });
    } catch {
      setDataMessage({
        ok: false,
        msg: 'Could not read that file. Make sure it is valid JSON.',
      });
    }
  };

  const categoriesForSelectedType = data.categories.filter((c) => c.type === catType);

  return (
    <div className="space-y-6">
      {/* Preferences */}
      <InteractiveCard accent="emerald" tilt={false} className="p-5">
        <h2 className="text-base font-semibold text-slate-900">Preferences</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Customize your appearance, currency, weekly calculation boundary, and budget warning threshold.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="block text-sm font-medium text-slate-700">Appearance</p>
            <div className="theme-toggle mt-1" role="group" aria-label="Color theme">
              <button
                type="button"
                aria-pressed={theme === 'light'}
                className={theme === 'light' ? 'active' : ''}
                onClick={() => setTheme('light')}
              >
                <Sun aria-hidden="true" />
                Light
              </button>
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                className={theme === 'dark' ? 'active' : ''}
                onClick={() => setTheme('dark')}
              >
                <Moon aria-hidden="true" />
                Dark
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="pref-currency" className="block text-sm font-medium text-slate-700">
              Display Currency
            </label>
            <select
              id="pref-currency"
              value={data.settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-week" className="block text-sm font-medium text-slate-700">
              Week Starts On
            </label>
            <select
              id="pref-week"
              value={data.settings.weekStartsOn}
              onChange={(e) =>
                updateSettings({ weekStartsOn: e.target.value as 'monday' | 'sunday' })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              <option value="monday">Monday</option>
              <option value="sunday">Sunday</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-threshold" className="block text-sm font-medium text-slate-700">
              Budget Warning At
            </label>
            <select
              id="pref-threshold"
              value={data.budgets.warningThresholdPercent}
              onChange={(e) =>
                updateBudgets({ warningThresholdPercent: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              <option value={70}>70% of limit</option>
              <option value={75}>75% of limit</option>
              <option value={80}>80% of limit (Recommended)</option>
              <option value={90}>90% of limit</option>
            </select>
          </div>
        </div>
      </InteractiveCard>

      {/* Custom Categories */}
      <InteractiveCard accent="sky" tilt={false} className="p-5">
        <h2 className="text-base font-semibold text-slate-900">Categories</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Default categories are built in. Add or remove your own custom categories below.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(['expense', 'income', 'transfer', 'investment'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setCatType(t);
                setCatStatus(null);
              }}
              className={`btn-magnetic rounded-xl px-3 py-1.5 text-xs font-medium capitalize ${
                catType === t
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            placeholder={`Add custom ${catType} category...`}
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="min-w-[200px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="btn-magnetic inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add category
          </button>
        </form>

        {catStatus && (
          <p className={`mt-2 text-xs ${catStatus.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
            {catStatus.msg}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {categoriesForSelectedType.map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              {c.name}
              {!c.isDefault && (
                <button
                  type="button"
                  onClick={() => deleteCategory(c.id)}
                  className="rounded-full p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                  aria-label={`Remove ${c.name}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      </InteractiveCard>

      {/* Export, Backup & Restore */}
      <InteractiveCard accent="violet" tilt={false} className="p-5">
        <h2 className="text-base font-semibold text-slate-900">Data Export, Backup &amp; Restore</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Your data stays in your browser&apos;s local storage. Export spreadsheets or create full
          JSON backups anytime.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="btn-magnetic flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            className="btn-magnetic flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-2xs hover:border-sky-300 hover:bg-sky-50/40"
          >
            <FileJson className="h-4 w-4 text-sky-600" />
            Backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-magnetic flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-2xs hover:border-violet-300 hover:bg-violet-50/40"
          >
            <Upload className="h-4 w-4 text-violet-600" />
            Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>

        {dataMessage && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              dataMessage.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {dataMessage.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{dataMessage.msg}</span>
          </div>
        )}
      </InteractiveCard>

      {/* Sample Data & Reset */}
      <InteractiveCard accent="amber" tilt={false} className="p-5">
        <h2 className="text-base font-semibold text-slate-900">Sample Data &amp; Reset</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Try SpendTrack with realistic Indian Rupee sample transactions or clear everything to
          start fresh.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              loadSampleData();
              setDataMessage({ ok: true, msg: 'Sample data loaded.' });
            }}
            className="btn-magnetic inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            Load sample data
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="btn-magnetic inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            Clear all data
          </button>
        </div>
      </InteractiveCard>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all SpendTrack data?"
        description="This will remove all transactions, investments, budgets, and custom categories stored in this browser. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, clear everything"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllData();
          setConfirmClearOpen(false);
          setDataMessage({ ok: true, msg: 'All data cleared.' });
        }}
      />
    </div>
  );
};
