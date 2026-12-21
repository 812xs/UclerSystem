import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScanModal } from '../../components/Scanner';
import { showToast } from '../../components/Toast';
import { Button, Card, Chip, ConfirmModal, EmptyState, ErrorBanner, IconBadge, Screen, SkeletonList } from '../../components/ui';
import { useLoad } from '../../hooks';
import { authorizeDevice, listDevices, removeDevice } from '../../services/api';
import { colors, font } from '../../theme';
import { formatDateTime } from '../../utils/format';

export default function DevicesScreen() {
    const loader = useCallback(() => listDevices(), []);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader, []);
    const [scanning, setScanning] = useState(false);
    const [removing, setRemoving] = useState(null);
    const [busy, setBusy] = useState(false);

    const onScan = async (text) => {
        const { data: d, error: err } = await authorizeDevice(text);
        if (err) return err;
        setScanning(false);
        showToast(`${d.label || d.platform} yetkilendirildi. Masaüstü birkaç saniye içinde açılır.`);
        reload();
        return undefined;
    };

    const doRemove = async () => {
        setBusy(true);
        const { error: err } = await removeDevice(removing.id);
        setBusy(false);
        if (err) showToast(err, 'error');
        else { showToast('Cihaz yetkisi kaldırıldı.'); reload(); }
        setRemoving(null);
    };

    return (
        <Screen refreshing={refreshing} onRefresh={refresh}>
            <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
                <Text style={font.h3}>Nasıl çalışır?</Text>
                <Text style={[font.small, { marginTop: 6, lineHeight: 19 }]}>
                    Masaüstü uygulamasının giriş ekranında bir QR kod görünür. “QR Okut ve Yetkilendir” ile bu kodu okutun; masaüstü sizin hesabınızla otomatik açılır. Yetkiyi buradan istediğiniz zaman kaldırabilirsiniz.
                </Text>
            </Card>
            <Button title="QR Okut ve Yetkilendir" icon="qr" onPress={() => setScanning(true)} style={{ marginVertical: 14 }} />
            <ErrorBanner message={error} onRetry={reload} />
            <Text style={[font.h3, { marginBottom: 12 }]}>Yetkili Cihazlar</Text>
            {loading ? <SkeletonList count={2} /> : data.length === 0
                ? <EmptyState icon="monitor" title="Yetkili cihaz yok" text="Henüz bir masaüstü cihazı yetkilendirilmedi." />
                : data.map((d) => (
                    <Card key={d.id} style={styles.row} onPress={() => setRemoving(d)}>
                        <IconBadge name="monitor" tone="success" />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{d.label || d.platform}</Text>
                            <Text style={font.small}>{d.platform} · {d.is_mine ? 'Sizin' : d.owner_name}</Text>
                            <Text style={[font.small, { fontSize: 12, marginTop: 2 }]}>
                                {d.last_login_at ? `Son giriş: ${formatDateTime(d.last_login_at)}` : `Yetkilendirildi: ${formatDateTime(d.authorized_at)}`}
                            </Text>
                        </View>
                        <Chip label={d.activated ? 'Aktif' : 'Bekliyor'} tone={d.activated ? 'success' : 'warning'} />
                    </Card>
                ))}
            {data.length > 0 ? <Text style={[font.small, { textAlign: 'center' }]}>Yetkiyi kaldırmak için cihaza dokunun.</Text> : null}

            <ScanModal visible={scanning} title="Masaüstü Yetkilendir" hint="Masaüstü giriş ekranındaki QR kodu okutun" onClose={() => setScanning(false)} onScan={onScan} />
            <ConfirmModal visible={!!removing} danger title="Yetkiyi kaldır" confirmText="Kaldır" loading={busy}
                message={`${removing?.label || removing?.platform || 'Cihaz'} için masaüstü yetkisi kaldırılsın mı? Açık oturumu da kapanır.`}
                onConfirm={doRemove} onCancel={() => setRemoving(null)} />
        </Screen>
    );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 } });
