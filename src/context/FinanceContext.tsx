import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createEmptyData } from '../constants/defaults';
import type {
  AppSettings,
  BudgetConfig,
  Investment,
  InvestmentType,
  SpendTrackData,
  Transaction,
  TransactionType,
} from '../types/finance';
import { loadUserSpendTrackData, saveUserSpendTrackData } from '../utils/authStorage';
import { loadBackendFinanceData, saveBackendFinanceData } from '../utils/backend';
import { generateSampleData } from '../utils/sampleData';

interface AddInvestmentInput {
  name: string;
  type: InvestmentType;
  amountInvested: number;
  dateInvested: string;
  currentValue: number | null;
  note: string;
}

interface FinanceContextValue {
  data: SpendTrackData;
  isLoading: boolean;
  loadError: string | null;
  syncError: string | null;
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => void;
  deleteTransaction: (id: string) => void;
  addCategory: (name: string, type: TransactionType) => { ok: boolean; error?: string };
  deleteCategory: (id: string) => void;
  addInvestment: (input: AddInvestmentInput, alsoLogContribution?: boolean) => void;
  updateInvestment: (id: string, updates: Partial<Omit<Investment, 'id'>>) => void;
  deleteInvestment: (id: string) => void;
  updateBudgets: (updates: Partial<BudgetConfig>) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  loadSampleData: () => void;
  clearAllData: () => void;
  restoreFromBackup: (newData: SpendTrackData) => void;
  txModalOpen: boolean;
  txModalInitialType: TransactionType;
  editingTransaction: Transaction | null;
  openAddTransaction: (initialType?: TransactionType) => void;
  openEditTransaction: (tx: Transaction) => void;
  closeTransactionModal: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const INV_TYPE_TO_CATEGORY: Record<InvestmentType, string> = {
  stocks: 'Stocks',
  mutual_funds: 'Mutual Funds',
  fixed_deposit: 'Fixed Deposit',
  gold: 'Gold',
  crypto: 'Crypto',
  other: 'Other Investment',
};

export const FinanceProvider: React.FC<{ userId: string; children: React.ReactNode }> = ({
  userId,
  children,
}) => {
  const [data, setData] = useState<SpendTrackData>(createEmptyData);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalInitialType, setTxModalInitialType] = useState<TransactionType>('expense');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    setSyncError(null);
    setIsReady(false);

    const initialize = async () => {
      try {
        const remoteData = await loadBackendFinanceData();
        const initialData = remoteData ?? loadUserSpendTrackData(userId);
        if (remoteData === null) {
          await saveBackendFinanceData(initialData);
        }
        if (cancelled) return;
        setData(initialData);
        setIsReady(true);
        setIsLoading(false);
      } catch (error) {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : 'Could not load your finance data.');
        setIsLoading(false);
      }
    };

    void initialize();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!isReady) return;
    saveUserSpendTrackData(userId, data);
    saveQueue.current = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        await saveBackendFinanceData(data);
        setSyncError(null);
      })
      .catch((error: unknown) => {
        setSyncError(error instanceof Error ? error.message : 'Could not save your data to the server.');
      });
  }, [data, isReady, userId]);

  const addTransaction = (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...tx,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
  };

  const updateTransaction = (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === id ? { ...updates, id: t.id, createdAt: t.createdAt } : t
      ),
    }));
  };

  const deleteTransaction = (id: string) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  };

  const addCategory = (name: string, type: TransactionType) => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, error: 'Category name is required.' };
    const exists = data.categories.some(
      (c) => c.type === type && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) return { ok: false, error: 'This category already exists.' };

    setData((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { id: crypto.randomUUID(), name: trimmed, type, isDefault: false },
      ],
    }));
    return { ok: true };
  };

  const deleteCategory = (id: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id || c.isDefault),
    }));
  };

  const addInvestment = (input: AddInvestmentInput, alsoLogContribution = true) => {
    const invId = crypto.randomUUID();
    const newInv: Investment = {
      ...input,
      id: invId,
      updatedAt: new Date().toISOString(),
    };

    setData((prev) => {
      const nextTransactions = alsoLogContribution
        ? [
            {
              id: crypto.randomUUID(),
              amount: input.amountInvested,
              date: input.dateInvested,
              type: 'investment' as const,
              category: INV_TYPE_TO_CATEGORY[input.type],
              note: input.note || `Contribution to ${input.name}`,
              investmentName: input.name,
              linkedInvestmentId: invId,
              createdAt: new Date().toISOString(),
            },
            ...prev.transactions,
          ]
        : prev.transactions;

      return {
        ...prev,
        investments: [newInv, ...prev.investments],
        transactions: nextTransactions,
      };
    });
  };

  const updateInvestment = (id: string, updates: Partial<Omit<Investment, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      investments: prev.investments.map((inv) =>
        inv.id === id ? { ...inv, ...updates, updatedAt: new Date().toISOString() } : inv
      ),
    }));
  };

  const deleteInvestment = (id: string) => {
    setData((prev) => ({
      ...prev,
      investments: prev.investments.filter((inv) => inv.id !== id),
    }));
  };

  const updateBudgets = (updates: Partial<BudgetConfig>) => {
    setData((prev) => ({
      ...prev,
      budgets: {
        ...prev.budgets,
        ...updates,
      },
    }));
  };

  const updateSettings = (updates: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...updates,
      },
    }));
  };

  const loadSampleData = () => {
    setData(generateSampleData());
  };

  const clearAllData = () => {
    setData((prev) => ({
      ...createEmptyData(),
      settings: {
        ...createEmptyData().settings,
        currency: prev.settings.currency,
        weekStartsOn: prev.settings.weekStartsOn,
        isSampleDataActive: false,
      },
    }));
  };

  const restoreFromBackup = (newData: SpendTrackData) => {
    setData(newData);
  };

  const openAddTransaction = (initialType: TransactionType = 'expense') => {
    setEditingTransaction(null);
    setTxModalInitialType(initialType);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setTxModalInitialType(tx.type);
    setTxModalOpen(true);
  };

  const closeTransactionModal = () => {
    setTxModalOpen(false);
    setEditingTransaction(null);
  };

  return (
    <FinanceContext.Provider
      value={{
        data,
        isLoading,
        loadError,
        syncError,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addCategory,
        deleteCategory,
        addInvestment,
        updateInvestment,
        deleteInvestment,
        updateBudgets,
        updateSettings,
        loadSampleData,
        clearAllData,
        restoreFromBackup,
        txModalOpen,
        txModalInitialType,
        editingTransaction,
        openAddTransaction,
        openEditTransaction,
        closeTransactionModal,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
