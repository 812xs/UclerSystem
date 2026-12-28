export const ROLE_LABELS = {
    founder: 'Kurucu',
    developer: 'Geliştirici',
    manager: 'Müdür',
    tech_office: 'Teknik Ofis',
    worker: 'Çalışan',
};
const RANKS = { founder: 100, developer: 100, manager: 70, tech_office: 100, worker: 10 };
export const roleLabel = (r) => ROLE_LABELS[r] || r || '';
export const roleRank = (r) => RANKS[r] ?? 0;

export const REASONS = [
    { value: 'machine_fault', label: 'Makina Arızası' },
    { value: 'material_shortage', label: 'Malzeme Eksikliği' },
    { value: 'maintenance', label: 'Bakım/Kesinti' },
    { value: 'other', label: 'Diğer...' },
];
export const reasonLabel = (v) => REASONS.find((r) => r.value === v)?.label || v;

export const STATUS_LABELS = {
    pending: 'Beklemede',
    approved: 'Onaylandı',
    rejected: 'Reddedildi',
    open: 'Açık',
    resolved: 'Çözüldü',
    in_progress: 'Devam ediyor',
    completed: 'Tamamlandı',
};
export const statusLabel = (s) => STATUS_LABELS[s] || s;
export const statusTone = (s) =>
    ({ pending: 'warning', approved: 'success', rejected: 'danger', open: 'warning', resolved: 'success', in_progress: 'primary', completed: 'success' }[s] || 'neutral');

export const FORM_TYPE_LABELS = { overtime: 'Mesai Formu', leave: 'İzin Formu', status: 'Durum Bildirimi', purchase: 'Satın Alma Formu' };

const pad = (n) => String(n).padStart(2, '0');
export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** Date → 'YYYY-MM-DD' (yerel saat) */
export const toIsoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** 'YYYY-MM-DD' → Date (yerel) */
export function fromIsoDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
/** '2026-12-21' → '21 Aralık 2026' */
export function formatDate(s) {
    const d = s instanceof Date ? s : fromIsoDate(s);
    return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
}
export const formatTime = (h, m) => `${pad(h)}:${pad(m)}`;

/** ISO zaman damgası → '21 Aralık 14:05' */
export function formatDateTime(ts) {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Geçen süre: '5 dk', '2 sa 10 dk', '3 gün' */
export function timeAgo(ts, now = Date.now()) {
    const diff = Math.max(0, Math.floor((now - new Date(ts).getTime()) / 60000));
    if (diff < 1) return 'Az önce';
    if (diff < 60) return `${diff} dk önce`;
    if (diff < 1440) return `${Math.floor(diff / 60)} sa önce`;
    return `${Math.floor(diff / 1440)} gün önce`;
}

export function greeting(date = new Date()) {
    const h = date.getHours();
    if (h < 6) return 'İyi geceler';
    if (h < 12) return 'Günaydın';
    if (h < 18) return 'İyi günler';
    return 'İyi akşamlar';
}

export const firstName = (full) => String(full || '').trim().split(/\s+/)[0] || '';

/** Mobil yönetim paneli: Müdür, Kurucu, Geliştirici (Teknik Ofis yalnızca masaüstünden). */
export const canUseMobilePanel = (role) => ['founder', 'developer', 'manager'].includes(role);
/** Atanabilecek roller: tam yetkililer (100) hepsini, diğerleri yalnızca kendinden düşükleri. */
export const assignableRoles = (myRole) => ['founder', 'developer', 'tech_office', 'manager', 'worker']
    .filter((r) => roleRank(myRole) >= 100 || roleRank(r) < roleRank(myRole));
export const canEditUser = (me, target) =>
    !!me && (target.id === me.id || roleRank(me.role) >= 100 || roleRank(target.role) < roleRank(me.role));
