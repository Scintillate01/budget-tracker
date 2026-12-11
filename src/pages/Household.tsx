import { useState, useMemo } from 'react';
import { useStore } from '../store';
import { formatMoney, toBase } from '../utils';
import { Empty } from '../components/ui';
import { AddMemberModal } from '../components/AddMemberModal';

export function HouseholdPage() {
  const { members, settings, addMember, deleteMember, transactions } = useStore();
  const [addOpen, setAddOpen] = useState(false);
  const base = settings?.baseCurrency || 'USD';
  const rates = settings?.currencyRates || {};
  const tb = (n: number, c: string) => toBase(n, c, base, rates);

  if (settings?.mode !== 'household') {
    return (
      <div className="page-header">
        <div>
          <h1 className="page-title">Household</h1>
          <p className="page-sub">Switch to Household mode in Settings to share budgets with others on this device.</p>
        </div>
      </div>
    );
  }

  const memberSpending = useMemo(() => {
    return members.map(m => {
      const spent = transactions
        .filter(t => t.memberId === m.id && t.type === 'expense')
        .reduce((s, t) => s + tb(t.amount, t.currency), 0);
      const earned = transactions
        .filter(t => t.memberId === m.id && t.type === 'income')
        .reduce((s, t) => s + tb(t.amount, t.currency), 0);
      return { ...m, spent, earned };
    });
  }, [members, transactions, base, rates]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Household members</h1>
          <p className="page-sub">Shared transactions and debts are visible to everyone on this device.</p>
        </div>
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setAddOpen(true)}>Add member</button>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Members</h2></div>
        <div className="card-pad">
          {members.length === 0 ? (
            <Empty title="No members" body="Add household members to track who spent what." action={<button className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>Add member</button>} />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
              {memberSpending.map(m => (
                <div key={m.id} className="card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, color: '#1f2d2a' }}>{m.name}</div>
                    <span className={`badge ${m.role === 'owner' ? 'badge-green' : m.role === 'member' ? 'badge-blue' : 'badge-gray'}`}>{m.role}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#6b7285', marginBottom: 10 }}>
                    <div>Spent: {formatMoney(m.spent, base)}</div>
                    <div>Earned: {formatMoney(m.earned, base)}</div>
                    <div style={{ marginTop: 4, fontWeight: 600, color: m.spent > m.earned ? '#c94a4a' : '#2a7a5b' }}>Net: {formatMoney(m.earned - m.spent, base)}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>

                    <button className="btn-ghost btn-sm" style={{ color: '#c94a4a' }} onClick={() => { if (confirm('Remove this member?')) deleteMember(m.id); }}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {addOpen && <AddMemberModal onClose={() => setAddOpen(false)} onSave={async (name, role, color) => {
        await addMember({ name, role: role as any, color });
        setAddOpen(false);
      }} />}
    </div>
  );
}