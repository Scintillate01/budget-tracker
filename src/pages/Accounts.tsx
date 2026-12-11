import { useState } from 'react';
import { useStore } from '../store';
import type { Account } from '../types';
import { accountBalance, formatMoney, debtTypeLabel } from '../utils';
import { Empty } from '../components/ui';
import { AccountModal } from '../components/AccountModal';

export function AccountsPage() {
  const { accounts, transactions, addAccount, updateAccount, deleteAccount } = useStore();
  const baseCurrency = useStore.getState().settings?.baseCurrency || 'USD';
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [kind, setKind] = useState<'budget' | 'debt'>('budget');

  const budget = accounts.filter(a => a.kind === 'budget' && !a.isArchived);
  const debts = accounts.filter(a => a.kind === 'debt' && !a.isArchived);

  const onSave = async (data: any) => {
    if (editing) await updateAccount(editing.id, data);
    else await addAccount(data);
    setOpen(false); setEditing(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Accounts</h1>
          <p className="page-sub">Manage your budget accounts and debts in one place.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => { setKind('budget'); setEditing(null); setOpen(true); }}>+ Budget account</button>
          <button className="btn btn-primary" onClick={() => { setKind('debt'); setEditing(null); setOpen(true); }}>+ Debt account</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><h2 className="card-title">Budget accounts</h2><span className="badge badge-gray">{budget.length}</span></div>
        {budget.length === 0 ? (
          <Empty title="No budget accounts yet" body="Add a checking, savings, or cash account to start tracking balances." action={<button className="btn btn-primary btn-sm" onClick={() => { setKind('budget'); setOpen(true); }}>Add account</button>} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Currency</th><th>Opening</th><th>Current balance</th><th></th></tr></thead>
              <tbody>
                {budget.map(a => {
                  const bal = accountBalance(a, transactions);
                  return (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 600, color: '#1f2d2a' }}>{a.name}</td>
                      <td>{a.currency}</td>
                      <td>{formatMoney(a.openingBalance, a.currency)}</td>
                      <td style={{ fontWeight: 600, color: bal >= 0 ? '#2a7a5b' : '#c94a4a' }}>{formatMoney(bal, a.currency)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-ghost" onClick={() => { setEditing(a); setKind('budget'); setOpen(true); }}>Edit</button>
                        <button className="btn-ghost" style={{ color: '#c94a4a' }} onClick={() => { if (confirm('Delete this account and its transactions?')) deleteAccount(a.id); }}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Debt accounts</h2><span className="badge badge-gray">{debts.length}</span></div>
        {debts.length === 0 ? (
          <Empty title="No debts tracked" body="Add credit cards, loans, or mortgages to plan your payoff." action={<button className="btn btn-primary btn-sm" onClick={() => { setKind('debt'); setOpen(true); }}>Add debt</button>} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Type</th><th>Balance</th><th>APR</th><th>Min / Extra</th><th></th></tr></thead>
              <tbody>
                {debts.map(a => {
                  const bal = accountBalance(a, transactions);
                  const owed = Math.abs(bal);
                  return (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 600, color: '#1f2d2a' }}>{a.name}</td>
                      <td><span className="badge badge-amber">{debtTypeLabel(a.debtType)}</span></td>
                      <td style={{ fontWeight: 600, color: '#c94a4a' }}>{formatMoney(owed, a.currency)}</td>
                      <td>{(a.apr || 0).toFixed(2)}%</td>
                      <td>{formatMoney(a.minPayment || 0, a.currency)} / {formatMoney(a.extraPayment || 0, a.currency)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-ghost" onClick={() => { setEditing(a); setKind('debt'); setOpen(true); }}>Edit</button>
                        <button className="btn-ghost" style={{ color: '#c94a4a' }} onClick={() => { if (confirm('Delete this debt and its transactions?')) deleteAccount(a.id); }}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && <AccountModal kind={kind} initial={editing} baseCurrency={baseCurrency} onClose={() => { setOpen(false); setEditing(null); }} onSave={onSave} />}
    </div>
  );
}