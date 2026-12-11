import type { CSSProperties, ReactNode } from 'react';

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="btn-ghost" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function StatCard({ label, value, meta, tone }: { label: string; value: string; meta?: string; tone?: 'positive' | 'negative' | 'neutral' }) {
  return (
    <div className="card stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${tone === 'positive' ? 'stat-positive' : tone === 'negative' ? 'stat-negative' : ''}`}>{value}</div>
      {meta && <div className="stat-meta">{meta}</div>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-state-title">{title}</div>
      <p>{body}</p>
      {action}
    </div>
  );
}

export function Badge({ children, variant = 'gray' }: { children: ReactNode; variant?: 'green' | 'red' | 'gray' | 'blue' | 'amber' }) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

export function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="field">
      <label className="label">{label}{required && ' *'}</label>
      {children}
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}

export function Notice({ children, type = 'info' }: { children: ReactNode; type?: 'info' | 'error' | 'success' | 'warn' }) {
  const styles: Record<string, CSSProperties> = {
    info: { background: '#f3f7f6', borderColor: '#dbe8e4', color: '#3a5a52' },
    warn: { background: '#fff8e8', borderColor: '#f2e3a8', color: '#7a5a12' },
    error: { background: '#fdeaea', borderColor: '#f2d6d6', color: '#a33' },
    success: { background: '#eaf6f1', borderColor: '#cfe5db', color: '#24574d' },
  };
  return <div className="notice" style={styles[type]}>{children}</div>;
}

export const navIcons = {
  dash: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  tx: 'M7 6h14M7 12h14M7 18h14M3 6h.01M3 12h.01M3 18h.01',
  acct: 'M3 7h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 12h2M3 7l2-3h14l2 3',
  debt: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  report: 'M3 3v18h18M7 16l4-6 4 3 5-8',
  people: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  settings: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.5.2z',
};
