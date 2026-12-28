import React, { useMemo, useState } from 'react';
import { Chip, Empty, ErrorBox, Loading, PageHeader, SearchBox, StatusChip, Tabs } from '../components/ui';
import Modal from '../components/Modal';
import Icon from '../components/Icon';
import { useToast } from '../components/Toast';
import { rpcAuth } from '../lib/api';
import { useLoad } from '../lib/useLoad';
import { fmtDate, fmtDateTime } from '../lib/dates';
import { REASON_LABELS } from '../lib/csv';
import { usePending } from '../store/pending';

const TYPES = [
  { value: 'overtime', label: 'Mesai Formları' },
  { value: 'leave', label: 'İzin Formları' },
  { value: 'status', label: 'Durum Bildirimleri' },
  { value: 'purchase', label: 'Satın Alma Formları' },
];
const REASON_TONE = { machine_fault: 'red', material_shortage: 'amber', maintenance: 'blue', other: 'gray' };

function ReviewModal({ type, row, onClose, onDone }) {
  const [note, setNote] = useState(row.review_note || '');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const isStatus = type === 'status';
  const decide = async (decision) => {
    setBusy(true);
    const { error } = await rpcAuth('mgmt_review_form', { p_type: type, p_id: row.id, p_decision: decision, p_note: isStatus ? null : note || null });
    setBusy(false);
    if (error) { toast(error, 'error'); return; }
    toast('Form güncellendi.', 'success'); onDone();
  };
  return (
    <Modal title="Formu incele" onClose={onClose} width={520} footer={isStatus ? (
      row.status === 'open'
        ? <button className="btn primary" disabled={busy} onClick={() => decide('resolved')}><Icon name="check" size={16} /> Çözüldü olarak işaretle</button>
        : <button className="btn" disabled={busy} onClick={() => decide('open')}>Yeniden aç</button>
    ) : (
      <>
        <button className="btn danger" disabled={busy} onClick={() => decide('rejected')}>Reddet</button>
        <button className="btn success" disabled={busy} onClick={() => decide('approved')}><Icon name="check" size={16} /> Onayla</button>
      </>
    )}>
      <dl className="detail">
        <dt>Çalışan</dt><dd>{row.user_name}</dd>
        {type !== 'purchase' && <><dt>Bölüm</dt><dd>{row.department}</dd></>}
        {type === 'purchase' && <><dt>Ürün adı</dt><dd>{row.product_name}</dd><dt>Adet</dt><dd>{row.quantity}</dd><dt>Neden gerekli</dt><dd>{row.reason}</dd></>}
        {type === 'overtime' && <><dt>Tarih</dt><dd>{fmtDate(row.date)}</dd><dt>Saat</dt><dd>{row.start_time} – {row.end_time} ({row.hours} saat)</dd></>}
        {type === 'leave' && <><dt>İzin tarihi</dt><dd>{fmtDate(row.date)}</dd><dt>Neden</dt><dd>{row.reason}</dd></>}
        {isStatus && <><dt>Sebep</dt><dd><Chip tone={REASON_TONE[row.reason]}>{REASON_LABELS[row.reason] || row.reason}</Chip></dd><dt>Açıklama</dt><dd>{row.description || '—'}</dd></>}
        <dt>Gönderim</dt><dd>{fmtDateTime(row.created_at)}</dd>
        <dt>Durum</dt><dd><StatusChip status={row.status} /></dd>
      </dl>
      {!isStatus && (
        <label className="field"><span>Not <i>(opsiyonel)</i></span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Çalışana görünecek değerlendirme notu" /></label>
      )}
    </Modal>
  );
}

export default function FormsPage() {
  const [type, setType] = useState('overtime');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const counts = usePending();
  const { data, loading, error, reload } = useLoad(
    () => rpcAuth('mgmt_list_forms', { p_type: type, p_status: status || null, p_limit: 500 }), [type, status], 15000);
  // Yeni form gelince liste anında yenilensin.
  const sig = `${counts.total}|${counts.latest}`;
  const first = React.useRef(true);
  React.useEffect(() => { if (first.current) { first.current = false; return; } reload(); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  const statusOpts = type === 'status'
    ? [['', 'Tümü'], ['open', 'Açık'], ['resolved', 'Çözüldü']]
    : [['', 'Tümü'], ['pending', 'Beklemede'], ['approved', 'Onaylandı'], ['rejected', 'Reddedildi']];

  const rows = useMemo(() => {
    const t = q.trim().toLocaleLowerCase('tr');
    return (data || []).filter((r) => !t || `${r.user_name} ${r.department || ''} ${r.product_name || ''} ${r.reason || ''} ${r.description || ''}`.toLocaleLowerCase('tr').includes(t));
  }, [data, q]);

  const switchType = (v) => { setType(v); setStatus(''); setQ(''); };

  return (
    <div className="page">
      <PageHeader title="Form Yönetimi" subtitle="Çalışanların gönderdiği mesai, izin, satın alma formlarını ve durum bildirimlerini inceleyin.">
        <button className="btn" onClick={reload}><Icon name="refresh" size={15} /> Yenile</button>
      </PageHeader>
      <div className="toolbar">
        <Tabs value={type} onChange={switchType} tabs={TYPES.map((t) => ({ ...t, badge: counts[t.value] || 0 }))} />
        <div className="toolbar-right">
          <select className="input sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Durum filtresi">
            {statusOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <SearchBox value={q} onChange={setQ} placeholder="Çalışan, bölüm veya ürün ara…" />
        </div>
      </div>
      <div className="card table-card">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox message={error} onRetry={reload} /> : rows.length === 0 ? (
          <Empty icon="file" title="Form bulunamadı" text="Seçili filtrelerle eşleşen kayıt yok." />
        ) : (
          <table className="table">
            <thead><tr>
              <th>Çalışan</th>{type !== 'purchase' && <th>Bölüm</th>}
              {type === 'purchase' && <><th>Ürün adı</th><th>Adet</th><th>Neden gerekli</th></>}
              {type === 'overtime' && <><th>Tarih</th><th>Saat</th><th>Süre</th></>}
              {type === 'leave' && <><th>İzin tarihi</th><th>Neden</th></>}
              {type === 'status' && <><th>Sebep</th><th>Açıklama</th></>}
              <th>Gönderim</th><th>Durum</th><th className="right">İşlem</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.user_name}</b></td>{type !== 'purchase' && <td>{r.department}</td>}
                  {type === 'purchase' && <><td>{r.product_name}</td><td>{r.quantity}</td><td className="clip">{r.reason}</td></>}
                  {type === 'overtime' && <><td>{fmtDate(r.date)}</td><td>{r.start_time} – {r.end_time}</td><td>{r.hours} sa</td></>}
                  {type === 'leave' && <><td>{fmtDate(r.date)}</td><td className="clip">{r.reason}</td></>}
                  {type === 'status' && <><td><Chip tone={REASON_TONE[r.reason]}>{REASON_LABELS[r.reason] || r.reason}</Chip></td><td className="clip">{r.description || '—'}</td></>}
                  <td>{fmtDateTime(r.created_at)}</td>
                  <td><StatusChip status={r.status} /></td>
                  <td className="right"><button className="btn sm" onClick={() => setSel(r)}>İncele</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {sel && <ReviewModal type={type} row={sel} onClose={() => setSel(null)} onDone={() => { setSel(null); reload(); }} />}
    </div>
  );
}
