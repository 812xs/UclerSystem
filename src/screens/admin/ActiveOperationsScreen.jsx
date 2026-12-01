import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EmptyState from '../../components/EmptyState';
import FadeInView from '../../components/FadeInView';
import LoadingOverlay from '../../components/LoadingOverlay';
import PartRouteModal from '../../components/PartRouteModal';
import { showToast } from '../../components/Toast';
import { getActiveOperations } from '../../services/adminService';
import { colors, radius, shadow } from '../../theme';

const POLL_INTERVAL = 5000;

function formatDate(dateString) {
    const date = new Date(dateString);
    return (
        date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

function buildSentence(item) {
    const status = item.last_action === 'continue' ? 'İşleme Devam Ediyor' : 'İşleme Alındı';
    return `${item.part_name} Parçası ${item.worker_name} Tarafından ${item.machine_name} Makinasında ${status}.`;
}

export default function ActiveOperationsScreen() {
    const [operations, setOperations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedOp, setSelectedOp] = useState(null);

    const loadOperations = useCallback(async (silent = false) => {
        const { data, error } = await getActiveOperations();
        if (error) {
            if (!silent) showToast(error, 'error');
        } else {
            setOperations(data);
        }
    }, []);

    useEffect(() => {
        loadOperations().finally(() => setLoading(false));
        const timer = setInterval(() => loadOperations(true), POLL_INTERVAL);
        return () => clearInterval(timer);
    }, [loadOperations]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadOperations();
        setRefreshing(false);
    };

    const renderOperation = ({ item, index }) => {
        const continuing = item.last_action === 'continue';
        const accent = continuing ? '#d97706' : '#1a7f4b';

        return (
            <FadeInView delay={Math.min(index, 8) * 110}>
                <Pressable
                    style={[styles.card, shadow.soft]}
                    onPress={() => setSelectedOp(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.part_name} rotasını görüntüle`}
                >
                    <View style={styles.cardHeader}>
                        <View style={[styles.statusDot, { backgroundColor: accent }]} />
                        <Text style={[styles.statusLabel, { color: accent }]}>
                            {continuing ? 'Devam Ediyor' : 'İşleme Alındı'}
                        </Text>
                        <Text style={styles.updatedAt}>{formatDate(item.updated_at)}</Text>
                    </View>

                    <Text style={styles.sentence}>{buildSentence(item)}</Text>
                    <Text style={styles.drawingNumber}>Resim No: {item.drawing_number}</Text>

                    <Text style={styles.routeHint}>Rotayı görüntülemek için dokunun</Text>
                </Pressable>
            </FadeInView>
        );
    };

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <FlatList
                data={operations}
                keyExtractor={(item) => item.id}
                renderItem={renderOperation}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
                }
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            title="Aktif üretim yok"
                            description="Çalışanlar parça QR kodunu okutup işleme aldığında burada görünecek."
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
        marginBottom: 12,
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 8,
    },
    statusLabel: {
        fontSize: 13,
        fontWeight: '700',
        flex: 1,
    },
    updatedAt: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    sentence: {
        fontSize: 16,
        lineHeight: 24,
        fontWeight: '600',
        color: colors.text,
    },
    drawingNumber: {
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 8,
    },
    routeHint: {
        fontSize: 11,
        color: colors.primary,
        marginTop: 10,
        fontWeight: '500',
    },
});
