import React, { useMemo, useState } from 'react';
import { ErrorBox, Loading, PageHeader, StatCard, Empty } from '../components/ui';
import Icon from '../components/Icon';
import { DayBars, ReasonDonut } from '../components/Charts';
import { useToast } from '../components/Toast';
import { rpcAuth } from '../lib/api';
import { useLoad } from '../lib/useLoad';
import { addDays, addMonths, fmtDate, fmtMonth, fmtShort, monthRange, weekRange } from '../lib/dates';
import { REASON_LABELS, reportToRows, toCsv } from '../lib/csv';
import { roleLabel } from '../lib/roles';
import { saveFile } from '../lib/device';

/** mode: 'week' | 'month' */
export default function ReportsPage({ mode }) {
  const isWeek = mode === 'week';
  const [anchor, setAnchor] = useState(() => new Date());
  const toast = useToast();

  const range = useMemo(() => (isWeek ? weekRange(anchor) : monthRange(anchor.getFullYear(), anchor.getMonth())), [anchor, isWeek]);
  const { data, loading, error, reload } = useLoad(
    () => rpcAuth('mgmt_report', { p_from: range.from, p_to: range.to }), [range.from, range.to]);

  const step = (n) => setAnchor((a) => (isWeek ? addDays(a, 7 * n) : addMonths(a, n)));
  const label = isWeek ? `${fmtDate(range.from)} – ${fmtDate(range.to)}` : fmtMonth(range.fromDate);
  const title = isWeek ? 'Haftalık Rapor' : 'Aylık Rapor';
  const isCurrent = isWeek ? weekRange(new Date()).from === range.from : monthRange(new Date().getFullYear(), new Date().getMonth()).from === range.from;

  const exportCsv = async () => {
    const csv = toCsv(reportToRows(data, `Üçler Makina ${title} (${label})`));
    const r = await saveFile({ defaultName: `ucler-${mode}-${range.from}.csv`, text: csv, mime: 'text/csv;charset=utf-8',
      filters: [{ name: 'CSV (Excel)', extensions: ['csv'] }] });
    if (r?.ok) toast('CSV dosyası kaydedildi.', 'success');
  };

  const t = data?.totals;
  const reasons = data?.status_by_reason || [];

  return (
    <div className="page report">
      <PageHeader title={isWeek ? 'Haftalık Raporlar' : 'Aylık Raporlar'}
        subtitle={isWeek ? 'Pazartesi–Pazar haftalık özet.' : 'Ayın ilk–son günü arası özet.'}>
        <button className="btn" onClick={() => window.print()} disabled={!data}><Icon name="print" size={15} /> Yazdır</button>
        <button className="btn primary" onClick={exportCsv} disabled={!data}><Icon name="download" size={15} /> CSV dışa aktar</button>
      </PageHeader>

      <div className="period no-print">
        <button className="icon-btn bordered" onClick={() => step(-1)} aria-label="Önceki dönem"><Icon name="left" size={18} /></button>
        <div className="period-label"><Icon name="calendar" size={16} /><b>{label}</b></div>
        <button className="icon-btn bordered" onClick={() => step(1)} aria-label="Sonraki dönem"><Icon name="right" size={18} /></button>
        {!isCurrent && <button className="btn sm" onClick={() => setAnchor(new Date())}>{isWeek ? 'Bu hafta' : 'Bu ay'}</button>}
      </div>
      <div className="print-title">Üçler Makina — {title}: {label}</div>

      {loading && !data ? <Loading /> : error && !data ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <div className="stat-grid">
            <StatCard icon="factory" tone="blue" label="Başlayan işlem" value={t.ops_started} />
            <StatCard icon="check" tone="green" label="Tamamlanan işlem" value={t.ops_completed} />
            <StatCard icon="clock" tone="amber" label="Mesai (saat)" value={t.overtime_hours} hint={`${t.overtime_count} form`} />
            <StatCard icon="calendar" tone="purple" label="İzin formu" value={t.leave_count} />
            <StatCard icon="alert" tone="red" label="Durum bildirimi" value={t.status_count} />
            <StatCard icon="cart" tone="blue" label="Satın alma formu" value={t.purchase_count} />
          </div>

          <div className="grid-2">
            <section className="card">
              <div className="card-head"><h3>Günlük üretim</h3></div>
              <DayBars labels={data.by_day.map((d) => fmtShort(d.date))} started={data.by_day.map((d) => d.started)} completed={data.by_day.map((d) => d.completed)} />
            </section>
            <section className="card">
              <div className="card-head"><h3>Durum bildirimi sebepleri</h3></div>
              {reasons.length === 0 ? <Empty icon="check" title="Bildirim yok" /> :
                <ReasonDonut labels={reasons.map((r) => REASON_LABELS[r.reason] || r.reason)} values={reasons.map((r) => r.count)} />}
            </section>
          </div>

          <section className="card table-card">
            <div className="card-head pad"><h3>Çalışan bazlı</h3></div>
            {data.by_worker.length === 0 ? <Empty title="Kayıt yok" /> : (
              <table className="table"><thead><tr><th>Ad Soyad</th><th>Rol</th><th className="num">Başlayan</th><th className="num">Tamamlanan</th><th className="num">Mesai (sa)</th><th className="num">İzin</th><th className="num">Durum</th><th className="num">Satın alma</th></tr></thead>
                <tbody>{data.by_worker.map((w) => (
                  <tr key={w.user_id}><td><b>{w.full_name}</b></td><td>{roleLabel(w.role)}</td><td className="num">{w.ops_started}</td><td className="num">{w.ops_completed}</td>
                    <td className="num">{w.overtime_hours}</td><td className="num">{w.leave_count}</td><td className="num">{w.status_count}</td><td className="num">{w.purchase_count}</td></tr>
                ))}</tbody></table>
            )}
          </section>

          <section className="card table-card">
            <div className="card-head pad"><h3>Makina bazlı</h3></div>
            {data.by_machine.length === 0 ? <Empty title="Bu dönemde makina hareketi yok" /> : (
              <table className="table"><thead><tr><th>Makina</th><th>Alan</th><th className="num">Başlayan</th><th className="num">Tamamlanan</th></tr></thead>
                <tbody>{data.by_machine.map((m) => (
                  <tr key={m.machine_id}><td><b>{m.name}</b></td><td>{m.area || '—'}</td><td className="num">{m.ops_started}</td><td className="num">{m.ops_completed}</td></tr>
                ))}</tbody></table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
