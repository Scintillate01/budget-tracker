import { useNavigate, Link } from 'react-router-dom';
import { useStore } from '../store';
import { accountBalance, formatMoney, monthKey, toBase, debtTypeLabel } from '../utils';
import { StatCard, Empty } from '../components/ui';

export function Dashboard() {
  const { accounts, transactions, settings } = useStore();
  const navigate = useNavigate();
  const base = settings?.baseCurrency || 'USD';
  const rates = settings?.currencyRates || {};
  const tb = (n: number, c: string) => toBase(n, c, base, rates);

  const budgetAccounts = accounts.filter(a => a.kind === 'budget' && !a.isArchived);
  const debtAccounts = accounts.filter(a => a.kind === 'debt' && !a.isArchived);

  const totalCash = budgetAccounts.reduce((sum, a) => sum + tb(accountBalance(a, transactions), a.currency), 0);
  const totalDebt = debtAccounts.reduce((sum, a) => sum + tb(Math.abs(accountBalance(a, transactions)), a.currency), 0);
  const netWorth = totalCash - totalDebt;

  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthTx = transactions.filter(t => monthKey(t.date) === thisMonth);
  const monthIncome = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + tb(t.amount, t.currency), 0);
  const monthExpense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + tb(t.amount, t.currency), 0);

  const recent = transactions.slice(0, 8);

  const catMap = new Map<string, number>();
  for (const t of monthTx.filter(t => t.type === 'expense')) {
    catMap.set(t.category || 'Other', (catMap.get(t.category || 'Other') || 0) + tb(t.amount, t.currency));
  }
  const catData = Array.from(catMap.entries()).map(([name, value]) => ({ name, value: +value.toFixed(2) })).sort((a, b) => b.value - a.value).slice(0, 6);
  const COLORS = ['#2f6f62', '#5aa38f', '#8fb8aa', '#d7a05a', '#c96f5f', '#7a8db3'];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Your financial snapshot. Everything is stored locally on this device.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/transactions')}>+ Add transaction</button>
      </div>

      <div className="grid-stats">
        <StatCard label="Net worth" value={formatMoney(netWorth, base)} meta="Assets minus debts (converted to base)" tone={netWorth >= 0 ? 'positive' : 'negative'} />
        <StatCard label="Cash & savings" value={formatMoney(totalCash, base)} meta={`${budgetAccounts.length} budget account(s)`} tone="positive" />
        <StatCard label="Total debt" value={formatMoney(totalDebt, base)} meta={`${debtAccounts.length} debt account(s)`} tone={totalDebt > 0 ? 'negative' : 'neutral'} />
        <StatCard label="This month cash flow" value={formatMoney(monthIncome - monthExpense, base)} meta={`Income ${formatMoney(monthIncome, base)} · Expenses ${formatMoney(monthExpense, base)}`} tone={monthIncome - monthExpense >= 0 ? 'positive' : 'negative'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent transactions</h2>
            <Link to="/transactions" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          {recent.length === 0 ? (
            <Empty title="No transactions yet" body="Add your first transaction to see activity here." action={<button className="btn btn-primary btn-sm" onClick={() => navigate('/transactions')}>Add transaction</button>} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Date</th><th>Description</th><th>Category</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                <tbody>
                  {recent.map(t => (
                    <tr key={t.id}>
                      <td style={{ color: '#6b7285', whiteSpace: 'nowrap' }}>{t.date}</td>
                      <td style={{ fontWeight: 500, color: '#1f2d2a' }}>{t.description || '—'}</td>
                      <td><span className="badge badge-gray">{t.category || 'Other'}</span></td>
                      <td style={{ textAlign: 'right', fontWeight: 650, color: t.type === 'income' ? '#2a7a5b' : t.type === 'expense' ? '#c94a4a' : '#3a6ea8' }}>
                        {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{formatMoney(t.amount, t.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h2 className="card-title">Spending this month</h2></div>
          <div className="card-pad" style={{ minHeight: 320 }}>
            {catData.length === 0 ? (
              <div className="empty-state" style={{ paddingTop: 60 }}><div className="empty-state-title">No expense data</div><p>Add expenses to see a category breakdown.</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                {(() => {
                  const total = catData.reduce((s, c) => s + c.value, 0) || 1;
                  let offset = 0;
                  return (
                    <svg width="200" height="200" viewBox="0 0 200 200" role="img" aria-label="Spending by category">
                      <circle cx="100" cy="100" r="80" fill="none" stroke="#eef1f4" strokeWidth="28" />
                      {catData.map((cat, i) => {
                        const pct = cat.value / total;
                        const dash = pct * 502.65;
                        const seg = (
                          <circle key={cat.name} cx="100" cy="100" r="80" fill="none"
                            stroke={COLORS[i % COLORS.length]} strokeWidth="28"
                            strokeDasharray={`${dash} ${502.65 - dash}`}
                            strokeDashoffset={-offset}
                            transform="rotate(-90 100 100)" />
                        );
                        offset += dash;
                        return seg;
                      })}
                      <text x="100" y="96" textAnchor="middle" fontSize="10" fill="#7a8596">Total</text>
                      <text x="100" y="114" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1f2d2a">{formatMoney(total, base)}</text>
                    </svg>
                  );
                })()}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                  {catData.map((cat, i) => (
                    <div key={cat.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: COLORS[i % COLORS.length] }} />
                      <span style={{ color: '#3d4654' }}>{cat.name}</span>
                      <span style={{ color: '#6b7285', fontWeight: 600 }}>{formatMoney(cat.value, base)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Debt snapshot</h2>
          <Link to="/debts" className="btn btn-ghost btn-sm">Manage debts</Link>
        </div>
        {debtAccounts.length === 0 ? (
          <Empty title="No debts tracked" body="Add your debts to see payoff projections and strategies." action={<button className="btn btn-primary btn-sm" onClick={() => navigate('/accounts')}>Add a debt</button>} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Debt</th><th>Type</th><th>Balance owed</th><th>APR</th><th>Min payment</th></tr></thead>
              <tbody>
                {debtAccounts.map(a => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600, color: '#1f2d2a' }}>{a.name}</td>
                    <td><span className="badge badge-amber">{a.debtType ? debtTypeLabel(a.debtType) : 'Debt'}</span></td>
                    <td style={{ color: '#c94a4a', fontWeight: 600 }}>{formatMoney(Math.abs(accountBalance(a, transactions)), a.currency)}</td>
                    <td>{(a.apr || 0).toFixed(2)}%</td>
                    <td>{formatMoney(a.minPayment || 0, a.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}