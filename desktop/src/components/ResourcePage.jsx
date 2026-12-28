import React, { useMemo, useState } from 'react';
import Icon from './Icon';
import Modal from './Modal';
import QrModal from './QrModal';
import { Chip, Empty, ErrorBox, Loading, PageHeader, SearchBox, Tabs } from './ui';
import { useLoad } from '../lib/useLoad';
import { useToast } from './Toast';

function FieldInput({ f, value, onChange }) {
  const [show, setShow] = useState(false);
  if (f.type === 'select') {
    return (
      <select className="input" value={value} disabled={f.disabled} onChange={(e) => onChange(e.target.value)}>
        {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (f.type === 'password') {
    return (
      <div className="pw-wrap">
        <input className="input" type={show ? 'text' : 'password'} value={value} autoComplete="new-password"
          placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="icon-btn" onClick={() => setShow((v) => !v)} aria-label="Şifreyi göster/gizle">
          <Icon name={show ? 'eyeoff' : 'eye'} size={16} />
        </button>
      </div>
    );
  }
  return (
    <input className="input" value={value} placeholder={f.placeholder} disabled={f.disabled} autoComplete="off"
      onChange={(e) => onChange(e.target.value)} />
  );
}

function FormModal({ title, fields, initial, submitLabel, onSubmit, onClose }) {
  const [vals, setVals] = useState(() => Object.fromEntries(fields.map((f) => [f.name, initial?.[f.name] ?? f.default ?? ''])));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !String(vals[f.name]).trim()) { setErr(`${f.label} gerekli.`); return; }
    }
    setBusy(true); setErr('');
    const msg = await onSubmit(vals);
    setBusy(false);
    if (msg) setErr(msg);
  };

  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose} type="button">Vazgeç</button>
      <button className="btn primary" form="res-form" disabled={busy}>{busy ? 'Kaydediliyor…' : submitLabel}</button>
    </>}>
      <form id="res-form" onSubmit={submit} className="form-grid">
        {fields.map((f) => (
          <label key={f.name} className="field">
            <span>{f.label}{f.required ? <em> *</em> : <i> (opsiyonel)</i>}</span>
            <FieldInput f={f} value={vals[f.name]} onChange={(v) => setVals((s) => ({ ...s, [f.name]: v }))} />
            {f.hint && <small>{f.hint}</small>}
          </label>
        ))}
        {err && <div className="form-error" role="alert">{err}</div>}
      </form>
    </Modal>
  );
}

/**
 * Yapılandırmayla çalışan liste + oluştur/düzenle + QR sayfası.
 * cfg: {title, subtitle, addLabel, load, create(vals)->{error}, update(row,vals)->{error},
 *       toggle(row)->{error}, createFields, editFields(row), columns, canEdit(row), qr(row), search(row), noun}
 */
