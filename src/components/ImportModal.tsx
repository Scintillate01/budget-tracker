import { useState } from 'react';
import * as PapaNS from 'papaparse';
const Papa: any = (PapaNS as any).default || PapaNS;
import * as XLSX from 'xlsx';
import { Modal, Field, Notice } from './ui';
import type { Account, Transaction, TxType } from '../types';
import { CURRENCIES } from '../types';

interface Props {
  accounts: Account[];
  baseCurrency: string;
  onClose: () => void;
  onImport: (rows: Omit<Transaction, 'id' | 'createdAt'>[]) => Promise<{ added: number }>;
  onCreateAccount: (data: { name: string; kind: 'budget'; currency: string; openingBalance: number; isArchived: boolean }) => Promise<void>;
}

const ACCEPT = '.csv,.xlsx,.xls,text/csv,.application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.application/vnd.ms-excel';

export function ImportModal({ accounts, baseCurrency, onClose, onImport, onCreateAccount }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [map, setMap] = useState<Record<string, string>>({});
  const [accountId, setAccountId] = useState('');
  const resolvedAccountId = accountId || accounts.find(a => !a.isArchived)?.id || accounts[0]?.id || '';
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountCurrency, setNewAccountCurrency] = useState(baseCurrency || 'USD');
  const [creatingAccount, setCreatingAccount] = useState(false);

  const normalizeHeader = (s: any) => String(s ?? '').toLowerCase().trim();

  const findColumn = (cands: string[], hs: string[]): string => {
    const lower = hs.map(h => normalizeHeader(h));
    // exact match first
    for (const c of cands) {
      const lc = c.toLowerCase().trim();
      const idx = lower.indexOf(lc);
      if (idx >= 0) return hs[idx];
    }
    // contains match
    for (const c of cands) {
      const lc = c.toLowerCase().trim();
      const idx = lower.findIndex(h => h.includes(lc) || lc.includes(h));
      if (idx >= 0) return hs[idx];
    }
    return '';
  };

  const parseFile = (f: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      const name = f.name.toLowerCase();
      const isExcel = name.endsWith('.xlsx') || name.endsWith('.xls');

      if (isExcel) {
        const reader = new FileReader();
        reader.onload = (ev: any) => {
          try {
            const data = new Uint8Array(ev.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true, cellNF: true, cellText: false });
            const firstSheet = workbook.SheetNames[0];
            const ws = workbook.Sheets[firstSheet];
            const json = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
            if (!json || json.length === 0) {
              setError('The Excel file appears to be empty.');
              resolve();
              return;
            }
            const rawHeaders = json[0] as any[];
            const hs = rawHeaders.map((h: any) => String(h ?? '').trim()).filter(Boolean);
            setHeaders(hs);
            setRows(json.slice(1));
            const find = (...cands: string[]) => findColumn(cands, hs);
            setMap({
              date: find('date', 'transaction date', 'posted date', 'trans date', 'timestamp'),
              description: find('description', 'memo', 'name', 'payee', 'details', 'narration'),
              amount: find('amount', 'value', 'total', 'sum', 'transaction amount'),
              category: find('category', 'type', 'account', 'class'),
              type: find('transaction type', 'debit/credit', 'dr/cr', 'kind'),
            });
            resolve();
          } catch (e: any) {
            setError('Failed to read Excel file. Make sure it is a valid .xlsx or .xls file.');
            reject(e);
          }
        };
        reader.onerror = () => {
          setError('Failed to read the file.');
          reject(new Error('FileReader error'));
        };
        reader.readAsArrayBuffer(f);
      } else {
        // CSV via PapaParse
        try {
          Papa.parse(f, {
            header: true,
            skipEmptyLines: true,
            complete: (res: any) => {
              const hs = ((res.meta.fields || []) as string[]).filter(Boolean);
              setHeaders(hs);
              setRows(res.data as any[]);
              const find = (...cands: string[]) => findColumn(cands, hs);
              setMap({
                date: find('date', 'transaction date', 'posted date', 'trans date', 'timestamp'),
                description: find('description', 'memo', 'name', 'payee', 'details', 'narration'),
                amount: find('amount', 'value', 'total', 'sum', 'transaction amount'),
                category: find('category', 'type', 'account', 'class'),
                type: find('transaction type', 'debit/credit', 'dr/cr', 'kind'),
              });
              resolve();
            },
            error: (err: any) => {
              setError(err.message || 'Failed to parse CSV file.');
              reject(err);
            },
          });
        } catch (err: any) {
          setError(err.message || 'Failed to read file.');
          reject(err);
        }
      }
    });
  };

  const handleFile = (f: File | null) => {
    if (!f) return;
    setFile(f);
    setError('');
    setStatus('');
    parseFile(f).catch(() => {});
  };

  const doImport = async () => {
    const targetAccountId = resolvedAccountId;
    if (!targetAccountId) {
      setError('Select a target account first.');
      return;
    }
    if (!file) {
      setError('Please select a file.');
      return;
    }
    if (!map.date || !map.amount) {
      setError('Map at least Date and Amount columns.');
      return;
    }
    const acc = accounts.find(a => a.id === targetAccountId);
    if (!acc) {
      setError('Target account not found.');
      return;
    }
    const out: Omit<Transaction, 'id' | 'createdAt'>[] = [];
    let skipped = 0;
    for (const r of rows) {
      const rawDate = r[map.date];
      const rawAmt = r[map.amount];
      if (!rawDate || rawAmt === undefined || rawAmt === '' || rawAmt === null) {
        skipped++;
        continue;
      }
      const d = new Date(rawDate);
      if (isNaN(d.getTime())) {
        // Excel may return a Date object already
        if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
          // use as-is
        } else {
          skipped++;
          continue;
        }
      }
      const date = rawDate instanceof Date ? rawDate.toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
      const rawAmtStr = String(rawAmt).trim();
      const negative = /^\(.*\)$/.test(rawAmtStr) || rawAmtStr.endsWith('-') || rawAmtStr.startsWith('-');
      let amt = parseFloat(rawAmtStr.replace(/[,$()\s]/g, '').replace(/-$/, ''));
      if (negative && amt > 0) amt = -amt;
      if (isNaN(amt)) {
        skipped++;
        continue;
      }
      let type: TxType = amt < 0 ? 'expense' : 'income';
      if (map.type && r[map.type]) {
        const v = String(r[map.type]).toLowerCase();
        if (v.includes('debit') || v.includes('expense') || v.includes('dr')) type = 'expense';
        else if (v.includes('credit') || v.includes('income') || v.includes('cr')) type = 'income';
      }
      amt = Math.abs(amt);
      out.push({
        date,
        description: String(r[map.description] || 'Imported transaction'),
        amount: amt,
        currency: acc.currency,
        accountId: targetAccountId,
        category: String(r[map.category] || 'Other'),
        type,
      });
    }
    if (out.length === 0) {
      setError('No valid rows found. Check your column mapping.');
      return;
    }
    try {
      const res = await onImport(out);
      setStatus(`Imported ${res.added} transaction(s).${skipped ? ` Skipped ${skipped} invalid row(s).` : ''}`);
    } catch (err: any) {
      setError('Import failed: ' + (err.message || 'Unknown error'));
    }
  };

  const field = (label: string, key: string, required?: boolean) => (
    <Field key={key} label={label} required={required}>
      <select className="select" value={map[key] || ''} onChange={e => setMap(m => ({ ...m, [key]: e.target.value }))}>
        <option value="">— Not mapped —</option>
        {headers.map(h => <option key={h} value={h}>{h}</option>)}
      </select>
    </Field>
  );

  const hasAccounts = accounts.some(a => !a.isArchived);

  return (
    <Modal title="Import transactions" onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={doImport} disabled={!file || rows.length === 0 || !hasAccounts}>Import {rows.length > 0 ? `(${rows.length} rows)` : ''}</button></>}>
      <Field label="File">
        <input className="input" type="file" accept={ACCEPT} onChange={e => { const f = e.target.files?.[0] ?? null; handleFile(f); }} />
        <div className="field-hint">Supports .csv, .xlsx, .xls. In Excel: File → Save As → CSV (Comma delimited).</div>
      </Field>
      {!hasAccounts && (
        <Notice type="warn">
          <div style={{ fontWeight: 700, marginBottom: 4 }}>A budget account is required before importing</div>
          <div>Imported transactions need to be saved into an account (e.g. Cash, Checking, Wallet). This is not a login. Create one below and you can import immediately.</div>
        </Notice>
      )}
      <Field label="Import into account *" required>
        <select className="select" value={resolvedAccountId} onChange={e => setAccountId(e.target.value)} disabled={!hasAccounts}>
          <option value="">{hasAccounts ? 'Select account' : 'No accounts yet'}</option>
          {accounts.filter(a => !a.isArchived).map(a => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
        </select>
        <div className="field-hint">This is where the imported rows will be stored (a budget account, not a login).</div>
      </Field>
      {!hasAccounts && (
        <div style={{ border: '1px solid #e6e8ee', borderRadius: 10, padding: 12, marginBottom: 12, background: '#fbfbfc' }}>
          {!showNewAccount ? (
            <button type="button" className="btn btn-secondary" onClick={() => setShowNewAccount(true)}>+ Create account now</button>
          ) : (
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, margin: '0 0 10px', color: '#2f3a37' }}>Quick-create budget account</p>
              <div className="form-row">
                <Field label="Account name">
                  <input className="input" value={newAccountName} onChange={e => setNewAccountName(e.target.value)} placeholder="e.g. Main Checking" />
                </Field>
                <Field label="Currency">
                  <select className="select" value={newAccountCurrency} onChange={e => setNewAccountCurrency(e.target.value)}>
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
                  </select>
                </Field>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" disabled={creatingAccount || !newAccountName.trim()} onClick={async () => {
                  setCreatingAccount(true);
                  setError('');
                  try {
                    await onCreateAccount({ name: newAccountName.trim(), kind: 'budget', currency: newAccountCurrency, openingBalance: 0, isArchived: false });
                    setStatus('Account created. You can now import your file.');
                    setShowNewAccount(false);
                    setNewAccountName('');
                  } catch (e: any) {
                    setError('Could not create account: ' + (e?.message || 'Unknown error'));
                  } finally {
                    setCreatingAccount(false);
                  }
                }}>{creatingAccount ? 'Creating…' : 'Create account'}</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNewAccount(false)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}
      {headers.length > 0 && (
        <>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#3e4652', margin: '8px 0 10px' }}>Column mapping</p>
          <div className="form-row">
            {field('Date column *', 'date', true)}
            {field('Amount column *', 'amount', true)}
            {field('Description column', 'description')}
            {field('Category column', 'category')}
          </div>
          <div className="field-hint">Date and Amount are required. If your headers differ, pick them from the dropdowns above.</div>
        </>
      )}
      {error && <Notice type="error">{error}</Notice>}
      {status && <Notice type="success">{status}</Notice>}
    </Modal>
  );
}
