import { useState } from 'react';
import Papa from 'papaparse';
import { Modal, Notice } from './ui';
import type { Account, Transaction, Member, Settings, BudgetTarget } from '../types';


interface Props {
  accounts: Account[];
  transactions: Transaction[];
  members: Member[];
  settings: Settings | null;
  budgetTargets: BudgetTarget[];
  onClose: () => void;
  onRestore: (data: { accounts: Account[]; transactions: Transaction[]; members: Member[]; settings: Settings; budgetTargets: BudgetTarget[] }) => Promise<void>;
}

export function ExportModal({ accounts, transactions, members, settings, budgetTargets, onClose, onRestore }: Props) {
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');

  const download = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const doExport = () => {
    try {
      if (format === 'csv') {
        const rows = transactions.map(t => ({
          date: t.date,
          description: t.description,
          amount: t.amount,
          currency: t.currency,
          account: accounts.find(a => a.id === t.accountId)?.name || '',
          category: t.category,
          type: t.type,
          member: members.find(m => m.id === t.memberId)?.name || '',
          note: t.note || '',
        }));
        const csv = Papa.unparse(rows);
        download(csv, 'budget-transactions.csv', 'text/csv;charset=utf-8');
      } else {
        const json = JSON.stringify({
          accounts,
          transactions,
          members,
          settings,
          budgetTargets,
          exportedAt: new Date().toISOString(),
        }, null, 2);
        download(json, 'budget-backup.json', 'application/json;charset=utf-8');
      }
      setStatus(`Exported ${transactions.length} transaction(s) as ${format.toUpperCase()}.`);
    } catch (e) {
      setError('Export failed.');
    }
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.accounts || !data.transactions) {
          setError('Invalid backup file.');
          return;
        }
        await onRestore({
          accounts: data.accounts || [],
          transactions: data.transactions || [],
          members: data.members || [],
          settings: data.settings || settings,
          budgetTargets: data.budgetTargets || [],
        });
        setStatus('Backup restored successfully.');
        e.target.value = '';
      } catch {
        setError('Failed to parse backup file.');
      }
    };
    reader.readAsText(f);
  };

  return (
    <Modal title="Export / Backup" onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Close</button></>}>
      <div className="form-row">
        <button className="btn btn-secondary" onClick={() => setFormat('csv')}>CSV</button>
        <button className="btn btn-secondary" onClick={() => setFormat('json')}>JSON Backup</button>
      </div>
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={doExport}>Download Export</button>
      </div>
      <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px', color: '#1f2d2a' }}>Restore from backup</h3>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 10 }}>Upload a previously exported JSON backup file. This will replace all current local data.</p>
        <input type="file" accept=".json" onChange={handleRestore} className="input" />
        {error && <Notice type="error">{error}</Notice>}
      </div>
      {status && <Notice type="success">{status}</Notice>}
    </Modal>
  );
}
