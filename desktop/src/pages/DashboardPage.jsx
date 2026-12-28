import React from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorBox, Loading, PageHeader, StatCard, StatusChip } from '../components/ui';
import Icon from '../components/Icon';
import { DayBars } from '../components/Charts';
import { rpcAuth } from '../lib/api';
import { useLoad } from '../lib/useLoad';
import { fmtDateTime, fmtShort } from '../lib/dates';
import { REASON_LABELS } from '../lib/csv';
import { useAuth } from '../store/auth';

const ACTION = { start: ['başladı', 'blue'], continue: ['devam etti', 'amber'], complete: ['tamamladı', 'green'] };

export default function DashboardPage() {
  const me = useAuth((s) => s.user);
  const { data, loading, error, reload } = useLoad(() => rpcAuth('mgmt_dashboard'), [], 30000);
  if (loading && !data) return <div className="page"><Loading /></div>;
  if (error && !data) return <div className="page"><ErrorBox message={error} onRetry={reload} /></div>;
  const c = data.counts;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';

  return (
    <div className="page">
      <PageHeader title={`${greet}, ${me.full_name.split(' ')[0]}`} subtitle="Üretimin ve bekleyen işlerin anlık özeti.">
        <button className="btn" onClick={reload}><Icon name="refresh" size={15} /> Yenile</button>
      </PageHeader>

      <div className="stat-grid">
        <StatCard icon="factory" tone="blue" label="Aktif üretim" value={c.active_operations} hint={`Bugün tamamlanan: ${c.completed_today}`} />
        <StatCard icon="users" tone="cyan" label="Çalışan" value={c.workers} hint={`${c.staff} yetkili`} />
        <StatCard icon="cog" tone="purple" label="Makina" value={c.machines} />
        <StatCard icon="box" tone="green" label="Parça" value={c.parts} />
        <StatCard icon="clock" tone="amber" label="Bekleyen mesai" value={c.pending_overtime} />
        <StatCard icon="calendar" tone="amber" label="Bekleyen izin" value={c.pending_leave} />
        <StatCard icon="alert" tone="red" label="Açık durum bildirimi" value={c.open_status} />
        <StatCard icon="cart" tone="blue" label="Bekleyen satın alma" value={c.pending_purchase} />
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h3>Son 7 gün üretim</h3></div>
          <DayBars labels={data.last_7_days.map((d) => fmtShort(d.date))}
            started={data.last_7_days.map((d) => d.started)} completed={data.last_7_days.map((d) => d.completed)} />
        </section>
        <section className="card">
          <div className="card-head"><h3>Açık durum bildirimleri</h3><Link to="/formlar" className="link">Tümü</Link></div>
          {data.open_status_reports.length === 0 ? <Empty icon="check" title="Açık bildirim yok" text="Tüm bildirimler çözülmüş." /> : (
            <ul className="list">
              {data.open_status_reports.map((s) => (
                <li key={s.id}>
                  <div className="dot red" />
                  <div><b>{REASON_LABELS[s.reason] || s.reason}</b><small>{s.user_name} • {s.department}</small></div>
                  <span className="muted">{fmtDateTime(s.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-head"><h3>Son hareketler</h3><Link to="/uretim" className="link">Üretim takibi</Link></div>
        {data.recent_activity.length === 0 ? <Empty title="Henüz hareket yok" text="Çalışanlar parça QR'ı okuttukça burada görünür." /> : (
          <ul className="list">
            {data.recent_activity.map((a, i) => {
              const [verb, tone] = ACTION[a.action] || [a.action, 'gray'];
              return (
                <li key={i}>
                  <div className={`dot ${tone}`} />
                  <div><b>{a.worker_name}</b> <span>{a.part_name}</span> parçasında <b>{verb}</b><small>{a.machine_name}</small></div>
                  <span className="muted">{fmtDateTime(a.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
