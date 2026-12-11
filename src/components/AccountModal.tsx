import { useState } from 'react';
import { Modal, Field } from './ui';
import { CURRENCIES } from '../types';
import type { Account, DebtType } from '../types';

interface Props {
  kind: 'budget' | 'debt';
  initial: Account | null;
  baseCurrency: string;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export function AccountModal({ kind, initial, baseCurrency, onClose, onSave }: Props) {
  const [name, setName] = useState(initial?.name || '');
  const [currency, setCurrency] = useState(initial?.currency || baseCurrency);
  const [openingBalance, setOpeningBalance] = useState(String(initial?.openingBalance ?? (kind === 'debt' ? '' : '0')));
  const [debtType, setDebtType] = useState<DebtType>(initial?.debtType || 'credit_card');
  const [apr, setApr] = useState(String(initial?.apr ?? ''));
  const [minPayment, setMinPayment] = useState(String(initial?.minPayment ?? ''));
  const [extraPayment, setExtraPayment] = useState(String(initial?.extraPayment ?? ''));
  const [dueDay, setDueDay] = useState(String(initial?.dueDay ?? ''));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const base: any = {
      name: name.trim() || (kind === 'debt' ? 'New Debt' : 'New Account'),
      kind,
      currency,
      openingBalance: parseFloat(openingBalance || '0') || 0,
      isArchived: false,
    };
    if (kind === 'debt') {
      Object.assign(base, {
        debtType,
        apr: parseFloat(apr || '0') || 0,
        minPayment: parseFloat(minPayment || '0') || 0,
        extraPayment: parseFloat(extraPayment || '0') || 0,
        dueDay: dueDay ? Math.min(31, Math.max(1, parseInt(dueDay))) : undefined,
      });
    }
    await onSave(base);
  };

  return (
    <Modal title={initial ? `Edit ${kind === 'debt' ? 'debt' : 'account'}` : `Add ${kind === 'debt' ? 'debt' : 'budget account'}`} onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose} type="button">Cancel</button><button className="btn btn-primary" form="acct-form" type="submit">Save</button></>}>
      <form id="acct-form" onSubmit={submit}>
        <Field label="Name">
          <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder={kind === 'debt' ? 'e.g. Visa Card' : 'e.g. Main Checking'} required />
        </Field>
        <div className="form-row">
          <Field label="Currency">
            <select className="select" value={currency} onChange={e => setCurrency(e.target.value)}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
            </select>
          </Field>
          <Field label={kind === 'debt' ? 'Current balance owed' : 'Opening balance'}>
            <input className="input" type="number" step="0.01" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} placeholder="0.00" />
            <div className="field-hint">{kind === 'debt' ? 'Enter the amount you currently owe (positive number).' : 'Starting balance for this account.'}</div>
          </Field>
        </div>
        {kind === 'debt' && (
          <>
            <div className="form-row">
              <Field label="Debt type">
                <select className="select" value={debtType} onChange={e => setDebtType(e.target.value as DebtType)}>
                  <option value="credit_card">Credit Card</option>
                  <option value="personal_loan">Personal Loan</option>
                  <option value="auto_loan">Auto Loan</option>
                  <option value="mortgage">Mortgage</option>
                  <option value="student_loan">Student Loan</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field label="APR (%)">
                <input className="input" type="number" step="0.01" min="0" value={apr} onChange={e => setApr(e.target.value)} placeholder="e.g. 19.99" />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Minimum monthly payment">
                <input className="input" type="number" step="0.01" min="0" value={minPayment} onChange={e => setMinPayment(e.target.value)} placeholder="0.00" />
              </Field>
              <Field label="Extra monthly payment (planned)">
                <input className="input" type="number" step="0.01" min="0" value={extraPayment} onChange={e => setExtraPayment(e.target.value)} placeholder="0.00" />
              </Field>
            </div>
            <Field label="Payment due day (1-31, optional)">
              <input className="input" type="number" min="1" max="31" value={dueDay} onChange={e => setDueDay(e.target.value)} placeholder="e.g. 15" />
            </Field>
          </>
        )}
      </form>
    </Modal>
  );
}
