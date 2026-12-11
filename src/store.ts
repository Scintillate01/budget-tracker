import { create } from 'zustand';
import { db } from './db';
import type { Account, BudgetTarget, Member, Settings, Transaction } from './types';
import { uid } from './utils';

interface Store {
  loaded: boolean;
  settings: Settings | null;
  accounts: Account[];
  transactions: Transaction[];
  members: Member[];
  budgetTargets: BudgetTarget[];
  load: () => Promise<void>;
  saveSettings: (patch: Partial<Settings>) => Promise<void>;
  completeOnboarding: (settings: Omit<Settings, 'id'>) => Promise<void>;

  addAccount: (a: Omit<Account, 'id' | 'createdAt' | 'isArchived'>) => Promise<void>;
  updateAccount: (id: string, patch: Partial<Account>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;

  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;
  updateTransaction: (id: string, patch: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  addMember: (m: Omit<Member, 'id'>) => Promise<void>;
  updateMember: (id: string, patch: Partial<Member>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;

  upsertBudgetTarget: (category: string, month: string, amount: number, currency: string) => Promise<void>;

  importTransactions: (rows: Omit<Transaction, 'id' | 'createdAt'>[]) => Promise<{ added: number }>;
  restoreAll: (data: { accounts: Account[]; transactions: Transaction[]; members: Member[]; settings: Settings; budgetTargets: BudgetTarget[] }) => Promise<void>;
}

const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  baseCurrency: 'USD',
  mode: 'solo',
  currencyRates: { USD: 1 },
  onboardingComplete: false,
};

export const useStore = create<Store>((set, get) => ({
  loaded: false,
  settings: null,
  accounts: [],
  transactions: [],
  members: [],
  budgetTargets: [],

  load: async () => {
    const [settings, accounts, transactions, members, budgetTargets] = await Promise.all([
      db.settings.get('settings'),
      db.accounts.toArray(),
      db.transactions.orderBy('date').reverse().toArray(),
      db.members.toArray(),
      db.budgetTargets.toArray(),
    ]);
    set({
      loaded: true,
      settings: settings || DEFAULT_SETTINGS,
      accounts: accounts.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      transactions,
      members,
      budgetTargets,
    });
  },

  saveSettings: async (patch) => {
    const current = get().settings || DEFAULT_SETTINGS;
    const next = { ...current, ...patch, id: 'settings' } as Settings;
    await db.settings.put(next);
    set({ settings: next });
  },

  completeOnboarding: async (s) => {
    const next: Settings = { ...s, id: 'settings', onboardingComplete: true };
    await db.settings.put(next);
    set({ settings: next });
  },

  addAccount: async (a) => {
    const account: Account = { ...a, id: uid(), createdAt: new Date().toISOString(), isArchived: false };
    await db.accounts.add(account);
    set({ accounts: [...get().accounts, account] });
  },
  updateAccount: async (id, patch) => {
    await db.accounts.update(id, patch);
    set({ accounts: get().accounts.map(a => a.id === id ? { ...a, ...patch } : a) });
  },
  deleteAccount: async (id) => {
    await db.accounts.delete(id);
    // also remove transactions tied to it
    const txs = get().transactions.filter(t => t.accountId === id || t.toAccountId === id);
    await Promise.all(txs.map(t => db.transactions.delete(t.id)));
    set({
      accounts: get().accounts.filter(a => a.id !== id),
      transactions: get().transactions.filter(t => t.accountId !== id && t.toAccountId !== id),
    });
  },

  addTransaction: async (t) => {
    const tx: Transaction = { ...t, id: uid(), createdAt: new Date().toISOString() };
    await db.transactions.add(tx);
    set({ transactions: [tx, ...get().transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)) });
  },
  updateTransaction: async (id, patch) => {
    await db.transactions.update(id, patch);
    set({ transactions: get().transactions.map(t => t.id === id ? { ...t, ...patch } : t).sort((a, b) => b.date.localeCompare(a.date)) });
  },
  deleteTransaction: async (id) => {
    await db.transactions.delete(id);
    set({ transactions: get().transactions.filter(t => t.id !== id) });
  },

  addMember: async (m) => {
    const member: Member = { ...m, id: uid() };
    await db.members.add(member);
    set({ members: [...get().members, member] });
  },
  updateMember: async (id, patch) => {
    await db.members.update(id, patch);
    set({ members: get().members.map(m => m.id === id ? { ...m, ...patch } : m) });
  },
  deleteMember: async (id) => {
    await db.members.delete(id);
    set({ members: get().members.filter(m => m.id !== id) });
  },

  upsertBudgetTarget: async (category, month, amount, currency) => {
    const existing = get().budgetTargets.find(b => b.category === category && b.month === month);
    if (existing) {
      await db.budgetTargets.update(existing.id, { amount, currency });
      set({ budgetTargets: get().budgetTargets.map(b => b.id === existing.id ? { ...b, amount, currency } : b) });
    } else {
      const bt: BudgetTarget = { id: uid(), category, month, amount, currency };
      await db.budgetTargets.add(bt);
      set({ budgetTargets: [...get().budgetTargets, bt] });
    }
  },

  importTransactions: async (rows) => {
    const txs: Transaction[] = rows.map(r => ({ ...r, id: uid(), createdAt: new Date().toISOString() }));
    await db.transactions.bulkAdd(txs);
    set({ transactions: [...txs, ...get().transactions].sort((a, b) => b.date.localeCompare(a.date)) });
    return { added: txs.length };
  },

  restoreAll: async (data) => {
    await Promise.all([db.accounts.clear(), db.transactions.clear(), db.members.clear(), db.settings.clear(), db.budgetTargets.clear()]);
    await Promise.all([
      db.accounts.bulkAdd(data.accounts || []),
      db.transactions.bulkAdd(data.transactions || []),
      db.members.bulkAdd(data.members || []),
      db.budgetTargets.bulkAdd(data.budgetTargets || []),
      db.settings.put({ ...data.settings, id: 'settings' }),
    ]);
    await get().load();
  },
}));
