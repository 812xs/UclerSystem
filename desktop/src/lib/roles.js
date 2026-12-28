export const ROLE_LABELS = {
  founder: 'Kurucu',
  developer: 'Geliştirici',
  manager: 'Müdür',
  tech_office: 'Teknik Ofis',
  worker: 'Çalışan',
};
export const ROLE_RANK = { founder: 100, developer: 100, manager: 70, tech_office: 100, worker: 10 };

export const rank = (role) => ROLE_RANK[role] ?? 0;
export const roleLabel = (role) => ROLE_LABELS[role] || role;
/** Kurucu, Geliştirici ve Teknik Ofis: eşit, tam yetki. */
const outranks = (me, other) => rank(me) >= 100 || rank(other) < rank(me);
/** Masaüstü paneline girebilir mi (Kurucu/Müdür/Geliştirici/Teknik Ofis). */
export const canUseDesktop = (role) => rank(role) >= 50;
/** Yetkili Yönetimi yalnızca rütbe >= 70. */
export const canManageStaff = (role) => rank(role) >= 70;
/** Kullanıcının atayabileceği roller: tam yetkililer hepsini, diğerleri kendinden düşükleri. */
export function assignableRoles(myRole, { includeWorker = true } = {}) {
  return Object.keys(ROLE_RANK)
    .filter((r) => outranks(myRole, r) && (includeWorker || r !== 'worker'))
    .sort((a, b) => rank(b) - rank(a));
}
/** Kişi kendi hesabını da, yönetebildiği hesapları da düzenleyebilir/silebilir. */
export const canEditUser = (me, target) => !!me && (target.id === me.id || outranks(me.role, target.role));
