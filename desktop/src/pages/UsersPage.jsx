import React, { useMemo } from 'react';
import ResourcePage from '../components/ResourcePage';
import { Chip } from '../components/ui';
import { rpcAuth } from '../lib/api';
import { useAuth } from '../store/auth';
import { assignableRoles, canEditUser, roleLabel } from '../lib/roles';
import { fmtDate } from '../lib/dates';

const toneOf = { founder: 'purple', developer: 'purple', manager: 'blue', tech_office: 'cyan', worker: 'gray' };

/** scope: 'worker' (Çalışan Yönetimi) | 'staff' (Yetkili Yönetimi) */
export default function UsersPage({ scope }) {
  const me = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const signIn = useAuth((s) => s.signIn);
  const signOut = useAuth((s) => s.signOut);
  const isStaff = scope === 'staff';

  const cfg = useMemo(() => {
    const roles = isStaff ? assignableRoles(me.role, { includeWorker: false }) : ['worker'];
    const roleField = (extra = {}) => ({
      name: 'role', label: 'Rol', type: 'select', required: true, default: roles[0], disabled: !isStaff,
      options: roles.map((r) => ({ value: r, label: roleLabel(r) })), ...extra,
    });
    const nameF = { name: 'full_name', label: 'Ad Soyad', required: true };
    // Kendi hesabında oturumu kapatan bir işlem yapıldıysa çıkışa dön.
    const self = async (row, call, ends, name) => {
      const res = await call;
      if (!res.error && row.id === me.id) {
        if (ends) signOut(true); else if (name) signIn({ ...me, full_name: name }, token);
      }
      return res;
    };
    return {
      title: isStaff ? 'Yetkili Yönetimi' : 'Çalışan Yönetimi',
      subtitle: isStaff
        ? 'Kurucu, Müdür, Geliştirici ve Teknik Ofis hesapları. Kendi hesabınızı da düzenleyebilirsiniz.'
        : 'Çalışan hesaplarını oluşturun. Her hesaba silinmeyen, değişmeyen bir kişisel QR kod atanır.',
      addLabel: isStaff ? 'Yetkili Oluştur' : 'Çalışan Oluştur', noun: isStaff ? 'Yetkili' : 'Çalışan',
      emptyText: 'İlk hesabı oluşturun.',
      load: () => rpcAuth('mgmt_list_users', { p_scope: scope }),
      create: (v) => rpcAuth('mgmt_create_user', {
        p_full_name: v.full_name, p_password: v.password, p_role: isStaff ? v.role : 'worker',
      }),
      update: (r, v) => self(r, rpcAuth('mgmt_update_user', {
        p_user_id: r.id, p_full_name: v.full_name, p_role: isStaff ? v.role : r.role, p_is_active: r.is_active,
        p_new_password: v.password || null,
      }), !!v.password || (isStaff && v.role !== r.role), v.full_name.trim()),
      toggle: (r) => self(r, rpcAuth('mgmt_update_user', {
        p_user_id: r.id, p_full_name: r.full_name, p_role: r.role, p_is_active: !r.is_active, p_new_password: null,
      }), r.is_active),
      remove: (r) => self(r, rpcAuth('mgmt_delete_user', { p_user_id: r.id }), true),
      removeText: (r) => `${r.full_name} hesabı silinsin mi? Tüm oturumları ve yetkili cihazları hemen kapanır; bu işlem geri alınamaz.${r.id === me.id ? ' Bu SİZİN hesabınız: uygulamadan çıkış yapılacak.' : ''}`,
      createFields: [
        nameF,
        { name: 'password', label: 'Şifre', type: 'password', required: true, hint: 'En az 6 karakter. Giriş yalnızca şifreyle yapıldığı için her kullanıcının şifresi benzersiz olmalı.' },
        roleField(),
      ],
      editFields: (row) => [
        nameF,
        { name: 'password', label: 'Yeni Şifre', type: 'password', placeholder: 'Değiştirmek için doldurun', hint: 'Boş bırakırsanız şifre değişmez.' },
        roleField({ default: row.role, disabled: !isStaff, options: [...new Set([...roles, row.role])].map((r) => ({ value: r, label: roleLabel(r) })) }),
      ],
      columns: [
        { key: 'full_name', label: 'Ad Soyad', render: (r) => <b>{r.full_name}</b> },
        { key: 'role', label: 'Rol', render: (r) => <Chip tone={toneOf[r.role]}>{roleLabel(r.role)}</Chip> },
        { key: 'created_at', label: 'Oluşturma', render: (r) => fmtDate(r.created_at) },
      ],
      canEdit: (r) => canEditUser(me, r),
      search: (r) => `${r.full_name} ${roleLabel(r.role)}`,
      qr: (r) => ({ title: r.full_name, subtitle: `${roleLabel(r.role)}`, value: r.qr_value }),
    };
  }, [scope, me, isStaff, token, signIn, signOut]);

  return <ResourcePage cfg={cfg} deps={[scope]} key={scope} />;
}
