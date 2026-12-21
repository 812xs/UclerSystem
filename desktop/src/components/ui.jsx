import React from 'react';
import Icon from './Icon';

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      <div className="page-actions">{children}</div>
    </div>
  );
}

export function Chip({ tone = 'gray', children }) {
  return <span className={`chip ${tone}`}>{children}</span>;
}

export const FORM_STATUS = {
  pending: ['Beklemede', 'amber'], approved: ['Onaylandı', 'green'], rejected: ['Reddedildi', 'red'],
  open: ['Açık', 'amber'], resolved: ['Çözüldü', 'green'],
};
export function StatusChip({ status }) {
  const [label, tone] = FORM_STATUS[status] || [status, 'gray'];
  return <Chip tone={tone}>{label}</Chip>;
}

export function StatCard({ icon, label, value, tone = 'blue', hint, to }) {
  const body = (
    <>
      <div className={`stat-icon ${tone}`}><Icon name={icon} size={20} /></div>
      <div className="stat-text"><span>{label}</span><b>{value ?? '—'}</b>{hint && <small>{hint}</small>}</div>
    </>
  );
  return <div className="stat-card">{body}</div>;
}

export function Loading({ label = 'Yükleniyor…' }) {
  return <div className="state"><div className="spinner" /><p>{label}</p></div>;
}
export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state error">
      <Icon name="alert" size={30} /><p>{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}><Icon name="refresh" size={15} /> Tekrar dene</button>}
    </div>
  );
}
export function Empty({ title = 'Kayıt bulunamadı', text, icon = 'inbox' }) {
  return <div className="state empty"><Icon name={icon} size={38} strokeWidth={1.5} /><b>{title}</b>{text && <p>{text}</p>}</div>;
}

export function SearchBox({ value, onChange, placeholder = 'Ara…' }) {
  return (
    <div className="search">
      <Icon name="search" size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value}
          className={value === t.value ? 'active' : ''} onClick={() => onChange(t.value)}>
          {t.label}{t.badge ? <span className="tab-badge">{t.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}
