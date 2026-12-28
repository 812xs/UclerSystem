import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScanModal } from '../../components/Scanner';
import { showToast } from '../../components/Toast';
import { Button, Card, Chip, ConfirmModal, EmptyState, ErrorBanner, FadeIn, IconBadge, PageHeader, Screen, Waiting } from '../../components/ui';
import { useLoad } from '../../hooks';
import { addMachineByQr, getMyMachines, removeMachine } from '../../services/api';
import { colors, font } from '../../theme';

export default function MachinesScreen({ route, navigation }) {
    const loader = useCallback(() => getMyMachines(), []);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader, []);
    const [scanning, setScanning] = useState(false);
    const autoScan = route?.params?.autoScan;
    useEffect(() => {
        if (autoScan) { setScanning(true); navigation.setParams({ autoScan: undefined }); } // tek seferlik
    }, [autoScan]); // eslint-disable-line react-hooks/exhaustive-deps
    const [removing, setRemoving] = useState(null);
    const [busy, setBusy] = useState(false);

    const onScan = async (text) => {
        const { data: m, error: err } = await addMachineByQr(text);
        if (err) return err;
        setScanning(false);
        showToast(m.already_added ? `${m.name} zaten listenizde.` : `${m.name} listenize eklendi.`, m.already_added ? 'info' : 'success');
        reload();
        return undefined;
    };

    const confirmRemove = async () => {
        setBusy(true);
        const { error: err } = await removeMachine(removing.id);
        setBusy(false);
        if (err) showToast(err, 'error');
        else { showToast('Makina listeden çıkarıldı.'); reload(); }
        setRemoving(null);
    };

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            {loading ? <Waiting /> : (
            <FadeIn style={{ flex: 1 }}>
            <PageHeader title="Makinalarım" subtitle={`${data?.length || 0} makina`} />
            <Screen animate={false} refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingTop: 4 }}>
                <ErrorBanner message={error} onRetry={reload} />
                <Button title="QR Okutarak Makina Ekle" icon="qr" onPress={() => setScanning(true)} style={{ marginBottom: 16 }} />
                {data.length === 0 ? (
                    <EmptyState icon="cog" title="Henüz makina eklemediniz" text="Makinanın üzerindeki QR kodu okutarak listenize ekleyin. Parça işlemlerine yalnızca listenizdeki makinalarla başlayabilirsiniz." />
                ) : data.map((m) => (
                    <Card key={m.id} onPress={() => setRemoving(m)} style={styles.row}>
                        <IconBadge name="cog" />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{m.name}</Text>
                            <Text style={font.small}>{m.area ? `Alan: ${m.area}` : 'Alan belirtilmemiş'}</Text>
                        </View>
                        {m.active_jobs > 0 ? <Chip label={`${m.active_jobs} aktif iş`} tone="primary" /> : <Chip label="Boşta" tone="neutral" />}
                    </Card>
                ))}
                {data.length > 0 ? <Text style={[font.small, { textAlign: 'center', marginTop: 8 }]}>Listeden çıkarmak için makinaya dokunun.</Text> : null}
            </Screen>
            </FadeIn>
            )}

            <ScanModal visible={scanning} title="Makina Ekle" hint="Makina QR kodunu okutun" onClose={() => setScanning(false)} onScan={onScan} />
            <ConfirmModal visible={!!removing} title="Makinayı çıkar" danger confirmText="Çıkar" loading={busy}
                message={`${removing?.name || ''} listenizden çıkarılsın mı? Makina silinmez; QR kodunu tekrar okutarak ekleyebilirsiniz.`}
                onConfirm={confirmRemove} onCancel={() => setRemoving(null)} />
        </View>
    );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 } });
