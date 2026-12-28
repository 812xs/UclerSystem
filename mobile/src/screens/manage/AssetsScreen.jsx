import React, { useCallback, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Button, Card, Chip, ConfirmModal, EmptyState, ErrorBanner, Field, IconBadge, Screen, Sheet, FadeIn } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { useLoad } from '../../hooks';
import { createMachine, createPart, deleteMachine, deletePart, listAllMachines, listAllParts, updateMachine, updatePart } from '../../services/api';
import { colors, font } from '../../theme';
import { Segments } from './common';

export default function AssetsScreen() {
    const [kind, setKind] = useState('machine');
    const [form, setForm] = useState(null); // {id?, name, extra, isActive}
    const [qr, setQr] = useState(null);
    const [error2, setError2] = useState('');
    const [saving, setSaving] = useState(false);
    const [removing, setRemoving] = useState(null); // {id, name}
    const isMachine = kind === 'machine';
    const loader = useCallback(async () => {
        const res = await (kind === 'machine' ? listAllMachines() : listAllParts());
        return res.error ? res : { data: { kind, rows: res.data } };
    }, [kind]);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);
    const rows = data?.kind === kind ? data.rows : null;

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const save = async () => {
        const name = form.name.trim();
        const extra = form.extra.trim();
        if (!name) return setError2('Ad boş olamaz.');
        if (!isMachine && !extra) return setError2('Resim numarası boş olamaz.');
        setSaving(true);
        setError2('');
        let res;
        if (isMachine) res = form.id ? await updateMachine(form.id, name, extra, form.isActive) : await createMachine(name, extra);
        else res = form.id ? await updatePart(form.id, name, extra, form.isActive) : await createPart(name, extra);
        setSaving(false);
        if (res.error) return setError2(res.error);
        showToast('Kaydedildi.');
        setForm(null);
        reload();
        return undefined;
    };
    const remove = async () => {
        const res = await (isMachine ? deleteMachine : deletePart)(removing.id);
        setRemoving(null);
        if (res.error) return showToast(res.error, 'error');
        showToast('Silindi.');
        reload();
        return undefined;
    };
    const sub = (r) => (isMachine ? (r.area ? `Alan: ${r.area}` : 'Alan belirtilmemiş') : `Resim No: ${r.drawing_number}`);

    return (
        <Screen ready={!loading} refreshing={refreshing} onRefresh={refresh}>
            <Segments options={[['machine', 'Makinalar'], ['part', 'Parçalar']]} value={kind} onChange={setKind} />
            <Button title={isMachine ? 'Makina Ekle' : 'Parça Ekle'} icon="plus" style={{ marginBottom: 14 }}
                onPress={() => { setError2(''); setForm({ name: '', extra: '', isActive: true }); }} />
            <ErrorBanner message={error} onRetry={reload} />
            {!rows ? null : (
                <FadeIn key={kind}>
                    {rows.length === 0 ? <EmptyState icon={isMachine ? 'cog' : 'box'} title="Kayıt yok" /> : rows.map((r) => (
                <Card key={r.id}>
                    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                        <IconBadge name={isMachine ? 'cog' : 'box'} />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{r.name}</Text>
                            <Text style={font.small}>{sub(r)}</Text>
                        </View>
                        {r.is_active ? null : <Chip label="Pasif" tone="neutral" />}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                        <Button title="QR Kod" icon="qr" variant="soft" small style={{ flex: 1 }} onPress={() => setQr(r)} />
                        <Button title="Düzenle" variant="outline" small style={{ flex: 1 }}
                            onPress={() => { setError2(''); setForm({ id: r.id, name: r.name, extra: (isMachine ? r.area : r.drawing_number) || '', isActive: r.is_active }); }} />
                    </View>
                </Card>
            ))}
                </FadeIn>
            )}
            <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? 'Düzenle' : isMachine ? 'Yeni Makina' : 'Yeni Parça'}>
                {form ? (
                    <>
                        <ErrorBanner message={error2} />
                        <Field label={isMachine ? 'Makina Adı' : 'Parça Adı'} value={form.name} onChangeText={(v) => set({ name: v })} />
                        <Field label={isMachine ? 'Alan (opsiyonel)' : 'Resim Numarası'} value={form.extra} onChangeText={(v) => set({ extra: v })} />
                        {form.id ? (
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                                <Text style={font.body}>Aktif</Text>
                                <Switch value={form.isActive} onValueChange={(v) => set({ isActive: v })} trackColor={{ true: colors.primary }} />
                            </View>
                        ) : null}
                        <Button title="Kaydet" onPress={save} loading={saving} />
                        {form.id ? (
                            <Button title={isMachine ? 'Makinayı Sil' : 'Parçayı Sil'} variant="dangerSoft" style={{ marginTop: 10 }}
                                onPress={() => { setRemoving({ id: form.id, name: form.name }); setForm(null); }} />
                        ) : null}
                    </>
                ) : null}
            </Sheet>
            <Sheet visible={!!qr} onClose={() => setQr(null)} title={qr?.name}>
                {qr ? (
                    <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                        <View style={{ padding: 16, backgroundColor: colors.white }}><QRCode value={qr.qr_value} size={220} /></View>
                        <Text style={[font.small, { marginTop: 8 }]}>{sub(qr)}</Text>
                    </View>
                ) : null}
            </Sheet>
            <ConfirmModal visible={!!removing} title={isMachine ? 'Makinayı sil' : 'Parçayı sil'} danger confirmText="Sil"
                message={`${removing?.name || ''} silinsin mi? QR kodu geçersiz olur; geçmiş kayıtlar korunur. Geri alınamaz.`}
                onConfirm={remove} onCancel={() => setRemoving(null)} />
        </Screen>
    );
}
