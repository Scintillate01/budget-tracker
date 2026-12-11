import Dexie, { type Table } from 'dexie';
import type { Account, BudgetTarget, Member, Settings, Transaction } from './types';

export class BudgetDB extends Dexie {
  accounts!: Table<Account, string>;
  transactions!: Table<Transaction, string>;
  members!: Table<Member, string>;
  settings!: Table<Settings, string>;
  budgetTargets!: Table<BudgetTarget, string>;

  constructor() {
    super('budget-tracker-db');
    this.version(1).stores({
      accounts: 'id, kind, currency, isArchived, createdAt',
      transactions: 'id, date, accountId, category, type, memberId, createdAt',
      members: 'id, name',
      settings: 'id',
      budgetTargets: 'id, category, month',
    });
  }
}

export const db = new BudgetDB();
