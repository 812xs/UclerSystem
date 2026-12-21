const pad = (n) => String(n).padStart(2, '0');
/** Yerel tarihi YYYY-MM-DD yapar (UTC kaymasız). */
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Verilen günü içeren haftanın Pazartesi–Pazar aralığı. */
export function weekRange(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7; // Pazartesi = 0
  const from = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  return { from: iso(from), to: iso(to), fromDate: from, toDate: to };
}
/** Ayın ilk–son günü (month: 0-11). */
export function monthRange(year, month) {
  const from = new Date(year, month, 1);
  const to = new Date(year, month + 1, 0);
  return { from: iso(from), to: iso(to), fromDate: from, toDate: to };
}
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const TR = 'tr-TR';
export const fmtDate = (v) => (v ? new Date(String(v).length === 10 ? v + 'T00:00:00' : v).toLocaleDateString(TR) : '—');
export const fmtDateTime = (v) =>
  v ? new Date(v).toLocaleString(TR, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
export const fmtTime = (v) => (v ? new Date(v).toLocaleTimeString(TR, { hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtMonth = (d) => d.toLocaleDateString(TR, { month: 'long', year: 'numeric' });
export const fmtShort = (v) => new Date(v + 'T00:00:00').toLocaleDateString(TR, { day: '2-digit', month: 'short' });
export function fmtDuration(min) {
  if (min == null) return '—';
  const m = Math.round(min);
  if (m < 60) return `${m} dk`;
  return `${Math.floor(m / 60)} sa ${m % 60} dk`;
}
export function sinceMinutes(ts) {
  return Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 60000));
}
