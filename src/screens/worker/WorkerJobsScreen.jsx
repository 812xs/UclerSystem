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

import ConfirmModal from '../../components/ConfirmModal';
import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getWorkerActiveOperations, completeOperation } from '../../services/workerService';
import { colors, radius, shadow } from '../../theme';

const PAGE_SIZE = 25;

function formatDate(dateString) {
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

export default function WorkerJobsScreen() {
    const [operations, setOperations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [completingId, setCompletingId] = useState(null);
    const [confirmItem, setConfirmItem] = useState(null);
    const [page, setPage] = useState(1);
    const flatListRef = React.useRef(null);

    const loadOperations = useCallback(async () => {
        const { data, error } = await getWorkerActiveOperations();
        if (error) showToast(error, 'error');
        else setOperations(data ?? []);
    }, []);

    useFocusEffect(
        useCallback(() => {
            flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
            setLoading(true);
            setPage(1);
            loadOperations().finally(() => setLoading(false));
        }, [loadOperations])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        setPage(1);
        await loadOperations();
        setRefreshing(false);
    };

    const handleConfirmComplete = async () => {
        if (!confirmItem) return;
        const item = confirmItem;
        setCompletingId(item.id);
        setConfirmItem(null);
        const { error } = await completeOperation(item.id);
        setCompletingId(null);
        if (error) {
            showToast(error, 'error');
            return;
        }
        showToast(`"${item.part_name}" işi tamamlandı.`, 'success');
        setOperations((prev) => prev.filter((op) => op.id !== item.id));
    };

    const paginatedData = operations.slice(0, page * PAGE_SIZE);
    const hasMore = paginatedData.length < operations.length;

    const renderItem = ({ item }) => {
        const isContinue = item.last_action === 'continue';
        const accent = isContinue ? '#d97706' : '#1a7f4b';
        const isCompleting = completingId === item.id;

        return (
            <View style={[styles.card, shadow.soft]}>
                <View style={styles.cardHeader}>
                    <View style={[styles.statusDot, { backgroundColor: accent }]} />
                    <Text style={[styles.statusLabel, { color: accent }]}>
                        {isContinue ? 'Devam Ediyor' : 'İşleme Alındı'}
                    </Text>
                    <Text style={styles.date}>{formatDate(item.updated_at)}</Text>
                </View>
                <Text style={styles.partName}>{item.part_name}</Text>
                <Text style={styles.machineName}>{item.machine_name} Makinası</Text>
                <Pressable
                    style={[styles.completeButton, isCompleting && styles.completeButtonDisabled]}
                    onPress={() => setConfirmItem(item)}
                    disabled={isCompleting}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.part_name} işini bitir`}
                >
                    <Text style={styles.completeButtonText}>İşi Bitirdim</Text>
                </Pressable>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <FlatList
                ref={flatListRef}
                data={paginatedData}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={colors.primary}
                    />
                }
                onEndReached={() => {
                    if (hasMore) setPage((p) => p + 1);
                }}
                onEndReachedThreshold={0.3}
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            title="Aktif işleminiz yok"
                            description="Parça QR kodunu okutarak işleme başlayabilirsiniz."
                        />
                    ) : null
                }
            />
            <LoadingOverlay visible={loading} />

            <ConfirmModal
                visible={!!confirmItem}
                title="İşi Bitir"
                message={confirmItem ? `"${confirmItem.part_name}" parçasını bitirdiğinizi onaylıyor musunuz?` : ''}
                confirmLabel="Evet, Bitirdim"
                cancelLabel="Vazgeç"
                confirmDanger
                onConfirm={handleConfirmComplete}
                onCancel={() => setConfirmItem(null)}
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
        padding: 16,
        flexGrow: 1,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    statusLabel: {
        fontSize: 12,
        fontWeight: '700',
        flex: 1,
    },
    date: {
        fontSize: 11,
        color: colors.textSecondary,
    },
    partName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 3,
    },
    machineName: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 10,
    },
    completeButton: {
        alignSelf: 'flex-start',
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: radius.md,
        backgroundColor: '#dc2626',
    },
    completeButtonDisabled: {
        backgroundColor: colors.border,
    },
    completeButtonText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#ffffff',
    },
});
