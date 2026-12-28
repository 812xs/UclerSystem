import React, { useCallback, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Avatar, Button, Card, Chip, ConfirmModal, EmptyState, ErrorBanner, Field, Screen, Sheet, FadeIn } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { useLoad } from '../../hooks';
import { createUser, deleteUser, listUsers, updateUser } from '../../services/api';
import useAuthStore from '../../store/authStore';
import { colors, font } from '../../theme';
import { assignableRoles, canEditUser, roleLabel, roleRank } from '../../utils/format';
import { Segments } from './common';

export default function StaffScreen() {
    const me = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);
    const setUser = useAuthStore((s) => s.setUser);
    const [removing, setRemoving] = useState(null);
    const [scope, setScope] = useState('worker');
    const [form, setForm] = useState(null); // {id?, fullName, role, isActive, password}
    const [error2, setError2] = useState('');
    const [saving, setSaving] = useState(false);
    const loader = useCallback(async () => {
        const res = await listUsers(scope);
        return res.error ? res : { data: { scope, rows: res.data } };
    }, [scope]);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);
    const rows = data?.scope === scope ? data.rows : null;
    const roles = assignableRoles(me?.role).filter((r) => (scope === 'worker' ? r === 'worker' : r !== 'worker'));

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const save = async () => {
        if (!form.fullName.trim()) return setError2('Ad soyad boş olamaz.');
        if (!form.id && form.password.length < 6) return setError2('Şifre en az 6 karakter olmalı.');
        setSaving(true);
        setError2('');
        const res = form.id
            ? await updateUser({ id: form.id, fullName: form.fullName.trim(), role: form.role, isActive: form.isActive, newPassword: form.password })
            : await createUser({ fullName: form.fullName.trim(), password: form.password, role: form.role });
        setSaving(false);
        if (res.error) return setError2(res.error);
        showToast(form.id ? 'Güncellendi.' : 'Kullanıcı eklendi.');
        // Kendi şifre/rol/aktiflik değişikliği oturumu kapatır.
        if (form.id === me.id && (form.password || !form.isActive || form.role !== me.role)) return signOut(false);
        if (form.id === me.id) setUser({ ...me, full_name: form.fullName.trim() });
        setForm(null);
        reload();
        return undefined;
    };

    const remove = async () => {
        const res = await deleteUser(removing.id);
        const self = removing.id === me.id;
        setRemoving(null);
        if (res.error) return showToast(res.error, 'error');
        if (self) return signOut(false);
        showToast('Hesap silindi.');
        reload();
        return undefined;
    };

    return (
        <Screen ready={!loading} refreshing={refreshing} onRefresh={refresh}>
            {roleRank(me?.role) >= 70 ? <Segments options={[['worker', 'Çalışanlar'], ['staff', 'Yetkililer']]} value={scope} onChange={setScope} /> : null}
            {roles.length ? (
                <Button title={scope === 'worker' ? 'Çalışan Ekle' : 'Yetkili Ekle'} icon="plus" style={{ marginBottom: 14 }}
                    onPress={() => { setError2(''); setForm({ fullName: '', role: roles[0], isActive: true, password: '' }); }} />
            ) : null}
            <ErrorBanner message={error} onRetry={reload} />
            {!rows ? null : (
                <FadeIn key={scope}>
                    {rows.length === 0 ? <EmptyState icon="user" title="Kayıt yok" /> : rows.map((u) => (
                <Card key={u.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}
                    onPress={canEditUser(me, u) ? () => { setError2(''); setForm({ id: u.id, fullName: u.full_name, role: u.role, isActive: u.is_active, password: '' }); } : undefined}>
                    <Avatar name={u.full_name} size={42} />
                    <View style={{ flex: 1 }}>
                        <Text style={font.h3}>{u.full_name}</Text>
                        <Text style={font.small}>{roleLabel(u.role)}</Text>
                    </View>
                    <Chip label={u.is_active ? 'Aktif' : 'Pasif'} tone={u.is_active ? 'success' : 'neutral'} />
                </Card>
            ))}
                </FadeIn>
            )}
            <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? 'Kullanıcıyı Düzenle' : 'Yeni Kullanıcı'}>
                {form ? (
                    <>
                        <ErrorBanner message={error2} />
                        <Field label="Ad Soyad" value={form.fullName} onChangeText={(v) => set({ fullName: v })} />
                        <Field label={form.id ? 'Yeni Şifre (boş bırakılırsa değişmez)' : 'Şifre'} secure value={form.password} onChangeText={(v) => set({ password: v })} />
                        {scope === 'staff' ? (
                            <Segments options={[...new Set([...roles, form.role])].filter((r) => r !== 'worker').map((r) => [r, roleLabel(r)])} value={form.role} onChange={(v) => set({ role: v })} />
                        ) : null}
                        {form.id ? (
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                                <Text style={font.body}>Hesap aktif</Text>
                                <Switch value={form.isActive} onValueChange={(v) => set({ isActive: v })} trackColor={{ true: colors.primary }} />
                            </View>
                        ) : null}
                        <Button title="Kaydet" onPress={save} loading={saving} />
                        {form.id ? (
                            <Button title="Hesabı Sil" variant="dangerSoft" style={{ marginTop: 10 }}
                                onPress={() => { setRemoving({ id: form.id, name: form.fullName }); setForm(null); }} />
                        ) : null}
                    </>
                ) : null}
            </Sheet>
            <ConfirmModal visible={!!removing} title="Hesabı sil" danger confirmText="Sil"
                message={`${removing?.name || ''} hesabı silinsin mi? Tüm oturumları kapanır; geri alınamaz.${removing?.id === me?.id ? ' Bu sizin hesabınız.' : ''}`}
                onConfirm={remove} onCancel={() => setRemoving(null)} />
        </Screen>
    );
}
