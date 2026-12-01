import React, { useCallback, useRef, useState } from 'react';
import {
    Animated,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import ConfirmModal from '../../components/ConfirmModal';
import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getWorkerMachines, getWorkerActiveOperations, completeOperation } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import { colors, motion, radius, shadow, typography } from '../../theme';

const PAGE_SIZE = 3;

function formatDate(dateString) {
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

function SectionHeader({ title }) {
    return <Text style={styles.sectionTitle}>{title}</Text>;
}

function AnimatedCard({ children, delay = 0, style }) {
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(18)).current;

    React.useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: motion.enter,
                delay,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration: motion.enter,
                delay,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    return (
        <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
            {children}
        </Animated.View>
    );
}

export default function WorkerHomeScreen({ navigation }) {
    const user = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);
    const [machines, setMachines] = useState([]);
    const [activeOps, setActiveOps] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [machinesExpanded, setMachinesExpanded] = useState(false);
    const [confirmOp, setConfirmOp] = useState(null);
    const [completingId, setCompletingId] = useState(null);

    const loadData = useCallback(async () => {
        const [machinesResult, opsResult] = await Promise.all([
            getWorkerMachines(),
            getWorkerActiveOperations(),
        ]);
        if (machinesResult.error) showToast(machinesResult.error, 'error');
        else setMachines(machinesResult.data ?? []);

        if (opsResult.error) showToast(opsResult.error, 'error');
        else setActiveOps(opsResult.data ?? []);
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadData().finally(() => setLoading(false));
        }, [loadData])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const handleConfirmComplete = async () => {
        if (!confirmOp) return;
        const op = confirmOp;
        setCompletingId(op.id);
        setConfirmOp(null);
        const { error } = await completeOperation(op.id);
        setCompletingId(null);
        if (error) {
            showToast(error, 'error');
            return;
        }
        showToast(`"${op.part_name}" işi tamamlandı.`, 'success');
        setActiveOps((prev) => prev.filter((o) => o.id !== op.id));
    };

    const visibleMachines = machinesExpanded ? machines : machines.slice(0, PAGE_SIZE);
    const hasMoreMachines = machines.length > PAGE_SIZE;

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={colors.primary}
                    />
                }
            >
                {/* Hoşgeldin Kartı */}
                <AnimatedCard delay={0}>
                    <View style={[styles.greetingCard, shadow.soft]}>
                        <View style={styles.greetingLeft}>
                            <Text style={styles.greetingLabel}>Hoş geldin,</Text>
                            <Text style={styles.greetingName}>{user.full_name}</Text>
                        </View>
                        <Pressable
                            style={styles.logoutButton}
                            onPress={signOut}
                            accessibilityRole="button"
                            accessibilityLabel="Çıkış Yap"
                        >
                            <Text style={styles.logoutText}>Çıkış</Text>
                        </Pressable>
                    </View>
                </AnimatedCard>

                {/* QR Butonları */}
                <AnimatedCard delay={motion.stagger}>
                    <View style={styles.actionRow}>
                        <Pressable
                            style={[styles.actionButton, styles.actionPrimary]}
                            onPress={() => navigation.navigate('MachineScan')}
                            accessibilityRole="button"
                        >
                            <Text style={[styles.actionText, { color: colors.white }]}>Makina QR Okut</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.actionButton, styles.actionSecondary]}
                            onPress={() => navigation.navigate('PartScan')}
                            accessibilityRole="button"
                        >
                            <Text style={[styles.actionText, { color: colors.primary }]}>Parça QR Okut</Text>
                        </Pressable>
                    </View>
                </AnimatedCard>

                {/* Diğer İşlemler */}
                <AnimatedCard delay={motion.stagger * 2}>
                    <SectionHeader title="Diğer İşlemler" />
                    <View style={styles.otherRow}>
                        <Pressable
                            style={[styles.otherButton, shadow.soft]}
                            onPress={() => navigation.navigate('OvertimeForm')}
                            accessibilityRole="button"
                        >
                            <Text style={styles.otherButtonText}>Mesai Formu</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.otherButton, shadow.soft]}
                            onPress={() => navigation.navigate('LeaveForm')}
                            accessibilityRole="button"
                        >
                            <Text style={styles.otherButtonText}>İzin Formu</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.otherButton, shadow.soft]}
                            onPress={() => showToast('Durum bildirme yakında aktif olacak.', 'info')}
                            accessibilityRole="button"
                        >
                            <Text style={styles.otherButtonText}>Durum Bildir</Text>
                        </Pressable>
                    </View>
                </AnimatedCard>

                {/* Aktif İşlerim */}
                <AnimatedCard delay={motion.stagger * 3}>
                    <SectionHeader title="Aktif İşlerim" />
                    {activeOps.length === 0 ? (
                        <View style={styles.emptySection}>
                            <Text style={styles.emptyText}>Aktif işleminiz bulunmuyor.</Text>
                        </View>
                    ) : (
                        activeOps.map((op) => (
                            <View key={op.id} style={[styles.opCard, shadow.soft]}>
                                <View style={styles.opCardTop}>
                                    <View style={styles.opCardHeader}>
                                        <View style={[styles.statusDot, { backgroundColor: op.last_action === 'continue' ? '#d97706' : '#1a7f4b' }]} />
                                        <Text style={[styles.opStatus, { color: op.last_action === 'continue' ? '#d97706' : '#1a7f4b' }]}>
                                            {op.last_action === 'continue' ? 'Devam Ediyor' : 'İşleme Alındı'}
                                        </Text>
                                        <Text style={styles.opDate}>{formatDate(op.updated_at)}</Text>
                                    </View>
                                    <Pressable
                                        style={[styles.completeIconButton, completingId === op.id && styles.completeIconButtonDisabled]}
                                        onPress={() => setConfirmOp(op)}
                                        disabled={completingId === op.id}
                                        accessibilityRole="button"
                                        accessibilityLabel={`${op.part_name} işini bitir`}
                                    >
                                        <Text style={styles.completeIconText}>🛠</Text>
                                    </Pressable>
                                </View>
                                <Text style={styles.opName}>{op.part_name}</Text>
                                <Text style={styles.opMachine}>{op.machine_name} Makinası</Text>
                            </View>
                        ))
                    )}
                </AnimatedCard>

                {/* Makinalarım */}
                <AnimatedCard delay={motion.stagger * 4}>
                    <SectionHeader title="Makinalarım" />
                    {machines.length === 0 ? (
                        <View style={styles.emptySection}>
                            <Text style={styles.emptyText}>Henüz makina eklenmedi.</Text>
                        </View>
                    ) : (
                        <>
                            <ScrollView
                                style={[styles.machineScroll, { maxHeight: machinesExpanded ? 999 : PAGE_SIZE * 76 }]}
                                scrollEnabled={machinesExpanded && machines.length > PAGE_SIZE}
                                nestedScrollEnabled
                                showsVerticalScrollIndicator={false}
                            >
                                {visibleMachines.map((item) => (
                                    <View key={item.id} style={[styles.machineCard, shadow.soft]}>
                                        <View style={styles.machineIconWrap}>
                                            <Text style={styles.machineIconText}>M</Text>
                                        </View>
                                        <View style={styles.machineInfo}>
                                            <Text style={styles.machineName}>{item.name}</Text>
                                            <Text style={styles.machineDate}>
                                                {new Date(item.assigned_at).toLocaleDateString('tr-TR', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                })}
                                            </Text>
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                            {hasMoreMachines && (
                                <Pressable
                                    style={styles.expandButton}
                                    onPress={() => setMachinesExpanded((v) => !v)}
                                    accessibilityRole="button"
                                >
                                    <Text style={styles.expandButtonText}>
                                        {machinesExpanded ? 'Daha Az Göster' : `Tümünü Göster (${machines.length})`}
                                    </Text>
                                </Pressable>
                            )}
                        </>
                    )}
                </AnimatedCard>
            </ScrollView>
            <LoadingOverlay visible={loading} />

            <ConfirmModal
                visible={!!confirmOp}
                title="İşi Bitir"
                message={confirmOp ? `"${confirmOp.part_name}" parçasını bitirdiğinizi onaylıyor musunuz?` : ''}
                confirmLabel="Evet, Bitirdim"
                cancelLabel="Vazgeç"
                confirmDanger
                onConfirm={handleConfirmComplete}
                onCancel={() => setConfirmOp(null)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 32,
        gap: 14,
    },
    greetingCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 18,
        paddingVertical: 16,
    },
    greetingLeft: {
        flex: 1,
    },
    greetingLabel: {
        fontSize: 13,
        color: colors.textSecondary,
        fontWeight: '400',
    },
    greetingName: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginTop: 2,
    },
    logoutButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.background,
    },
    logoutText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    actionRow: {
        flexDirection: 'row',
        gap: 10,
    },
    actionButton: {
        flex: 1,
        height: 50,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionPrimary: {
        backgroundColor: colors.primary,
    },
    actionSecondary: {
        borderWidth: 1.5,
        borderColor: colors.primary,
        backgroundColor: colors.background,
    },
    actionText: {
        ...typography.button,
        fontSize: 14,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 10,
    },
    otherRow: {
        flexDirection: 'row',
        gap: 10,
    },
    otherButton: {
        flex: 1,
        height: 48,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    otherButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
    },
    emptySection: {
        paddingVertical: 16,
        alignItems: 'center',
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
    },
    emptyText: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    opCard: {
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 8,
    },
    opCardTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 6,
    },
    opCardHeader: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    completeIconButton: {
        width: 32,
        height: 32,
        borderRadius: radius.md,
        backgroundColor: '#dc2626',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 8,
    },
    completeIconButtonDisabled: {
        backgroundColor: colors.border,
    },
    completeIconText: {
        fontSize: 14,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    opStatus: {
        fontSize: 12,
        fontWeight: '700',
        flex: 1,
    },
    opDate: {
        fontSize: 11,
        color: colors.textSecondary,
    },
    opName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 2,
    },
    opMachine: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    machineScroll: {
        overflow: 'hidden',
    },
    machineCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 8,
    },
    machineIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.backgroundSecondary,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    machineIconText: {
        fontSize: 16,
        fontWeight: '800',
        color: colors.primary,
    },
    machineInfo: {
        flex: 1,
    },
    machineName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 2,
    },
    machineDate: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    expandButton: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    expandButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary,
    },
});
