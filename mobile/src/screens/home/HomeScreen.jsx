import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FormRow } from '../../components/FormCards';
import Icon from '../../components/Icon';
import { Avatar, Card, Chip, EmptyState, ErrorBanner, IconBadge, Screen, SectionTitle, SkeletonList } from '../../components/ui';
import { useLoad } from '../../hooks';
import { getDashboard } from '../../services/api';
import useAuthStore from '../../store/authStore';
import { colors, font, radius, shadow, space } from '../../theme';
import { firstName, formatDateTime, greeting, roleLabel } from '../../utils/format';

const ACTIONS = [
    { key: 'scan', label: 'Parça Okut', icon: 'qr', tone: colors.primary },
    { key: 'OvertimeForm', label: 'Mesai Formu', icon: 'clock', tone: '#12B76A' },
    { key: 'LeaveForm', label: 'İzin Formu', icon: 'calendar', tone: colors.purple },
    { key: 'StatusForm', label: 'Durum Bildir', icon: 'alert', tone: colors.warning },
];

export default function HomeScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const user = useAuthStore((s) => s.user);
    const loader = useCallback(() => getDashboard(), []);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);

    const open = (key) => {
        if (key === 'scan') navigation.navigate('Parçalarım', { screen: 'PartsList', params: { autoScan: Date.now() } });
        else navigation.navigate(key);
    };

    const jobs = data?.active_jobs || [];
    const recent = data?.recent_forms || [];

    return (
        <Screen refreshing={refreshing} onRefresh={refresh} padded={false}>
            <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
                <View style={styles.heroTop}>
                    <Avatar name={user?.full_name} size={50} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.hi}>{greeting()},</Text>
                        <Text style={styles.name} numberOfLines={1}>{firstName(user?.full_name)} 👋</Text>
                    </View>
                    <Chip label={roleLabel(user?.role)} tone="neutral" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} />
                </View>
                <View style={styles.stats}>
                    <Stat icon="tool" value={data?.machine_count ?? '–'} label="Makinam" />
                    <Stat icon="box" value={jobs.length} label="Aktif iş" />
                    <Stat icon="checkCircle" value={data?.completed_this_week ?? '–'} label="Bu hafta biten" />
                </View>
            </View>

            <View style={{ padding: space.lg }}>
                <ErrorBanner message={error} onRetry={reload} />

                <Text style={[font.h3, { marginBottom: space.md }]}>Hızlı İşlemler</Text>
                <View style={styles.actions}>
                    {ACTIONS.map((a) => (
                        <Pressable key={a.key} style={({ pressed }) => [styles.action, pressed && { opacity: 0.8 }]} onPress={() => open(a.key)}>
                            <View style={[styles.actionIcon, { backgroundColor: a.tone + '1A' }]}><Icon name={a.icon} size={24} color={a.tone} /></View>
                            <Text style={styles.actionText}>{a.label}</Text>
                        </Pressable>
                    ))}
                </View>

                {data?.pending_forms > 0 ? (
                    <Card tone="warning" style={styles.pending}>
                        <IconBadge name="clock" tone="warning" size={40} />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{data.pending_forms} form onay bekliyor</Text>
                            <Text style={font.small}>Mesai ve izin formlarınız incelenmeyi bekliyor.</Text>
                        </View>
                    </Card>
                ) : null}

                <SectionTitle action={jobs.length ? 'Tümü' : undefined} onAction={() => navigation.navigate('Parçalarım')}>Devam Eden İşlerim</SectionTitle>
                {loading ? <SkeletonList count={2} /> : jobs.length === 0 ? (
                    <Card><EmptyState icon="box" title="Aktif işiniz yok" text="Bir parçanın QR kodunu okutarak işe başlayabilirsiniz." /></Card>
                ) : jobs.map((j) => (
                    <Card key={j.operation_id} tone="primary" onPress={() => navigation.navigate('Parçalarım')} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                        <IconBadge name="box" />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{j.part_name}</Text>
                            <Text style={font.small}>Resim No: {j.drawing_number}</Text>
                            <Text style={[font.small, { marginTop: 2 }]}>{j.machine_name} · {formatDateTime(j.started_at)}</Text>
                        </View>
                        <Chip label="Devam ediyor" tone="primary" />
                    </Card>
                ))}

                <SectionTitle action={recent.length ? 'Geçmiş' : undefined} onAction={() => navigation.navigate('Hesabım', { screen: 'FormHistory' })}>Son Formlarım</SectionTitle>
                {loading ? <SkeletonList count={2} /> : recent.length === 0 ? (
                    <Card><EmptyState icon="file" title="Henüz form yok" text="Gönderdiğiniz mesai, izin ve durum bildirimleri burada görünür." /></Card>
                ) : recent.map((f) => <FormRow key={`${f.type}${f.id}`} item={f} />)}
            </View>
        </Screen>
    );
}

function Stat({ icon, value, label }) {
    return (
        <View style={styles.stat}>
            <Icon name={icon} size={18} color="rgba(255,255,255,0.85)" />
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: { backgroundColor: colors.primary, paddingHorizontal: space.lg, paddingBottom: 26, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
    heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    hi: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    name: { color: colors.white, fontSize: 22, fontWeight: '800' },
    stats: { flexDirection: 'row', gap: 10, marginTop: 20 },
    stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, padding: 12, gap: 2 },
    statValue: { color: colors.white, fontSize: 24, fontWeight: '800' },
    statLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: space.lg },
    action: { width: '47.8%', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10, ...shadow },
    actionIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    actionText: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
    pending: { flexDirection: 'row', gap: 12, alignItems: 'center' },
});
