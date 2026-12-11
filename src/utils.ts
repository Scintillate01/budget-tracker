import type { Account, CurrencyCode, DebtType, Transaction } from './types';
import { CURRENCIES } from './types';

export function uid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function currencySymbol(code: CurrencyCode): string {
  return CURRENCIES.find(c => c.code === code)?.symbol || code;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const sym = currencySymbol(currency);
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sign = amount < 0 ? '-' : '';
  // For symbols like KSh/GH₵/CHF prefix with space
  if (sym.length > 2) return `${sign}${sym} ${formatted}`;
  return `${sign}${sym}${formatted}`;
}

export function toBase(amount: number, currency: CurrencyCode, base: CurrencyCode, rates: Record<string, number>): number {
  if (currency === base) return amount;
  const rate = rates[currency];
  if (!rate || rate === 0) return amount; // fallback: treat as 1:1 if missing
  // rate means 1 unit of currency = rate units of base
  return amount * rate;
}

export function fromBase(amount: number, currency: CurrencyCode, base: CurrencyCode, rates: Record<string, number>): number {
  if (currency === base) return amount;
  const rate = rates[currency];
  if (!rate || rate === 0) return amount;
  return amount / rate;
}

export function debtTypeLabel(t?: DebtType): string {
  const map: Record<string, string> = {
    credit_card: 'Credit Card',
    personal_loan: 'Personal Loan',
    auto_loan: 'Auto Loan',
    mortgage: 'Mortgage',
    student_loan: 'Student Loan',
    other: 'Other',
  };
  return t ? map[t] || t : 'Debt';
}

export function accountBalance(account: Account, transactions: Transaction[]): number {
  const relevant = transactions.filter(tx => tx.accountId === account.id || tx.toAccountId === account.id);
  let bal = account.openingBalance;
  for (const tx of relevant) {
    if (tx.type === 'transfer') {
      if (tx.accountId === account.id) bal -= tx.amount; // sent out
      if (tx.toAccountId === account.id) bal += tx.amount; // received
    } else if (tx.accountId === account.id) {
      if (tx.type === 'income') bal += tx.amount;
      else bal -= tx.amount; // expense
    }
  }
  return bal;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleString(undefined, { month: 'long', year: 'numeric' });
}

export function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}
