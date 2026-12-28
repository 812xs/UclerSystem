/** Türkçe Excel uyumlu CSV (noktalı virgül ayraç, UTF-8 BOM). */
export function toCsv(rows, sep = ';') {
  const esc = (v) => {
    if (v == null) return '';
    let s = String(v);
    // CSV formül enjeksiyonuna karşı
    if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = "'" + s;
    return /[";\r\n]/.test(s) || s.includes(sep) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '﻿' + rows.map((r) => r.map(esc).join(sep)).join('\r\n');
}

export const REASON_LABELS = {
  machine_fault: 'Makina Arızası',
  material_shortage: 'Malzeme Eksikliği',
  maintenance: 'Bakım/Kesinti',
  other: 'Diğer',
};

/** mgmt_report çıktısını CSV satırlarına çevirir. */
export function reportToRows(rep, title) {
  const t = rep.totals;
  const rows = [
    [title], ['Dönem', `${rep.from} - ${rep.to}`], [],
    ['ÖZET'],
    ['Başlayan işlem', t.ops_started], ['Tamamlanan işlem', t.ops_completed],
    ['Mesai (saat)', t.overtime_hours], ['Mesai formu', t.overtime_count],
    ['İzin formu', t.leave_count], ['Durum bildirimi', t.status_count], ['Satın alma formu', t.purchase_count ?? 0], [],
    ['ÇALIŞAN BAZLI'],
    ['Ad Soyad', 'Başlayan', 'Tamamlanan', 'Mesai (saat)', 'İzin', 'Durum bildirimi', 'Satın alma'],
    ...rep.by_worker.map((w) => [w.full_name, w.ops_started, w.ops_completed, w.overtime_hours, w.leave_count, w.status_count, w.purchase_count ?? 0]),
    [], ['MAKİNA BAZLI'], ['Makina', 'Alan', 'Başlayan', 'Tamamlanan'],
    ...rep.by_machine.map((m) => [m.name, m.area || '', m.ops_started, m.ops_completed]),
    [], ['GÜNLÜK'], ['Tarih', 'Başlayan', 'Tamamlanan'],
    ...rep.by_day.map((d) => [d.date, d.started, d.completed]),
    [], ['DURUM BİLDİRİMLERİ'], ['Sebep', 'Adet'],
    ...rep.status_by_reason.map((s) => [REASON_LABELS[s.reason] || s.reason, s.count]),
  ];
  return rows;
}
