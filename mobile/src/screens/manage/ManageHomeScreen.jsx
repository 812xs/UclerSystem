import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import { Card, Chip, ErrorBanner, IconBadge, Screen, SectionTitle } from '../../components/ui';
import { useLoad } from '../../hooks';
import { getAdminDashboard } from '../../services/api';
import usePendingStore from '../../store/pendingStore';
import { colors, font, radius, space } from '../../theme';
import { formatDateTime } from '../../utils/format';

export default function ManageHomeScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const loader = useCallback(() => getAdminDashboard(), []);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);
    const pending = usePendingStore((s) => s.total);
    const c = data?.counts || {};
    const activity = data?.recent_activity || [];

    const menu = [
        ['Approvals', 'file', 'primary', 'Form Onayları', 'Mesai, izin, satın alma, durum', pending],
        ['Production', 'box', 'success', 'Üretim Takibi', 'Devam eden ve biten işler'],
        ['Staff', 'user', 'purple', 'Personel', 'Ekle, düzenle, pasife al'],
        ['Assets', 'cog', 'warning', 'Makinalar ve Parçalar', 'Kayıt ve QR kodları'],
        ['Reports', 'calendar', 'primary', 'Raporlar', 'Haftalık ve aylık özet'],
    ];

    return (
        <Screen ready={!loading} refreshing={refreshing} onRefresh={refresh} padded={false}>
            <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
                <Text style={styles.title}>Yönetim</Text>
                <Text style={styles.sub}>Bugün tamamlanan iş: {c.completed_today ?? 0}</Text>
                <View style={styles.stats}>
                    <Stat value={c.active_operations} label="Aktif üretim" />
                    <Stat value={pending} label="Bekleyen form" />
                    <Stat value={c.workers} label="Çalışan" />
                </View>
                <View style={styles.stats}>
                    <Stat value={c.machines} label="Makina" />
                    <Stat value={c.parts} label="Parça" />
                    <Stat value={c.staff} label="Yetkili" />
                </View>
            </View>
            <View style={{ padding: space.lg }}>
                <ErrorBanner message={error} onRetry={reload} />
                {menu.map(([route, icon, tone, title, sub, badge]) => (
                    <Card key={route} style={styles.row} onPress={() => navigation.navigate(route)}>
                        <IconBadge name={icon} tone={tone} />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{title}</Text>
                            <Text style={font.small}>{sub}</Text>
                        </View>
                        {badge ? <Chip label={String(badge)} tone="danger" /> : <Icon name="chevronRight" size={20} color={colors.textSecondary} />}
                    </Card>
                ))}
                {activity.length ? <SectionTitle>Son Hareketler</SectionTitle> : null}
                {activity.map((a, i) => (
                    <Card key={i} style={styles.row}>
                        <IconBadge name={a.action === 'complete' ? 'checkCircle' : 'box'} tone={a.action === 'complete' ? 'success' : 'primary'} size={38} />
                        <View style={{ flex: 1 }}>
                            <Text style={font.body} numberOfLines={1}>{a.worker_name} · {a.part_name}</Text>
                            <Text style={font.small}>{a.machine_name} · {formatDateTime(a.created_at)}</Text>
                        </View>
                    </Card>
                ))}
            </View>
        </Screen>
    );
}

function Stat({ value, label }) {
    return (
        <View style={styles.stat}>
            <Text style={styles.statValue}>{value ?? 0}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: { backgroundColor: colors.primaryDark, paddingHorizontal: space.lg, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    title: { color: colors.white, fontSize: 26, fontWeight: '800' },
    sub: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, marginTop: 2 },
    stats: { flexDirection: 'row', gap: 10, marginTop: 10 },
    stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, padding: 10 },
    statValue: { color: colors.white, fontSize: 22, fontWeight: '800' },
    statLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
