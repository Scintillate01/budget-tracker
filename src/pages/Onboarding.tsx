import { useState } from 'react';
import { useStore } from '../store';
import { CURRENCIES } from '../types';
import { Field } from '../components/ui';

export function Onboarding() {
  const complete = useStore(s => s.completeOnboarding);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [mode, setMode] = useState<'solo' | 'household'>('solo');
  const [name, setName] = useState('Me');
  const [extra, setExtra] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [customSymbol, setCustomSymbol] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currency = baseCurrency === 'CUSTOM' ? (customCode.toUpperCase() || 'USD') : baseCurrency;
    await complete({ baseCurrency: currency, mode, currencyRates: { [currency]: 1 }, onboardingComplete: true });
    const store = useStore.getState();
    if (store.members.length === 0) {
      await store.addMember({ name: name || 'Me', role: 'owner', color: '#2f6f62' });
      if (mode === 'household' && extra.trim()) {
        await store.addMember({ name: extra.trim(), role: 'member', color: '#6b7fd7' });
      }
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'linear-gradient(180deg, #f3f7f6 0%, #f6f7fb 100%)' }}>
      <div className="card" style={{ maxWidth: 640, width: '100%', padding: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div className="brand-mark" style={{ width: 44, height: 44 }}>B</div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#182220', fontFamily: '"Iowan Old Style", Palatino, Georgia, serif' }}>Budget & Debt</div>
            <div style={{ color: 'var(--muted)', fontSize: 14 }}>A private, local-first money tracker</div>
          </div>
        </div>
        <h1 style={{ fontSize: 30, margin: '0 0 8px', fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', color: '#182220' }}>Set up your workspace</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 24, lineHeight: 1.6 }}>Your data stays on this device. No account, no cloud, no tracking. You can change these settings later.</p>
        <form onSubmit={submit}>
          <Field label="Base currency">
            <select className="select" value={baseCurrency} onChange={e => setBaseCurrency(e.target.value)}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name} ({c.symbol})</option>)}
              <option value="CUSTOM">Custom currency...</option>
            </select>
          </Field>
          {baseCurrency === 'CUSTOM' && (
            <div className="form-row">
              <Field label="Currency code">
                <input className="input" value={customCode} onChange={e => setCustomCode(e.target.value)} placeholder="e.g. MXN" maxLength={6} />
              </Field>
              <Field label="Symbol">
                <input className="input" value={customSymbol} onChange={e => setCustomSymbol(e.target.value)} placeholder="e.g. $" maxLength={4} />
              </Field>
            </div>
          )}
          <Field label="Mode">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {(['solo', 'household'] as const).map(m => (
                <button type="button" key={m} onClick={() => setMode(m)} className="card" style={{ padding: 16, textAlign: 'left', borderColor: mode === m ? '#7fb5a6' : 'var(--border)', background: mode === m ? 'var(--primary-light)' : 'white', cursor: 'pointer' }}>
                  <div style={{ fontWeight: 700, color: '#1f2d2a', marginBottom: 4 }}>{m === 'solo' ? 'Solo' : 'Household'}</div>
                  <div style={{ fontSize: 13, color: 'var(--muted)' }}>{m === 'solo' ? 'Track your own money and debts.' : 'Share budgets with family or a partner on this device.'}</div>
                </button>
              ))}
            </div>
          </Field>
          <div className="form-row">
            <Field label="Your name">
              <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Me" />
            </Field>
            {mode === 'household' && (
              <Field label="Partner / member name (optional)">
                <input className="input" value={extra} onChange={e => setExtra(e.target.value)} placeholder="e.g. Alex" />
              </Field>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn btn-primary" type="submit">Get started</button>
          </div>
        </form>
        <p style={{ fontSize: 12, color: '#8a93a3', marginTop: 20 }}>By continuing, you agree that all data is stored locally in your browser. You are responsible for backups.</p>
      </div>
    </div>
  );
}