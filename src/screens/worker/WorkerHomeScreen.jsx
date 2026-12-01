import React, { useCallback, useState } from 'react';
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import MachineIcon from '../../assets/icons/MachineIcon';
import FadeInView from '../../components/FadeInView';
import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getWorkerMachines } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import { colors, radius, shadow, typography } from '../../theme';

export default function WorkerHomeScreen({ navigation }) {
    const user = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);
    const [machines, setMachines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadMachines = useCallback(async () => {
        const { data, error } = await getWorkerMachines();
        if (error) {
            showToast(error, 'error');
        } else {
            setMachines(data);
        }
    }, [user.id]);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadMachines().finally(() => setLoading(false));
        }, [loadMachines])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadMachines();
        setRefreshing(false);
    };

    const renderMachine = ({ item }) => (
        <View style={[styles.machineCard, shadow.soft]}>
            <View style={styles.machineIcon}>
                <MachineIcon size={22} color={colors.primary} />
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
    );

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <View style={styles.topBar}>
                <View>
                    <Text style={styles.greeting}>Hoş geldin,</Text>
                    <Text style={styles.userName}>{user.full_name}</Text>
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

            <View style={styles.actionRow}>
                <Pressable
                    style={[styles.actionButton, styles.actionButtonPrimary]}
                    onPress={() => navigation.navigate('MachineScan')}
                    accessibilityRole="button"
                >
                    <Text style={styles.actionButtonTextPrimary}>Makina QR Okut</Text>
                </Pressable>
                <Pressable
                    style={[styles.actionButton, styles.actionButtonSecondary]}
                    onPress={() => navigation.navigate('PartScan')}
                    accessibilityRole="button"
                >
                    <Text style={styles.actionButtonTextSecondary}>Parça QR Okut</Text>
                </Pressable>
            </View>

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Tanımlı Makinalarım</Text>
                <Text style={styles.sectionCount}>{machines.length} makina</Text>
            </View>

            <FlatList
                data={machines}
                keyExtractor={(item) => item.id}
                renderItem={(info) => (
                    <FadeInView delay={Math.min(info.index, 8) * 110}>{renderMachine(info)}</FadeInView>
                )}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={colors.primary}
                    />
                }
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            title="Henüz makina eklenmedi"
                            description="Makina QR Okut butonuna basarak makinalarınızı ekleyebilirsiniz."
                        />
                    ) : null
                }
            />
            <LoadingOverlay visible={loading} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    greeting: {
        fontSize: 13,
        color: colors.textSecondary,
        fontWeight: '400',
    },
    userName: {
        fontSize: 17,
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
    },
    logoutText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    actionRow: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    actionButton: {
        flex: 1,
        height: 52,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButtonPrimary: {
        backgroundColor: colors.primary,
    },
    actionButtonSecondary: {
        borderWidth: 1.5,
        borderColor: colors.primary,
        backgroundColor: colors.background,
    },
    actionButtonTextPrimary: {
        ...typography.button,
        color: colors.white,
        fontSize: 15,
    },
    actionButtonTextSecondary: {
        ...typography.button,
        color: colors.primary,
        fontSize: 15,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
    },
    sectionCount: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    list: {
        paddingHorizontal: 20,
        paddingBottom: 24,
        flexGrow: 1,
    },
    machineCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 10,
    },
    machineIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.backgroundSecondary,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    machineIconText: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.primary,
    },
    machineInfo: {
        flex: 1,
    },
    machineName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 3,
    },
    machineDate: {
        fontSize: 12,
        color: colors.textSecondary,
    },
});
