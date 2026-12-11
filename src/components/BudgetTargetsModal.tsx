import { useState } from 'react';
import { Modal, Field, Notice, Badge } from './ui';
import type { Account, Transaction } from '../types';
import { monthLabel, toBase, formatMoney, monthKey } from '../utils';

interface Props {
  accounts: Account[];
  transactions: Transaction[];
  settings: any;
  onClose: () => void;
  onUpsert: (category: string, month: string, amount: number, currency: string) => Promise<void>;
  targets: any[];
}

export function BudgetTargetsModal({ transactions, settings, onClose, onUpsert, targets }: Props) {
  const [category, setCategory] = useState('');
  const [month, setMonth] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(settings?.baseCurrency || 'USD');
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');


  const cats = Array.from(new Set(transactions.map(t => t.category))).sort();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !month || !amount) { setError('Fill all fields.'); return; }
    try {
      await onUpsert(category, month, parseFloat(amount), currency);
      setStatus(`Target set for ${category} — ${monthLabel(month)}.`);
      setAmount('');
    } catch {
      setError('Failed to save target.');
    }
  };

  return (
    <Modal title="Monthly Budget Targets" onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Close</button></>}>
      <form onSubmit={submit}>
        <div className="form-row">
          <Field label="Category">
            <select className="select" value={category} onChange={e => setCategory(e.target.value)} required>
              <option value="">Select category</option>
              {cats.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Month">
            <input className="input" type="month" value={month} onChange={e => setMonth(e.target.value)} required />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Target amount">
            <input className="input" type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} required />
          </Field>
          <Field label="Currency">
            <select className="select" value={currency} onChange={e => setCurrency(e.target.value)}>
              {settings?.currencyRates ? Object.keys(settings.currencyRates).map(c => <option key={c} value={c}>{c}</option>) : []}
            </select>
          </Field>
        </div>
        <button className="btn btn-primary" type="submit">Save target</button>
      </form>
      {targets.length > 0 && (
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px', color: '#1f2d2a' }}>Current targets</h3>
          <table className="data-table" style={{ fontSize: 13 }}>
            <thead><tr><th>Category</th><th>Month</th><th>Target</th><th>Spent</th><th>Status</th></tr></thead>
            <tbody>
              {targets.map(t => {
                const spent = transactions
                  .filter(tx => tx.category === t.category && tx.type === 'expense' && monthKey(tx.date) === t.month)
                  .reduce((s, tx) => s + toBase(tx.amount, tx.currency, t.currency, settings?.currencyRates || {}), 0);
                const pct = t.amount > 0 ? Math.min(100, (spent / t.amount) * 100) : 0;
                const statusText = spent >= t.amount ? 'Over budget' : pct >= 80 ? 'Near limit' : 'On track';
                return (
                  <tr key={t.id}>
                    <td>{t.category}</td>
                    <td>{monthLabel(t.month)}</td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(t.amount, t.currency)}</td>
                    <td style={{ fontWeight: 600, color: spent >= t.amount ? '#c94a4a' : '#2a7a5b' }}>{formatMoney(spent, t.currency)}</td>
                    <td><Badge variant={spent >= t.amount ? 'red' : pct >= 80 ? 'amber' : 'green'}>{statusText}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {error && <Notice type="error">{error}</Notice>}
      {status && <Notice type="success">{status}</Notice>}
    </Modal>
  );
}

