export const ROLE_LABELS = {
  founder: 'Kurucu',
  developer: 'Geliştirici',
  manager: 'Müdür',
  tech_office: 'Teknik Ofis',
  worker: 'Çalışan',
};
export const ROLE_RANK = { founder: 100, developer: 90, manager: 70, tech_office: 50, worker: 10 };

export const rank = (role) => ROLE_RANK[role] ?? 0;
export const roleLabel = (role) => ROLE_LABELS[role] || role;
/** Masaüstü paneline girebilir mi (Kurucu/Müdür/Geliştirici/Teknik Ofis). */
export const canUseDesktop = (role) => rank(role) >= 50;
/** Yetkili Yönetimi yalnızca rütbe >= 70. */
export const canManageStaff = (role) => rank(role) >= 70;
/** Kullanıcının atayabileceği roller: yalnızca kendinden düşük rütbeliler. */
export function assignableRoles(myRole, { includeWorker = true } = {}) {
  return Object.keys(ROLE_RANK)
    .filter((r) => rank(r) < rank(myRole) && (includeWorker || r !== 'worker'))
    .sort((a, b) => rank(b) - rank(a));
}
/** Hedef kullanıcı düzenlenebilir mi (kendinden düşük rütbe ve kendisi değil). */
export const canEditUser = (me, target) => !!me && target.id !== me.id && rank(target.role) < rank(me.role);
