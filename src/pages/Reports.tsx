import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { formatMoney, toBase } from '../utils';

export function ReportsPage() {
  const { accounts, transactions, settings } = useStore();
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '1y' | 'all'>('30d');
  const base = settings?.baseCurrency || 'USD';
  const rates = settings?.currencyRates || {};
  const tb = (n: number, c: string) => toBase(n, c, base, rates);

  const now = new Date();
  const start = range === 'all' ? null : (() => {
    const d = new Date();
    if (range === '7d') d.setDate(d.getDate() - 7);
    if (range === '30d') d.setDate(d.getDate() - 30);
    if (range === '90d') d.setDate(d.getDate() - 90);
    if (range === '1y') d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().slice(0, 10);
  })();

  const filtered = start ? transactions.filter(t => t.date >= start) : transactions;

  // Daily income vs expense in base currency
  const daily = new Map<string, { inc: number; exp: number }>();
  const days: string[] = [];
  const s = start ? new Date(start) : new Date(Math.min(...transactions.map(t => new Date(t.date).getTime()), now.getTime()));
  let cur = new Date(s);
  while (cur <= now) {
    const k = cur.toISOString().slice(0, 10);
    days.push(k);
    daily.set(k, { inc: 0, exp: 0 });
    cur.setDate(cur.getDate() + 1);
  }
  for (const t of filtered) {
    const amt = tb(t.amount, t.currency);
    const curDaily = daily.get(t.date);
    if (curDaily) {
      if (t.type === 'income') curDaily.inc += amt;
      else if (t.type === 'expense') curDaily.exp += amt;
    }
  }

  // Spending by category
  const catMap = new Map<string, number>();
  for (const t of filtered.filter(t => t.type === 'expense')) {
    catMap.set(t.category || 'Other', (catMap.get(t.category || 'Other') || 0) + tb(t.amount, t.currency));
  }
  const catData = Array.from(catMap.entries()).map(([name, value]) => ({ name, value: +value.toFixed(2) })).sort((a, b) => b.value - a.value);
  const COLORS = ['#2f6f62', '#5aa38f', '#8fb8aa', '#d7a05a', '#c96f5f', '#7a8db3', '#c47a1a', '#c94a4a'];

  // Net worth over time
  const worthData = days.map((d) => {
    const upto = transactions.filter(t => t.date <= d);
    let assets = 0;
    for (const t of upto) {
      const amt = tb(t.amount, t.currency);
      if (t.type === 'income') assets += amt;
      else if (t.type === 'expense') assets -= amt;
      else if (t.type === 'transfer') assets -= amt;
    }
    return { date: d, worth: assets };
  });

  // Debt balance reduction over time
  const debtAccounts = accounts.filter(a => a.kind === 'debt' && !a.isArchived);
  const debtOverTime = days.map(d => {
    let totalOwed = 0;
    for (const a of debtAccounts) {
      const upto = transactions.filter(t => (t.accountId === a.id || t.toAccountId === a.id) && t.date <= d);
      let bal = a.openingBalance;
      for (const t of upto) {
        if (t.type === 'transfer') {
          if (t.accountId === a.id) bal -= t.amount;
          if (t.toAccountId === a.id) bal += t.amount;
        } else if (t.accountId === a.id) {
          if (t.type === 'income') bal += t.amount;
          else bal -= t.amount;
        }
      }
      totalOwed += Math.abs(bal);
    }
    return { date: d, owed: tb(totalOwed, base) };
  });

  const SVG_HEIGHT = 200;

  const renderBarChart = () => {
    const maxVal = Math.max(...days.map(d => Math.max(daily.get(d)!.inc, daily.get(d)!.exp)), 1);
    return (
      <svg width="100%" height={SVG_HEIGHT} viewBox={`0 0 ${days.length * 40} ${SVG_HEIGHT}`} role="img" aria-label="Cash flow trend">
        <defs>
          <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2a7a5b" /><stop offset="100%" stopColor="#1d5a46" /></linearGradient>
          <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c94a4a" /><stop offset="100%" stopColor="#9d3737" /></linearGradient>
        </defs>
        {days.map((d, i) => {
          const day = daily.get(d)!;
          const incH = (day.inc / maxVal) * (SVG_HEIGHT - 30);
          const expH = (day.exp / maxVal) * (SVG_HEIGHT - 30);
          const x = i * 40 + 5;
          return (
            <g key={d}>
              {incH > 0.5 && <rect x={x} y={SVG_HEIGHT - 25 - incH} width="28" height={incH} fill="url(#incGrad)" rx="2" />}
              {expH > 0.5 && <rect x={x + 12} y={SVG_HEIGHT - 25 - expH} width="28" height={expH} fill="url(#expGrad)" rx="2" />}
            </g>
          );
        })}
      </svg>
    );
  };

  const renderPie = () => {
    const total = catData.reduce((s, c) => s + c.value, 0);
    if (total === 0) return <div className="empty-state" style={{ paddingTop: 60 }}><div className="empty-state-title">No expense data</div><p>Add expenses to see a category breakdown.</p></div>;
    let startAngle = 0;
    const slices = catData.map((cat, i) => {
      const sliceAngle = (cat.value / total) * 360;
      const endAngle = startAngle + sliceAngle;
      const largeArc = sliceAngle > 180 ? 1 : 0;
      const x1 = 100 + 80 * Math.cos((startAngle * Math.PI) / 180);
      const y1 = 100 + 80 * Math.sin((startAngle * Math.PI) / 180);
      const x2 = 100 + 80 * Math.cos((endAngle * Math.PI) / 180);
      const y2 = 100 + 80 * Math.sin((endAngle * Math.PI) / 180);
      startAngle = endAngle;
      return (
        <path key={i} d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`} fill={COLORS[i % COLORS.length]} />
      );
    });
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, height: '100%' }}>
        <svg width="200" height="200" viewBox="0 0 200 200" role="img" aria-label="Spending by category">{slices}</svg>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {catData.map((cat, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i % COLORS.length] }}></div>
              <span style={{ fontWeight: 500, color: '#3d4654' }}>{cat.name}</span>
              <span style={{ color: '#6b7285' }}>{formatMoney(cat.value, base)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderArea = () => {
    const maxVal = Math.max(...worthData.map(d => d.worth), 1);
    return (
      <svg width="100%" height={SVG_HEIGHT} viewBox={`0 0 ${days.length * 25} ${SVG_HEIGHT}`} role="img" aria-label="Net worth over time">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2f6f62" stopOpacity="0.6" /><stop offset="100%" stopColor="#2f6f62" stopOpacity="0.1" /></linearGradient>
        </defs>
        <polyline points={worthData.map((d, i) => `${i * 25 + 5},${SVG_HEIGHT - 25 - (d.worth / maxVal) * (SVG_HEIGHT - 40)}`).join(' ')} fill="none" stroke="#24574d" strokeWidth="2" />
        <path d={`M 5 ${SVG_HEIGHT - 25} ${worthData.map((d, i) => `L ${i * 25 + 5},${SVG_HEIGHT - 25 - (d.worth / maxVal) * (SVG_HEIGHT - 40)}`).join(' ')} L ${days.length * 25 - 20} ${SVG_HEIGHT - 25} Z`} fill="url(#areaGrad)" />
      </svg>
    );
  };

  const renderDebtReduction = () => {
    if (debtAccounts.length === 0) return <div className="empty-state" style={{ paddingTop: 40 }}><div className="empty-state-title">No debts tracked</div><p>Add debts to see balance reduction over time.</p></div>;
    const maxVal = Math.max(...debtOverTime.map(d => d.owed), 1);
    return (
      <svg width="100%" height={SVG_HEIGHT} viewBox={`0 0 ${days.length * 25} ${SVG_HEIGHT}`} role="img" aria-label="Debt balance reduction over time">
        <defs>
          <linearGradient id="debtGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c94a4a" stopOpacity="0.6" /><stop offset="100%" stopColor="#c94a4a" stopOpacity="0.1" /></linearGradient>
        </defs>
        <polyline points={debtOverTime.map((d, i) => `${i * 25 + 5},${SVG_HEIGHT - 25 - (d.owed / maxVal) * (SVG_HEIGHT - 40)}`).join(' ')} fill="none" stroke="#c94a4a" strokeWidth="2" />
        <path d={`M 5 ${SVG_HEIGHT - 25} ${debtOverTime.map((d, i) => `L ${i * 25 + 5},${SVG_HEIGHT - 25 - (d.owed / maxVal) * (SVG_HEIGHT - 40)}`).join(' ')} L ${days.length * 25 - 20} ${SVG_HEIGHT - 25} Z`} fill="url(#debtGrad)" />
      </svg>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-sub">Visualize spending, cash flow, and net worth.</p>
        </div>
        <div className="pill-tabs">
          {(['7d','30d','90d','1y','all'] as const).map(r => (
            <button key={r} type="button" className={`pill-tab ${range === r ? 'active' : ''}`} onClick={() => setRange(r)}>
              {r === 'all' ? 'All time' : r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Cash flow trend</h2></div>
          <div className="card-pad" style={{ height: SVG_HEIGHT + 40 }}>{renderBarChart()}</div>
        </div>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Net worth over time</h2></div>
          <div className="card-pad" style={{ height: SVG_HEIGHT + 40 }}>{renderArea()}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Spending by category</h2></div>
          <div className="card-pad" style={{ height: 320 }}>{renderPie()}</div>
        </div>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Debt balance reduction</h2><Link to="/debts" className="btn btn-ghost btn-sm">Manage debts</Link></div>
          <div className="card-pad" style={{ height: SVG_HEIGHT + 40 }}>{renderDebtReduction()}</div>
        </div>
      </div>
    </div>
  );
}