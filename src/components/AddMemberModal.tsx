import { useState } from 'react';
import { Modal, Field, Notice } from './ui';

interface Props {
  onClose: () => void;
  onSave: (name: string, role: string, color: string) => Promise<void>;
}

export function AddMemberModal({ onClose, onSave }: Props) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('member');
  const [color, setColor] = useState('#6b7fd7');
  const [error, setError] = useState<string>('');

  const colors = ['#2f6f62', '#6b7fd7', '#c47a1a', '#c94a4a', '#7a8db3', '#5aa38f'];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required.'); return; }
    await onSave(name.trim(), role, color);
  };

  return (
    <Modal title="Add Household Member" onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="member-form" type="submit">Add member</button></>}>
      <form id="member-form" onSubmit={submit}>
        <Field label="Name">
          <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alex" required />
        </Field>
        <Field label="Role">
          <select className="select" value={role} onChange={e => setRole(e.target.value)}>
            <option value="owner">Owner</option>
            <option value="member">Member</option>
            <option value="viewer">Viewer</option>
          </select>
        </Field>
        <Field label="Color">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {colors.map(c => (
              <button key={c} type="button" onClick={() => setColor(c)} className="btn-ghost" style={{
                width: 32, height: 32, borderRadius: '50%', background: c, border: color === c ? '2px solid #fff' : 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
              }}></button>
            ))}
          </div>
        </Field>
        {error && <Notice type="error">{error}</Notice>}
      </form>
    </Modal>
  );
}
