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
  const [debug, setDebug] = useState<string>('');
  const [accountId, setAccountId] = useState('');
  const resolvedAccountId = accountId || accounts.find(a => !a.isArchived)?.id || accounts[0]?.id || '';
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountCurrency, setNewAccountCurrency] = useState(baseCurrency || 'USD');
  const [creatingAccount, setCreatingAccount] = useState(false);

  const normalizeHeader = (s: any) => String(s ?? '').replace(/^\uFEFF/, '').toLowerCase().trim();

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
            const rawHeaders = (json[0] as any[]).map((h: any) => String(h ?? '').trim());
            const hs = rawHeaders.filter((h: string) => h.length > 0);
            setHeaders(hs);
            const objRows = (json.slice(1) as any[]).map((row: any) => {
              const arr = Array.isArray(row) ? row : rawHeaders.map((h: string) => (row as any)?.[h]);
              const o: any = {};
              rawHeaders.forEach((h: string, i: number) => {
                if (!h) return;
                o[h] = arr?.[i] ?? '';
              });
              return o;
            }).filter((o: any) => Object.values(o).some(v => v !== '' && v !== null && v !== undefined));
            setRows(objRows);
            const find = (...cands: string[]) => findColumn(cands, hs);
            const nextMap = {
              date: find('date', 'transaction date', 'posted date', 'trans date', 'timestamp'),
              description: find('description', 'memo', 'name', 'payee', 'details', 'narration'),
              amount: find('amount', 'value', 'total', 'sum', 'transaction amount'),
              category: find('category', 'type', 'account', 'class'),
              type: find('transaction type', 'debit/credit', 'dr/cr', 'kind'),
            };
            setMap(nextMap);
            setDebug(`Detected ${objRows.length} row(s), ${hs.length} column(s).`);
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
              const hs = ((res.meta.fields || []) as string[]).map(h => String(h).replace(/^\uFEFF/, '').trim()).filter(Boolean);
              setHeaders(hs);
              // normalize row keys to match trimmed headers (handles BOM/whitespace)
              const raw = (res.data as any[]) || [];
              const normalized = raw.map((r: any) => {
                const o: any = {};
                for (const k of Object.keys(r || {})) {
                  const nk = String(k).replace(/^\uFEFF/, '').trim();
                  o[nk] = r[k];
                }
                return o;
              }).filter((o: any) => Object.values(o).some(v => String(v ?? '').trim() !== ''));
              setRows(normalized);
              const find = (...cands: string[]) => findColumn(cands, hs);
              const nextMap = {
                date: find('date', 'transaction date', 'posted date', 'trans date', 'timestamp'),
                description: find('description', 'memo', 'name', 'payee', 'details', 'narration'),
                amount: find('amount', 'value', 'total', 'sum', 'transaction amount'),
                category: find('category', 'type', 'account', 'class'),
                type: find('transaction type', 'debit/credit', 'dr/cr', 'kind'),
              };
              setMap(nextMap);
              setDebug(`Detected ${normalized.length} row(s), ${hs.length} column(s).`);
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

    const parseDate = (raw: any): string | null => {
      if (raw instanceof Date && !isNaN(raw.getTime())) return raw.toISOString().slice(0, 10);
      if (typeof raw === 'number' && isFinite(raw)) {
        // Excel serial date (days since 1899-12-30)
        const d = new Date(Math.round((raw - 25569) * 86400 * 1000));
        if (!isNaN(d.getTime()) && d.getFullYear() > 1900 && d.getFullYear() < 2200) return d.toISOString().slice(0, 10);
      }
      const s = String(raw ?? '').trim();
      if (!s) return null;
      // numeric string that might be an Excel serial
      if (/^\d{5}(\.\d+)?$/.test(s)) {
        const n = Number(s);
        const d = new Date(Math.round((n - 25569) * 86400 * 1000));
        if (!isNaN(d.getTime()) && d.getFullYear() > 1900 && d.getFullYear() < 2200) return d.toISOString().slice(0, 10);
      }
      // Try native parse first (ISO, RFC, etc.)
      let d = new Date(s);
      if (!isNaN(d.getTime()) && d.getFullYear() > 1900 && d.getFullYear() < 2200) return d.toISOString().slice(0, 10);
      // strip ordinal suffixes / commas and retry native parse (e.g. "Dec 12, 2025", "12th Dec 2025")
      const cleaned = s.replace(/(\d+)(st|nd|rd|th)/gi, '$1').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
      if (cleaned !== s) {
        const d2 = new Date(cleaned);
        if (!isNaN(d2.getTime()) && d2.getFullYear() > 1900 && d2.getFullYear() < 2200) return d2.toISOString().slice(0, 10);
      }
      // Try DD/MM/YYYY or MM/DD/YYYY or DD-MM-YYYY (also with time part)
      const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:[ T].*)?$/);
      if (m) {
        let a = parseInt(m[1], 10), b = parseInt(m[2], 10), y = parseInt(m[3], 10);
        if (y < 100) y += y >= 70 ? 1900 : 2000;
        let day = a, month = b;
        if (a > 12 && b <= 12) { day = a; month = b; }
        else if (b > 12 && a <= 12) { day = b; month = a; } // MM/DD/YYYY
        else { day = a; month = b; } // default DD/MM/YYYY
        const iso = `${y}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        const dd = new Date(iso + 'T00:00:00Z');
        if (!isNaN(dd.getTime())) return iso;
      }
      // Try YYYY/MM/DD or YYYY-MM-DD
      const mY = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})(?:[ T].*)?$/);
      if (mY) {
        const y = parseInt(mY[1],10), month = parseInt(mY[2],10), day = parseInt(mY[3],10);
        const iso = `${y}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        const dd = new Date(iso + 'T00:00:00Z');
        if (!isNaN(dd.getTime())) return iso;
      }
      // Try YYYYMMDD
      const m2 = s.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (m2) return `${m2[1]}-${m2[2]}-${m2[3]}`;
      // Try "DD Mon YYYY" / "DD Month YYYY"
      const m3 = cleaned.match(/^(\d{1,2})[\s\-\/]+([A-Za-z]{3,9})[\s\-\/]+(\d{2,4})$/);
      if (m3) {
        const day = parseInt(m3[1],10); const mon = m3[2]; let y = parseInt(m3[3],10); if (y < 100) y += y >= 70 ? 1900 : 2000;
        const d3 = new Date(`${day} ${mon} ${y}`);
        if (!isNaN(d3.getTime())) return d3.toISOString().slice(0,10);
      }
      // Try "Mon DD YYYY"
      const m4 = cleaned.match(/^([A-Za-z]{3,9})[\s\-\/]+(\d{1,2})[\s\-\/]+(\d{2,4})$/);
      if (m4) {
        const mon = m4[1]; const day = parseInt(m4[2],10); let y = parseInt(m4[3],10); if (y < 100) y += y >= 70 ? 1900 : 2000;
        const d4 = new Date(`${day} ${mon} ${y}`);
        if (!isNaN(d4.getTime())) return d4.toISOString().slice(0,10);
      }
      return null;
    };

    const parseAmount = (raw: any): number | null => {
      if (typeof raw === 'number') return isFinite(raw) ? raw : null;
      let s = String(raw ?? '').trim();
      if (!s) return null;
      let negative = false;
      if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
      if (s.endsWith('-')) { negative = true; s = s.slice(0, -1); }
      if (s.startsWith('-')) { negative = true; s = s.slice(1); }
      if (s.startsWith('+')) s = s.slice(1);
      // remove currency symbols/letters/spaces but keep digits, separators, dot, comma
      s = s.replace(/[^0-9.,]/g, '');
      if (!s) return null;
      const hasDot = s.includes('.');
      const hasComma = s.includes(',');
      if (hasDot && hasComma) {
        // last separator is decimal
        if (s.lastIndexOf(',') > s.lastIndexOf('.')) { s = s.replace(/\./g, '').replace(',', '.'); }
        else { s = s.replace(/,/g, ''); }
      } else if (hasComma) {
        // could be 1,234 (thousands) or 12,34 (decimal)
        const parts = s.split(',');
        if (parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2) s = s.replace(',', '.');
        else s = s.replace(/,/g, '');
      } else if (hasDot) {
        const parts = s.split('.');
        if (parts.length > 2) s = s.replace(/\./g, ''); // multiple dots = thousands
        // else single dot = decimal
      }
      const n = parseFloat(s);
      if (isNaN(n)) return null;
      return negative ? -Math.abs(n) : n;
    };

    const out: Omit<Transaction, 'id' | 'createdAt'>[] = [];
    let skipped = 0;
    let badDate = 0;
    let badAmount = 0;
    for (const r of rows) {
      const rawDate = r[map.date];
      const rawAmt = r[map.amount];
      if ((rawDate === undefined || rawDate === '' || rawDate === null) && (rawAmt === undefined || rawAmt === '' || rawAmt === null)) {
        continue; // empty row
      }
      const date = parseDate(rawDate);
      if (!date) { skipped++; badDate++; continue; }
      const parsedAmt = parseAmount(rawAmt);
      if (parsedAmt === null) { skipped++; badAmount++; continue; }
      let type: TxType = parsedAmt < 0 ? 'expense' : 'income';
      if (map.type && r[map.type]) {
        const v = String(r[map.type]).toLowerCase().trim();
        if (/(debit|expense|dr|withdrawal|debit card|payment)/.test(v)) type = 'expense';
        else if (/(credit|income|cr|deposit|refund)/.test(v)) type = 'income';
      }
      const amt = Math.abs(parsedAmt);
      if (amt === 0) { skipped++; continue; }
      out.push({
        date,
        description: String(r[map.description] ?? 'Imported transaction').trim() || 'Imported transaction',
        amount: amt,
        currency: acc.currency,
        accountId: targetAccountId,
        category: String(r[map.category] ?? 'Other').trim() || 'Other',
        type,
      });
    }
    if (out.length === 0) {
      const reasons = [];
      if (badDate) reasons.push(`${badDate} row(s) had an unrecognized date`);
      if (badAmount) reasons.push(`${badAmount} row(s) had an unrecognized amount`);
      const hint = reasons.length ? ` (${reasons.join('; ')}).` : '.';
      const sample = rows[0] || {};
      const sampleDate = map.date ? String(sample[map.date] ?? '') : '(not mapped)';
      const sampleAmt = map.amount ? String(sample[map.amount] ?? '') : '(not mapped)';
      setError(`No valid rows found${hint} Check your column mapping and make sure Date/Amount columns contain values. Sample (row 1): Date="${sampleDate}", Amount="${sampleAmt}".`);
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
          {debug && <div className="field-hint" style={{ marginTop: 6 }}>{debug} {headers.length ? `Columns: ${headers.slice(0,8).join(', ')}${headers.length>8?'…':''}` : ''}</div>}
        </>
      )}
      {error && <Notice type="error">{error}</Notice>}
      {status && <Notice type="success">{status}</Notice>}
    </Modal>
  );
}
