import { useState } from 'react';
import { useStore } from '../store';
import type { Settings } from '../types';
import { CURRENCIES } from '../types';
import { Field } from '../components/ui';
import { ExportModal } from '../components/ExportModal';

export function SettingsPage() {
  const { settings, saveSettings, accounts, transactions, members, budgetTargets } = useStore();
  const [baseCurrency, setBaseCurrency] = useState(settings?.baseCurrency || 'USD');
  const [mode, setMode] = useState<'solo' | 'household'>(settings?.mode || 'solo');
  const [exportOpen, setExportOpen] = useState(false);
  const [ratesDraft, setRatesDraft] = useState<Record<string, number>>(settings?.currencyRates || {});

  const base = settings?.baseCurrency || 'USD';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">Manage your workspace preferences.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-pad">
          <Field label="Base currency">
            <select className="select" value={baseCurrency} onChange={e => setBaseCurrency(e.target.value)}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name} ({c.symbol})</option>)}
            </select>
            <div className="field-hint">All totals are converted to this currency using manual exchange rates you set.</div>
          </Field>
          <Field label="Mode">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {(['solo','household'] as const).map(m => (
                <button key={m} type="button" onClick={() => setMode(m)} className="card" style={{ padding: 16, textAlign: 'left', borderColor: mode === m ? '#7fb5a6' : 'var(--border)', background: mode === m ? 'var(--primary-light)' : 'white', cursor: 'pointer' }}>
                  <div style={{ fontWeight: 700, color: '#1f2d2a' }}>{m === 'solo' ? 'Solo' : 'Household'}</div>
                </button>
              ))}
            </div>
          </Field>
          <button className="btn btn-primary" onClick={async () => {
            const next: Partial<Settings> = { baseCurrency, mode };
            if (ratesDraft[base] === undefined) ratesDraft[base] = 1;
            next.currencyRates = ratesDraft;
            await saveSettings(next);
            alert('Settings saved.');
          }}>Save settings</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-pad">
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: '#1f2d2a' }}>Exchange rates (manual)</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
            Set how many units of {base} equal 1 unit of each foreign currency. Example: if 1 EUR = 1.08 USD and your base is USD, enter 1.08 for EUR.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
            {CURRENCIES.filter(c => c.code !== base).map(c => {
              const rate = ratesDraft[c.code] ?? settings?.currencyRates?.[c.code] ?? 1;
              return (
                <div key={c.code} className="field">
                  <label className="label">{c.code} — {c.name}</label>
                  <input className="input" type="number" step="0.0001" min="0" value={String(rate)} onChange={e => setRatesDraft({ ...ratesDraft, [c.code]: parseFloat(e.target.value) || 1 })} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-pad">
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: '#1f2d2a' }}>Backup & restore</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>All data is stored locally in your browser. Export a backup file to keep a copy, and restore from it on any device.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setExportOpen(true)}>Download backup</button>
            <button className="btn btn-secondary" onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.json';
              input.onchange = async (e: any) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = async (ev) => {
                  try {
                    const data = JSON.parse(ev.target?.result as string);
                    const store = useStore.getState();
                    await store.restoreAll({
                      accounts: data.accounts || [],
                      transactions: data.transactions || [],
                      members: data.members || [],
                      settings: data.settings || settings,
                      budgetTargets: data.budgetTargets || [],
                    });
                    alert('Backup restored successfully.');
                  } catch {
                    alert('Failed to restore backup.');
                  }
                };
                reader.readAsText(f);
              };
              input.click();
            }}>Restore backup</button>
            <button className="btn btn-secondary" style={{ background: '#fdeaea', color: '#c94a4a', borderColor: '#f2d6d6' }} onClick={() => {
              if (confirm('This will permanently delete all local data. This cannot be undone.')) {
                const store = useStore.getState();
                store.restoreAll({ accounts: [], transactions: [], members: [], settings: { id: 'settings', baseCurrency: 'USD', mode: 'solo', currencyRates: { USD: 1 }, onboardingComplete: false }, budgetTargets: [] });
                alert('All data cleared. Refresh the page to start over.');
              }
            }}>Clear all data</button>
          </div>
        </div>
      </div>

      {exportOpen && <ExportModal accounts={accounts} transactions={transactions} members={members} settings={settings} budgetTargets={budgetTargets} onClose={() => setExportOpen(false)} onRestore={async () => {}} />}
    </div>
  );
}