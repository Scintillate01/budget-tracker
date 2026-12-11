import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { Transaction } from '../types';
import { DEFAULT_CATEGORIES } from '../types';
import { formatMoney } from '../utils';
import { Empty, Field } from '../components/ui';
import { ImportModal } from '../components/ImportModal';
import { TransactionModal } from '../components/TransactionModal';

export function TransactionsPage() {
  const { transactions, accounts, members, settings, addTransaction, updateTransaction, deleteTransaction, importTransactions, addAccount } = useStore();
  const baseCurrency = settings?.baseCurrency || 'USD';
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [q, setQ] = useState('');
  const [filterAccount, setFilterAccount] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [importOpen, setImportOpen] = useState(false);

  const filtered = useMemo(() => {
    return transactions.filter(t => {
      if (filterAccount !== 'all' && t.accountId !== filterAccount && t.toAccountId !== filterAccount) return false;
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (from && t.date < from) return false;
      if (to && t.date > to) return false;
      if (q) {
        const hay = `${t.description} ${t.category} ${t.note || ''}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [transactions, filterAccount, filterType, from, to, q]);

  const onSave = async (data: any) => {
    if (editing) await updateTransaction(editing.id, data);
    else await addTransaction(data);
    setOpen(false); setEditing(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-sub">Track income, expenses, and transfers. Free-form, no rules enforced.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => setImportOpen(true)}>Import CSV</button>
          <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>+ Add transaction</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 12 }}>
          <div style={{ gridColumn: 'span 2' }}>
            <Field label="Search">
              <input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Description, category, note..." />
            </Field>
          </div>
          <Field label="Account">
            <select className="select" value={filterAccount} onChange={e => setFilterAccount(e.target.value)}>
              <option value="all">All accounts</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Type">
            <select className="select" value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="all">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>
          </Field>
          <Field label="From">
            <input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <input className="input" type="date" value={to} onChange={e => setTo(e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All transactions</h2>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>{filtered.length} shown</span>
        </div>
        {filtered.length === 0 ? (
          <Empty title="No transactions found" body="Add a transaction manually or import a CSV file." action={<button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>Add transaction</button>} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Account</th><th>Member</th><th>Type</th><th style={{ textAlign: 'right' }}>Amount</th><th></th></tr></thead>
              <tbody>
                {filtered.map(t => {
                  const acc = accounts.find(a => a.id === t.accountId);
                  const toAcc = accounts.find(a => a.id === t.toAccountId);
                  const member = members.find(m => m.id === t.memberId);
                  return (
                    <tr key={t.id}>
                      <td style={{ whiteSpace: 'nowrap', color: '#5a6472' }}>{t.date}</td>
                      <td style={{ fontWeight: 500, color: '#1f2d2a' }}>
                        {t.description || <span style={{ color: '#9aa3af' }}>No description</span>}
                        {t.debtPaymentType && <span className="badge badge-blue" style={{ marginLeft: 8 }}>{t.debtPaymentType}</span>}
                      </td>
                      <td><span className="badge badge-gray">{t.category || 'Uncategorized'}</span></td>
                      <td style={{ color: '#5a6472' }}>{acc?.name || '—'}{t.type === 'transfer' && toAcc ? ` → ${toAcc.name}` : ''}</td>
                      <td style={{ color: '#5a6472' }}>{member?.name || '—'}</td>
                      <td><span className={`badge ${t.type === 'income' ? 'badge-green' : t.type === 'expense' ? 'badge-red' : 'badge-blue'}`}>{t.type}</span></td>
                      <td style={{ textAlign: 'right', fontWeight: 650, color: t.type === 'income' ? '#2a7a5b' : t.type === 'expense' ? '#c94a4a' : '#3a6ea8', whiteSpace: 'nowrap' }}>
                        {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{formatMoney(t.amount, t.currency)}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button className="btn-ghost" onClick={() => { setEditing(t); setOpen(true); }}>Edit</button>
                        <button className="btn-ghost" style={{ color: '#c94a4a' }} onClick={() => { if (confirm('Delete this transaction?')) deleteTransaction(t.id); }}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && <TransactionModal initial={editing} accounts={accounts} members={members} categories={Array.from(new Set([...DEFAULT_CATEGORIES, ...transactions.map(t => t.category)])).sort()} baseCurrency={baseCurrency} onClose={() => { setOpen(false); setEditing(null); }} onSave={onSave} />}
      {importOpen && <ImportModal accounts={accounts} baseCurrency={baseCurrency} onClose={() => setImportOpen(false)} onImport={importTransactions} onCreateAccount={async (data) => { await addAccount(data); }} />}
    </div>
  );
}