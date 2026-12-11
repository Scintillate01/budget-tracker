export type CurrencyCode = string;
export type AppMode = 'solo' | 'household';
export type Role = 'owner' | 'member' | 'viewer';
export type AccountKind = 'budget' | 'debt';
export type DebtType = 'credit_card' | 'personal_loan' | 'auto_loan' | 'mortgage' | 'student_loan' | 'other';
export type TxType = 'income' | 'expense' | 'transfer';
export type DebtPaymentType = 'minimum' | 'extra';

export interface Member {
  id: string;
  name: string;
  role: Role;
  color: string;
}

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  currency: CurrencyCode;
  openingBalance: number;
  // debt fields
  debtType?: DebtType;
  apr?: number; // annual percentage rate, e.g. 19.99
  minPayment?: number;
  extraPayment?: number;
  dueDay?: number; // 1-31
  isArchived: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // positive number
  currency: CurrencyCode;
  accountId: string;
  toAccountId?: string; // for transfers
  category: string;
  type: TxType;
  debtPaymentType?: DebtPaymentType;
  memberId?: string;
  note?: string;
  createdAt: string;
}

export interface Settings {
  id: string; // singleton 'settings'
  baseCurrency: CurrencyCode;
  mode: AppMode;
  currencyRates: Record<string, number>; // rate to convert 1 unit of currency -> base
  onboardingComplete: boolean;
}

export interface BudgetTarget {
  id: string;
  category: string;
  month: string; // YYYY-MM
  amount: number;
  currency: CurrencyCode;
}

export const DEFAULT_CATEGORIES = [
  'Housing', 'Food & Groceries', 'Transport', 'Utilities', 'Insurance',
  'Healthcare', 'Debt Payment', 'Savings', 'Entertainment', 'Shopping',
  'Personal Care', 'Education', 'Travel', 'Gifts', 'Income', 'Other'
];

export const CURRENCIES: { code: string; name: string; symbol: string }[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵' },
];
