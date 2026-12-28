import React, { useMemo, useState } from 'react';
import { Chip, Empty, ErrorBox, Loading, PageHeader, SearchBox, Tabs } from '../components/ui';
import Modal from '../components/Modal';
import PartImagesModal from '../components/PartImagesModal';
import Icon from '../components/Icon';
import { rpcAuth } from '../lib/api';
import { useLoad } from '../lib/useLoad';
import { fmtDateTime, fmtDuration, sinceMinutes } from '../lib/dates';

const ACTION = { start: ['Başladı', 'blue'], continue: ['Devam etti', 'amber'], complete: ['Tamamladı', 'green'] };

function RouteModal({ part, onClose }) {
  const { data, loading, error } = useLoad(() => rpcAuth('mgmt_part_route', { p_part_id: part.part_id }), [part.part_id]);
  return (
    <Modal title={`Parça rotası — ${part.part_name}`} onClose={onClose} width={560}>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : data.length === 0 ? <Empty title="Kayıt yok" /> : (
        <ol className="timeline">
          {data.map((r) => {
            const [label, tone] = ACTION[r.action] || [r.action, 'gray'];
            return (
              <li key={r.id}>
                <span className={`dot ${tone}`} />
                <div><b>{r.worker_name}</b> • {r.machine_name}<small>{fmtDateTime(r.created_at)}</small></div>
                <Chip tone={tone}>{label}</Chip>
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
}

export default function ProductionPage() {
  const [tab, setTab] = useState('active');
  const [q, setQ] = useState('');
  const [route, setRoute] = useState(null);
  const active = useLoad(() => rpcAuth('mgmt_active_operations'), [], 15000);
  const done = useLoad(() => rpcAuth('mgmt_completed_operations', { p_limit: 300 }), [tab], tab === 'done' ? 60000 : 0);
  const [images, setImages] = useState(null);
  // Hangi parçanın resmi var: parça listesindeki file_count.
  const parts = useLoad(() => rpcAuth('mgmt_list_parts'), [], 60000);
  const withImages = useMemo(() => new Set((parts.data || []).filter((p) => p.file_count > 0).map((p) => p.id)), [parts.data]);
  const cur = tab === 'active' ? active : done;

  const rows = useMemo(() => {
    const t = q.trim().toLocaleLowerCase('tr');
    return (cur.data || []).filter((r) => !t || `${r.part_name} ${r.drawing_number} ${r.worker_name} ${r.machine_name}`.toLocaleLowerCase('tr').includes(t));
  }, [cur.data, q]);

  return (
    <div className="page">
      <PageHeader title="Üretim Takibi" subtitle={tab === 'active' ? 'Aktif işler 15 saniyede bir otomatik yenilenir.' : 'Tamamlanan üretimlerin geçmişi.'}>
        <span className="live"><span className="pulse" /> Canlı</span>
        <button className="btn" onClick={() => { cur.reload(); parts.reload(); }}><Icon name="refresh" size={15} /> Yenile</button>
      </PageHeader>
      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: 'active', label: 'Aktif İşler', badge: active.data?.length || '' },
          { value: 'done', label: 'Geçmiş Üretimler' },
        ]} />
        <SearchBox value={q} onChange={setQ} placeholder="Parça, çalışan veya makina ara…" />
      </div>
      <div className="card table-card">
        {cur.loading && !cur.data ? <Loading /> : cur.error && !cur.data ? <ErrorBox message={cur.error} onRetry={cur.reload} /> :
          rows.length === 0 ? <Empty icon="factory" title={tab === 'active' ? 'Şu an aktif iş yok' : 'Tamamlanan üretim yok'}
            text="Çalışanlar parça QR kodunu okutarak işe başladığında burada görünür." /> : (
          <table className="table">
            <thead><tr><th>Parça</th><th>Çalışan</th><th>Makina</th>
              {tab === 'active' ? <><th>Başlangıç</th><th>Süre</th><th>Durum</th></> : <><th>Başlangıç</th><th>Bitiş</th><th>Süre</th></>}
              <th className="right">İşlemler</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.part_name}</b><small className="sub">{r.drawing_number}</small></td>
                  <td>{r.worker_name}</td>
                  <td>{r.machine_name}{r.machine_area ? <small className="sub">{r.machine_area}</small> : null}</td>
                  {tab === 'active' ? <>
                    <td>{fmtDateTime(r.started_at)}</td>
                    <td>{fmtDuration(sinceMinutes(r.started_at))}</td>
                    <td><Chip tone={r.last_action === 'continue' ? 'amber' : 'blue'}>{r.last_action === 'continue' ? 'Devam ediyor' : 'Başladı'}</Chip></td>
                  </> : <>
                    <td>{fmtDateTime(r.started_at)}</td><td>{fmtDateTime(r.completed_at)}</td><td>{fmtDuration(r.duration_minutes)}</td>
                  </>}
                  <td className="right actions">
                    {withImages.has(r.part_id) && <button className="btn sm" onClick={() => setImages(r)}><Icon name="image" size={14} /> Resim</button>}
                    <button className="btn sm" onClick={() => setRoute(r)}><Icon name="route" size={14} /> Rota</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {images && <PartImagesModal partId={images.part_id} title={images.part_name} onClose={() => setImages(null)} />}
      {route && <RouteModal part={route} onClose={() => setRoute(null)} />}
    </div>
  );
}
