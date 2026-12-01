import React, { useCallback, useState } from 'react';
import {
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getWorkerMachines } from '../../services/workerService';
import { colors, radius, shadow } from '../../theme';

const PAGE_SIZE = 25;

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

export default function WorkerMachinesScreen() {
    const [machines, setMachines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [page, setPage] = useState(1);

    const loadMachines = useCallback(async () => {
        const { data, error } = await getWorkerMachines();
        if (error) showToast(error, 'error');
        else setMachines(data ?? []);
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            setPage(1);
            loadMachines().finally(() => setLoading(false));
        }, [loadMachines])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        setPage(1);
        await loadMachines();
        setRefreshing(false);
    };

    const paginatedData = machines.slice(0, page * PAGE_SIZE);
    const hasMore = paginatedData.length < machines.length;

    const renderItem = ({ item }) => (
        <View style={[styles.card, shadow.soft]}>
            <View style={styles.iconWrap}>
                <Text style={styles.iconText}>M</Text>
            </View>
            <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.date}>Eklenme: {formatDate(item.assigned_at)}</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <FlatList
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
                            title="Henüz makina eklenmedi"
                            description="Ana sayfadan Makina QR Okut butonuna basarak makinalarınızı ekleyebilirsiniz."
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
    list: {
        padding: 16,
        flexGrow: 1,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 10,
    },
    iconWrap: {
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
    iconText: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.primary,
    },
    info: {
        flex: 1,
    },
    name: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 3,
    },
    date: {
        fontSize: 12,
        color: colors.textSecondary,
    },
});
