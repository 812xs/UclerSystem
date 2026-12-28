import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FormRow } from '../../components/FormCards';
import Icon from '../../components/Icon';
import { Avatar, Card, Chip, EmptyState, ErrorBanner, IconBadge, Screen, SectionTitle } from '../../components/ui';
import { useLoad } from '../../hooks';
import { getDashboard, getMyMachines } from '../../services/api';
import useAuthStore from '../../store/authStore';
import { colors, font, radius, shadow, space } from '../../theme';
import { firstName, formatDateTime, greeting, roleLabel } from '../../utils/format';

const SCAN_ACTIONS = [
    { key: 'scanPart', label: 'Parça QR Okut', icon: 'qr', tone: colors.primary },
    { key: 'scanMachine', label: 'Makina QR Okut', icon: 'cog', tone: '#0E9384' },
];
const FORM_ACTIONS = [
    { key: 'LeaveForm', label: 'İzin Formu', icon: 'calendar', tone: colors.purple },
    { key: 'OvertimeForm', label: 'Mesai Formu', icon: 'clock', tone: '#12B76A' },
    { key: 'StatusForm', label: 'Durum Bildir', icon: 'alert', tone: colors.warning },
    { key: 'PurchaseForm', label: 'Satın Alma', icon: 'cart', tone: colors.primary },
];
const MAX_JOBS = 7;
const MAX_MACHINES = 5;

export default function HomeScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const user = useAuthStore((s) => s.user);
    const loader = useCallback(() => getDashboard(), []);
    const { data, error, loading, refreshing, refresh: refreshDash, reload } = useLoad(loader);
    const machinesLoader = useCallback(() => getMyMachines(), []);
    const { data: machineData, loading: machinesLoading, refresh: refreshMachines, reload: reloadMachines } = useLoad(machinesLoader);
    const refresh = () => { refreshDash(); refreshMachines(); };

    const open = (key) => {
        if (key === 'scanPart') navigation.navigate('Parçalarım', { screen: 'PartsList', params: { autoScan: Date.now() } });
        else if (key === 'scanMachine') navigation.navigate('Makinalarım', { autoScan: Date.now() });
        else navigation.navigate(key);
    };

    const allJobs = data?.active_jobs || [];
    const jobs = allJobs.slice(0, MAX_JOBS);
    const machines = (machineData || []).slice(0, MAX_MACHINES);
    const recent = data?.recent_forms || [];

    return (
        <Screen ready={!loading && !machinesLoading} refreshing={refreshing} onRefresh={refresh} padded={false}>
            <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
                <View style={styles.heroTop}>
                    <Avatar name={user?.full_name} size={50} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.hi}>{greeting()},</Text>
                        <Text style={styles.name} numberOfLines={1}>{firstName(user?.full_name)} 👋</Text>
                    </View>
                    <Chip label={roleLabel(user?.role)} tone="light" />
                </View>
                <View style={styles.stats}>
                    <Stat icon="tool" value={data?.machine_count ?? '–'} label="Makinam" />
                    <Stat icon="box" value={allJobs.length} label="Aktif iş" />
                    <Stat icon="checkCircle" value={data?.completed_this_week ?? '–'} label="Bu hafta biten" />
                </View>
            </View>

            <View style={{ padding: space.lg }}>
                <ErrorBanner message={error} onRetry={() => { reload(); reloadMachines(); }} />

                <Text style={[font.h3, { marginBottom: space.sm }]}>Hızlı İşlemler</Text>
                <View style={styles.scanRow}>
                    {SCAN_ACTIONS.map((a) => (
                        <Pressable key={a.key} style={({ pressed }) => [styles.scanBtn, { backgroundColor: a.tone }, pressed && { opacity: 0.85 }]} onPress={() => open(a.key)}>
                            <Icon name={a.icon} size={22} color={colors.white} />
                            <Text style={styles.scanText} numberOfLines={1}>{a.label}</Text>
                        </Pressable>
                    ))}
                </View>
                {[FORM_ACTIONS.slice(0, 2), FORM_ACTIONS.slice(2)].map((row, i) => (
                    <View key={i} style={styles.formRow}>
                        {row.map((a) => (
                            <Pressable key={a.key} style={({ pressed }) => [styles.formBtn, pressed && { opacity: 0.8 }]} onPress={() => open(a.key)}>
                                <View style={[styles.formIcon, { backgroundColor: a.tone + '1A' }]}><Icon name={a.icon} size={20} color={a.tone} /></View>
                                <Text style={styles.formText} numberOfLines={1}>{a.label}</Text>
                            </Pressable>
                        ))}
                    </View>
                ))}

                {data?.pending_forms > 0 ? (
                    <Card tone="warning" style={styles.pending}>
                        <IconBadge name="clock" tone="warning" size={40} />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{data.pending_forms} form onay bekliyor</Text>
                            <Text style={font.small}>Mesai, izin ve satın alma formlarınız incelenmeyi bekliyor.</Text>
                        </View>
                    </Card>
                ) : null}

                <SectionTitle action={jobs.length ? 'Tümü' : undefined} onAction={() => navigation.navigate('Parçalarım')}>Devam Eden İşlerim</SectionTitle>
                {jobs.length === 0 ? (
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

                <SectionTitle action={(machineData || []).length ? 'Tümü' : undefined} onAction={() => navigation.navigate('Makinalarım')}>Makinalarım</SectionTitle>
                {machines.length === 0 ? (
                    <Card><EmptyState icon="cog" title="Henüz makina eklemediniz" text="Makina QR kodunu okutarak listenize ekleyin." /></Card>
                ) : machines.map((m) => (
                    <Card key={m.id} onPress={() => navigation.navigate('Makinalarım')} style={styles.compactRow}>
                        <IconBadge name="cog" />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3} numberOfLines={1}>{m.name}</Text>
                            <Text style={font.small} numberOfLines={1}>{m.area ? `Alan: ${m.area}` : 'Alan belirtilmemiş'}</Text>
                        </View>
                        {m.active_jobs > 0 ? <Chip label={`${m.active_jobs} aktif iş`} tone="primary" /> : <Chip label="Boşta" tone="neutral" />}
                    </Card>
                ))}

                <SectionTitle action={recent.length ? 'Geçmiş' : undefined} onAction={() => navigation.navigate('Hesabım', { screen: 'FormHistory' })}>Son Formlarım</SectionTitle>
                {recent.length === 0 ? (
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
    hero: { backgroundColor: colors.primary, paddingHorizontal: space.lg, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    hi: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    name: { color: colors.white, fontSize: 22, fontWeight: '800' },
    stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
    stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, padding: 10, gap: 1 },
    statValue: { color: colors.white, fontSize: 22, fontWeight: '800' },
    statLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
    scanRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    scanBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: radius.lg, ...shadow },
    scanText: { color: colors.white, fontSize: 14, fontWeight: '800' },
    formRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    formBtn: { flex: 1, flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 10 },
    formIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    formText: { flex: 1, fontSize: 13.5, fontWeight: '700', color: colors.text },
    compactRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    pending: { flexDirection: 'row', gap: 12, alignItems: 'center' },
});