export default function ResourcePage({ cfg, deps = [] }) {
  const { data, loading, error, reload } = useLoad(cfg.load, deps);
  const toast = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('active');
  const [modal, setModal] = useState(null); // {type:'create'|'edit'|'qr', row}

  const rows = data || [];
  const filtered = useMemo(() => {
    const t = q.trim().toLocaleLowerCase('tr');
    return rows.filter((r) => {
      if (filter === 'active' && !r.is_active) return false;
      if (filter === 'passive' && r.is_active) return false;
      return !t || cfg.search(r).toLocaleLowerCase('tr').includes(t);
    });
  }, [rows, q, filter, cfg]);

  const counts = { active: rows.filter((r) => r.is_active).length, passive: rows.filter((r) => !r.is_active).length };

  const act = async (fn, okMsg) => {
    const { error: e } = await fn();
    if (e) return e;
    toast(okMsg, 'success'); setModal(null); reload();
    return '';
  };

  return (
    <div className="page">
      <PageHeader title={cfg.title} subtitle={cfg.subtitle}>
        <button className="btn primary" onClick={() => setModal({ type: 'create' })}><Icon name="plus" size={16} /> {cfg.addLabel}</button>
      </PageHeader>

      <div className="toolbar">
        <Tabs value={filter} onChange={setFilter} tabs={[
          { value: 'active', label: 'Aktif', badge: counts.active },
          { value: 'passive', label: 'Pasif', badge: counts.passive || '' },
          { value: 'all', label: 'Tümü' },
        ]} />
        <SearchBox value={q} onChange={setQ} placeholder={`${cfg.noun} ara…`} />
      </div>

      <div className="card table-card">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox message={error} onRetry={reload} /> : filtered.length === 0 ? (
          <Empty title={rows.length ? 'Eşleşen kayıt yok' : `Henüz ${cfg.noun.toLowerCase()} eklenmemiş`}
            text={rows.length ? 'Arama veya filtreyi değiştirin.' : cfg.emptyText} />
        ) : (
          <table className="table">
            <thead><tr>{cfg.columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Durum</th><th className="right">İşlemler</th></tr></thead>
            <tbody>
              {filtered.map((r) => {
                const editable = cfg.canEdit ? cfg.canEdit(r) : true;
                return (
                  <tr key={r.id} className={r.is_active ? '' : 'row-passive'}>
                    {cfg.columns.map((c) => <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>)}
                    <td><Chip tone={r.is_active ? 'green' : 'gray'}>{r.is_active ? 'Aktif' : 'Pasif'}</Chip></td>
                    <td className="right actions">
                      <button className="btn sm" onClick={() => setModal({ type: 'qr', row: r })}><Icon name="qr" size={14} /> QR</button>
                      {editable && <button className="btn sm" onClick={() => setModal({ type: 'edit', row: r })}><Icon name="edit" size={14} /> Düzenle</button>}
                      {editable && (
                        <button className={`btn sm ${r.is_active ? 'danger-ghost' : 'success-ghost'}`}
                          onClick={async () => { const e = await act(() => cfg.toggle(r), r.is_active ? 'Pasife alındı.' : 'Aktifleştirildi.'); if (e) toast(e, 'error'); }}>
                          <Icon name="power" size={14} /> {r.is_active ? 'Pasife al' : 'Aktifleştir'}
                        </button>
                      )}
                      {editable && cfg.remove && <button className="btn sm danger-ghost" onClick={() => setModal({ type: 'delete', row: r })}><Icon name="close" size={14} /> Sil</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {cfg.FormModal && (modal?.type === 'create' || modal?.type === 'edit') && (
        <cfg.FormModal row={modal.type === 'edit' ? modal.row : null} onClose={() => { setModal(null); reload(); }}
          onDone={(msg) => { toast(msg, 'success'); setModal(null); reload(); }} />
      )}
      {!cfg.FormModal && modal?.type === 'create' && (
        <FormModal title={cfg.addLabel} fields={cfg.createFields} submitLabel="Oluştur" onClose={() => setModal(null)}
          onSubmit={(v) => act(() => cfg.create(v), `${cfg.noun} oluşturuldu.`)} />
      )}
      {!cfg.FormModal && modal?.type === 'edit' && (
        <FormModal title={`${cfg.noun} düzenle`} fields={cfg.editFields(modal.row)} initial={modal.row} submitLabel="Kaydet"
          onClose={() => setModal(null)} onSubmit={(v) => act(() => cfg.update(modal.row, v), 'Değişiklikler kaydedildi.')} />
      )}
      {modal?.type === 'delete' && (
        <Modal title={`${cfg.noun} sil`} onClose={() => setModal(null)} width={440} footer={<>
          <button className="btn" onClick={() => setModal(null)}>Vazgeç</button>
          <button className="btn danger" onClick={async () => { const e = await act(() => cfg.remove(modal.row), 'Silindi.'); if (e) { toast(e, 'error'); setModal(null); } }}>Sil</button>
        </>}>
          <p>{cfg.removeText(modal.row)}</p>
        </Modal>
      )}
      {modal?.type === 'qr' && <QrModal {...cfg.qr(modal.row)} onClose={() => setModal(null)} />}
    </div>
  );
}
