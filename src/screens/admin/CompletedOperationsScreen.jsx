import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import EmptyState from '../../components/EmptyState';
import FadeInView from '../../components/FadeInView';
import LoadingOverlay from '../../components/LoadingOverlay';
import PartRouteModal from '../../components/PartRouteModal';
import { showToast } from '../../components/Toast';
import { getCompletedOperations } from '../../services/adminService';
import { colors, radius, shadow } from '../../theme';

function formatDate(dateString) {
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

export default function CompletedOperationsScreen() {
    const [operations, setOperations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedOp, setSelectedOp] = useState(null);

    const loadOperations = useCallback(async () => {
        const { data, error } = await getCompletedOperations();
        if (error) showToast(error, 'error');
        else setOperations(data ?? []);
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadOperations().finally(() => setLoading(false));
        }, [loadOperations])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadOperations();
        setRefreshing(false);
    };

    const renderItem = ({ item, index }) => (
        <FadeInView delay={Math.min(index, 8) * 80}>
            <Pressable
                style={[styles.card, shadow.soft]}
                onPress={() => setSelectedOp(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.part_name} rotasını görüntüle`}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.completedBadge}>
                        <Text style={styles.completedBadgeText}>Tamamlandı</Text>
                    </View>
                    <Text style={styles.updatedAt}>{formatDate(item.updated_at)}</Text>
                </View>

                <Text style={styles.partName}>{item.part_name}</Text>
                <Text style={styles.drawingNumber}>Resim No: {item.drawing_number}</Text>

                <View style={styles.cardFooter}>
                    <Text style={styles.workerName}>{item.worker_name}</Text>
                    <Text style={styles.machineName}>{item.machine_name} Makinası</Text>
                </View>

                <Text style={styles.routeHint}>Rotayı görüntülemek için dokunun</Text>
            </Pressable>
        </FadeInView>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <FlatList
                data={operations}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
                }
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            title="Geçmiş üretim yok"
                            description="Tamamlanan parça işlemleri burada listelenecek."
                        />
                    ) : null
                }
            />
            <LoadingOverlay visible={loading} />

            <PartRouteModal
                visible={!!selectedOp}
                partId={selectedOp?.part_id ?? null}
                partName={selectedOp?.part_name ?? null}
                onClose={() => setSelectedOp(null)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    list: {
        padding: 20,
        flexGrow: 1,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 18,
        marginBottom: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    completedBadge: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    completedBadgeText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#1a7f4b',
    },
    updatedAt: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    partName: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 4,
    },
    drawingNumber: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 10,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
    },
    workerName: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        flex: 1,
    },
    machineName: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    routeHint: {
        fontSize: 11,
        color: colors.primary,
        fontWeight: '500',
    },
});
