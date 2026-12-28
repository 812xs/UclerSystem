import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScanModal } from '../../components/Scanner';
import { PartImageButton } from '../../components/PartImages';
import { showToast } from '../../components/Toast';
import { Button, Card, Chip, ConfirmModal, EmptyState, ErrorBanner, FadeIn, IconBadge, PageHeader, Screen, Waiting } from '../../components/ui';
import { useLoad } from '../../hooks';
import { completeOperation, getMyParts, scanPart } from '../../services/api';
import { colors, font, radius } from '../../theme';
import { formatDateTime, statusLabel, statusTone } from '../../utils/format';

const FILTERS = [['all', 'Tümü'], ['in_progress', 'Devam Eden'], ['completed', 'Tamamlanan']];

export default function PartsScreen({ navigation, route }) {
    const loader = useCallback(() => getMyParts(100), []);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader, []);
    const [filter, setFilter] = useState('all');
    const [scanning, setScanning] = useState(false);
    const [completing, setCompleting] = useState(null);
    const [busy, setBusy] = useState(false);

    // Ana Sayfa "Parça Okut" kısayolu
    const autoScan = route.params?.autoScan;
    useEffect(() => {
        if (autoScan) { setScanning(true); navigation.setParams({ autoScan: undefined }); } // tek seferlik: sayfaya dönünce tekrar açılmasın
    }, [autoScan]); // eslint-disable-line react-hooks/exhaustive-deps

    const onScan = async (text) => {
        const { data: res, error: err } = await scanPart(text);
        if (err) return err;
        setScanning(false);
        navigation.navigate('PartOperation', { scan: res });
        return undefined;
    };

    const doComplete = async () => {
        setBusy(true);
        const { error: err } = await completeOperation(completing.operation_id);
        setBusy(false);
        if (err) showToast(err, 'error');
        else { showToast('İş tamamlandı olarak işaretlendi.'); reload(); }
        setCompleting(null);
    };

    const list = data.filter((p) => filter === 'all' || p.status === filter);

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            {loading ? <Waiting /> : (
            <FadeIn style={{ flex: 1 }}>
            <PageHeader title="Parçalarım" subtitle="Üzerinde çalıştığınız parçalar" />
            <Screen animate={false} refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingTop: 4 }}>
                <ErrorBanner message={error} onRetry={reload} />
                <Button title="QR Okutarak Parça Tara" icon="qr" onPress={() => setScanning(true)} style={{ marginBottom: 14 }} />
                <View style={styles.filters}>
                    {FILTERS.map(([key, label]) => (
                        <Pressable key={key} onPress={() => setFilter(key)} style={[styles.filter, filter === key && styles.filterOn]}>
                            <Text style={[styles.filterText, filter === key && { color: colors.white }]}>{label}</Text>
                        </Pressable>
                    ))}
                </View>

                {list.length === 0 ? (
                    <EmptyState icon="box" title="Parça bulunamadı" text="Bir parçanın QR kodunu okutup makina seçerek işe başlayın." />
                ) : list.map((p) => {
                    const canFinish = p.status === 'in_progress' && p.is_mine;
                    return (
                        <Card key={p.operation_id} tone={p.status === 'in_progress' ? 'primary' : 'success'}
                            onPress={canFinish ? () => setCompleting(p) : undefined} style={styles.row}>
                            <IconBadge name={p.status === 'completed' ? 'checkCircle' : 'box'} tone={p.status === 'completed' ? 'success' : 'primary'} />
                            <View style={{ flex: 1 }}>
                                <Text style={font.h3}>{p.part_name}</Text>
                                <Text style={font.small}>Resim No: {p.drawing_number}</Text>
                                <Text style={[font.small, { marginTop: 2 }]}>{p.machine_name} · {formatDateTime(p.completed_at || p.updated_at)}</Text>
                                {p.status === 'in_progress' && !p.is_mine ? <Text style={[font.small, { color: colors.warning, marginTop: 2 }]}>Başka bir çalışan devraldı</Text> : null}
                                {canFinish ? <Text style={[font.small, { color: colors.primary, marginTop: 2, fontWeight: '700' }]}>Tamamlamak için dokunun</Text> : null}
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Chip label={statusLabel(p.status)} tone={statusTone(p.status)} />
                                {p.file_count > 0 ? <PartImageButton partId={p.part_id} /> : null}
                            </View>
                        </Card>
                    );
                })}
            </Screen>
            </FadeIn>
            )}

            <ScanModal visible={scanning} title="Parça Tara" hint="Parça QR kodunu okutun" onClose={() => setScanning(false)} onScan={onScan} />
            <ConfirmModal visible={!!completing} title="İşi tamamla" confirmText="Tamamla" loading={busy}
                message={`${completing?.part_name || ''} parçasındaki işlemi tamamlandı olarak işaretlemek istiyor musunuz?`}
                onConfirm={doComplete} onCancel={() => setCompleting(null)} />
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    filters: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    filter: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: '#E8EFFA' },
    filterOn: { backgroundColor: colors.primary },
    filterText: { fontSize: 13.5, fontWeight: '700', color: colors.textSecondary },
});
