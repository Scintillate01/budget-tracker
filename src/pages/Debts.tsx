import { useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStore } from '../store';
import type { Account, DebtPaymentType } from '../types';
import { accountBalance, formatMoney, today } from '../utils';
import { StatCard } from '../components/ui';

export function DebtsPage() {
  const { accounts, transactions, addTransaction, settings } = useStore();
  const navigate = useNavigate();
  const base = settings?.baseCurrency || 'USD';
  const rates = settings?.currencyRates || {};
  void rates; // base rates reserved for future cross-currency debt normalization

  const debts = accounts.filter(a => a.kind === 'debt' && !a.isArchived);
  const monthlyExtra = debts.reduce((s, a) => s + (a.extraPayment || 0), 0);

  const snowball = useMemo(() => [...debts]
    .map(a => ({ ...a, owed: Math.abs(accountBalance(a, transactions)) }))
    .sort((a, b) => a.owed - b.owed), [debts, transactions]);

  const avalanche = useMemo(() => [...debts]
    .map(a => ({ ...a, owed: Math.abs(accountBalance(a, transactions)) }))
    .sort((a, b) => (b.apr || 0) - (a.apr || 0)), [debts, transactions]);

  function simulate(list: { owed: number; apr: number; minPayment: number }[], extra: number) {
    const balances = list.map(x => Math.max(0, x.owed));
    const mins = list.map(x => Math.max(0, x.minPayment || 0));
    const aprs = list.map(x => x.apr || 0);
    const n = balances.length;
    let totalInterest = 0;
    let months = 0;
    const order: number[] = [];
    const snapshot: { month: number; balances: number[] }[] = [];

    while (balances.some(b => b > 0) && months < 1200) {
      months++;
      let remainingExtra = extra;

      // Interest accrues first
      for (let i = 0; i < n; i++) {
        if (balances[i] > 0) {
          const interest = balances[i] * (aprs[i] / 100 / 12);
          balances[i] += interest;
          totalInterest += interest;
        }
      }

      // Pay minimums on all active debts
      for (let i = 0; i < n; i++) {
        if (balances[i] > 0) {
          const pay = Math.min(mins[i], balances[i]);
          balances[i] -= pay;
        }
      }

      // Determine attack target: for snowball = smallest balance > 0; for avalanche = highest APR > 0
      const targetIdx = list.findIndex((_, i) => balances[i] > 0);
      if (targetIdx >= 0) {
        order.push(targetIdx);
        const pay = Math.min(remainingExtra, balances[targetIdx]);
        balances[targetIdx] -= pay;
      }

      // Snowball rollover: minimums from paid-off debts roll into the target
      let rolledExtra = 0;
      for (let i = 0; i < n; i++) {
        if (balances[i] === 0 && mins[i] > 0) rolledExtra += mins[i];
      }
      if (targetIdx >= 0 && rolledExtra > 0) {
        const pay = Math.min(rolledExtra, balances[targetIdx]);
        balances[targetIdx] -= pay;
      }

      // Clamp negatives
      for (let i = 0; i < n; i++) if (balances[i] < 0) balances[i] = 0;

      snapshot.push({ month: months, balances: [...balances] });
    }

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() + months);
    return { order, months, interest: +totalInterest.toFixed(2), debtFreeDate: months > 0 ? startDate.toISOString().slice(0, 10) : '-', snapshot };
  }

  const snowRes = debts.length ? simulate(snowball.map(a => ({ owed: Math.abs(accountBalance(a, transactions)), apr: a.apr || 0, minPayment: a.minPayment || 0 })), monthlyExtra) : { order: [], months: 0, interest: 0, debtFreeDate: '-', snapshot: [] };
  const avalRes = debts.length ? simulate(avalanche.map(a => ({ owed: Math.abs(accountBalance(a, transactions)), apr: a.apr || 0, minPayment: a.minPayment || 0 })), monthlyExtra) : { order: [], months: 0, interest: 0, debtFreeDate: '-', snapshot: [] };

  const addPayment = async (acc: Account, kind: DebtPaymentType) => {
    const amt = kind === 'minimum' ? (acc.minPayment || 0) : (acc.extraPayment || 0);
    if (!amt || amt <= 0) { alert(`Please set a ${kind} amount on the account first.`); return; }
    const currentOwed = Math.abs(accountBalance(acc, transactions));
    if (amt > currentOwed && !confirm(`This payment (${formatMoney(amt, acc.currency)}) exceeds the current balance (${formatMoney(currentOwed, acc.currency)}). Continue?`)) return;
    await addTransaction({
      date: today(),
      description: `${kind === 'minimum' ? 'Minimum' : 'Extra'} payment — ${acc.name}`,
      amount: amt,
      currency: acc.currency,
      accountId: acc.id,
      category: 'Debt Payment',
      type: 'expense',
      debtPaymentType: kind,
    });
    navigate('/debts');
  };

  if (debts.length === 0) {
    return (
      <div className="page-header"><h1 className="page-title">Debts</h1><p className="page-sub">No debts tracked yet.</p></div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Debts</h1>
          <p className="page-sub">Track balances, interest, and payoff strategies.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/accounts" className="btn btn-primary">Add debt account</Link>
          <Link to="/transactions" className="btn btn-secondary">Log payment</Link>
        </div>
      </div>

      <div className="grid-stats" style={{ marginBottom: 20 }}>
        <StatCard label="Total owed" value={formatMoney(debts.reduce((s, a) => s + Math.abs(accountBalance(a, transactions)), 0), base)} tone="negative" />
        <StatCard label="Monthly extra (planned)" value={formatMoney(monthlyExtra, base)} meta="Rolls into payoff target" tone="positive" />
        <StatCard label="Snowball debt-free" value={snowRes.months === 0 ? '-' : `${snowRes.months} months`} meta={snowRes.debtFreeDate === '-' ? '' : snowRes.debtFreeDate} tone="positive" />
        <StatCard label="Avalanche debt-free" value={avalRes.months === 0 ? '-' : `${avalRes.months} months`} meta={avalRes.debtFreeDate === '-' ? '' : avalRes.debtFreeDate} tone="positive" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Debt snowball (smallest balance first)</h2></div>
          <div className="card-pad">
            <table className="data-table">
              <thead><tr><th>Order</th><th>Debt</th><th>Balance</th><th>Min payment</th></tr></thead>
              <tbody>
                {snowball.map((a, i) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 700, color: i === 0 ? '#2a7a5b' : '#9aa3af' }}>{i + 1}</td>
                    <td style={{ fontWeight: 500 }}>{a.name}</td>
                    <td style={{ fontWeight: 600, color: '#c94a4a' }}>{formatMoney(a.owed, a.currency)}</td>
                    <td>{formatMoney(a.minPayment || 0, a.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              {debts.map(a => (
                <button key={a.id} className="btn btn-secondary btn-sm" onClick={() => addPayment(a, 'minimum')}>Pay min {a.name}</button>
              ))}
              {debts.map(a => (
                <button key={a.id + '-x'} className="btn btn-primary btn-sm" onClick={() => addPayment(a, 'extra')}>Pay extra {a.name}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Debt avalanche (highest APR first)</h2></div>
          <div className="card-pad">
            <table className="data-table">
              <thead><tr><th>Order</th><th>Debt</th><th>Balance</th><th>APR</th></tr></thead>
              <tbody>
                {avalanche.map((a, i) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 700, color: i === 0 ? '#2a7a5b' : '#9aa3af' }}>{i + 1}</td>
                    <td style={{ fontWeight: 500 }}>{a.name}</td>
                    <td style={{ fontWeight: 600, color: '#c94a4a' }}>{formatMoney(a.owed, a.currency)}</td>
                    <td>{(a.apr || 0).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Strategy comparison</h2></div>
        <div className="card-pad">
          <table className="data-table">
            <thead><tr><th>Strategy</th><th>Months to debt-free</th><th>Projected date</th><th>Total interest</th></tr></thead>
            <tbody>
              <tr>
                <td><span className="badge badge-blue">Snowball</span></td>
                <td>{snowRes.months === 0 ? '—' : snowRes.months}</td>
                <td>{snowRes.debtFreeDate}</td>
                <td>{formatMoney(snowRes.interest, base)}</td>
              </tr>
              <tr>
                <td><span className="badge badge-blue">Avalanche</span></td>
                <td>{avalRes.months === 0 ? '—' : avalRes.months}</td>
                <td>{avalRes.debtFreeDate}</td>
                <td>{formatMoney(avalRes.interest, base)}</td>
              </tr>
            </tbody>
          </table>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 10 }}>
            Avalanche typically saves more interest; snowball builds momentum. Payments assume your planned extra monthly payment plus rollover of paid-off minimums.
          </p>
        </div>
      </div>

    </div>
  );
}