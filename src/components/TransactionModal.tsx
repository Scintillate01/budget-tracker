import { useState } from 'react';
import { Modal, Field, Notice } from './ui';
import { CURRENCIES } from '../types';
import type { Member, Transaction, TxType, DebtPaymentType, Account } from '../types';
import { today } from '../utils';

interface Props {
  initial: Transaction | null;
  accounts: Account[];
  members: Member[];
  categories: string[];
  baseCurrency: string;
  onClose: () => void;
  onSave: (d: any) => Promise<void>;
}

export function TransactionModal({ initial, accounts, members, categories, baseCurrency, onClose, onSave }: Props) {
  const [date, setDate] = useState(initial?.date || today());
  const [description, setDescription] = useState(initial?.description || '');
  const [amount, setAmount] = useState(String(initial?.amount ?? ''));
  const [currency, setCurrency] = useState(initial?.currency || baseCurrency);
  const [accountId, setAccountId] = useState(initial?.accountId || accounts[0]?.id || '');
  const [toAccountId, setToAccountId] = useState(initial?.toAccountId || '');
  const [category, setCategory] = useState(initial?.category || 'Other');
  const [type, setType] = useState<TxType>(initial?.type || 'expense');
  const [debtPaymentType, setDebtPaymentType] = useState<DebtPaymentType | ''>(initial?.debtPaymentType || '');
  const [memberId, setMemberId] = useState(initial?.memberId || '');
  const [note, setNote] = useState(initial?.note || '');

  const selectedAccount = accounts.find(a => a.id === accountId);
  const isDebt = selectedAccount?.kind === 'debt';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) { alert('Please create an account first.'); return; }
    await onSave({
      date, description: description.trim(), amount: Math.abs(parseFloat(amount || '0') || 0),
      currency, accountId, toAccountId: type === 'transfer' ? toAccountId : undefined,
      category: category.trim() || 'Other', type,
      debtPaymentType: isDebt && type === 'expense' && debtPaymentType ? debtPaymentType : undefined,
      memberId: memberId || undefined, note: note.trim() || undefined,
    });
  };

  return (
    <Modal title={initial ? 'Edit transaction' : 'Add transaction'} onClose={onClose}
      footer={<><button className="btn btn-secondary" type="button" onClick={onClose}>Cancel</button><button className="btn btn-primary" type="submit" form="tx-form">Save transaction</button></>}>
      <form id="tx-form" onSubmit={submit}>
        <div className="form-row">
          <Field label="Type">
            <select className="select" value={type} onChange={e => setType(e.target.value as TxType)}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="transfer">Transfer</option>
            </select>
          </Field>
          <Field label="Date">
            <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} required />
          </Field>
        </div>
        <Field label="Description">
          <input className="input" value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Groceries, Salary, Loan payment" />
        </Field>
        <div className="form-row">
          <Field label="Amount">
            <input className="input" type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} required />
          </Field>
          <Field label="Currency">
            <select className="select" value={currency} onChange={e => setCurrency(e.target.value)}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </Field>
        </div>
        <div className="form-row">
          <Field label={type === 'transfer' ? 'From account' : 'Account'}>
            <select className="select" value={accountId} onChange={e => setAccountId(e.target.value)} required>
              <option value="">Select account</option>
              {accounts.filter(a => !a.isArchived).map(a => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
            </select>
          </Field>
          {type === 'transfer' ? (
            <Field label="To account">
              <select className="select" value={toAccountId} onChange={e => setToAccountId(e.target.value)} required>
                <option value="">Select account</option>
                {accounts.filter(a => !a.isArchived && a.id !== accountId).map(a => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
              </select>
            </Field>
          ) : (
            <Field label="Category">
              <input className="input" list="cat-list" value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Food & Groceries" />
              <datalist id="cat-list">{categories.map(c => <option key={c} value={c} />)}</datalist>
            </Field>
          )}
        </div>
        {type !== 'transfer' && (
          <div className="form-row">
            <Field label="Household member (optional)">
              <select className="select" value={memberId} onChange={e => setMemberId(e.target.value)}>
                <option value="">None</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
            {isDebt && type === 'expense' && (
              <Field label="Debt payment type">
                <select className="select" value={debtPaymentType} onChange={e => setDebtPaymentType(e.target.value as DebtPaymentType | '')}>
                  <option value="">Not specified</option>
                  <option value="minimum">Minimum payment</option>
                  <option value="extra">Extra payment</option>
                </select>
              </Field>
            )}
          </div>
        )}
        <Field label="Note (optional)">
          <textarea className="input" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Any extra detail..." />
        </Field>
        {accounts.length === 0 && <Notice type="error">You need to create an account first. Go to Accounts to add one.</Notice>}
      </form>
    </Modal>
  );
}
