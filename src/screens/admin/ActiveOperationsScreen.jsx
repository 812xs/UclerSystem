import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { supabase } from '../../lib/supabase';
import { getActiveOperations } from '../../services/adminService';
import { colors, radius, shadow } from '../../theme';

export default function ActiveOperationsScreen() {
    const [operations, setOperations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const channelRef = useRef(null);

    const loadOperations = useCallback(async () => {
        const { data, error } = await getActiveOperations();
        if (error) {
            showToast(error, 'error');
        } else {
            setOperations(data);
        }
    }, []);

    useEffect(() => {
        setLoading(true);
        loadOperations().finally(() => setLoading(false));

        channelRef.current = supabase
            .channel('part_operations_realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'part_operations' },
                () => {
                    loadOperations();
                }
            )
            .subscribe();

        return () => {
            if (channelRef.current) {
                supabase.removeChannel(channelRef.current);
            }
        };
    }, [loadOperations]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadOperations();
        setRefreshing(false);
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        }) + ' ' + date.toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const renderOperation = ({ item }) => (
        <View style={[styles.card, shadow.soft]}>
            <View style={styles.cardHeader}>
                <View style={styles.statusDot} />
                <Text style={styles.statusLabel}>İşlemde</Text>
                <Text style={styles.updatedAt}>{formatDate(item.updated_at)}</Text>
            </View>

            <Text style={styles.partName}>{item.parts?.name}</Text>
            <Text style={styles.drawingNumber}>Resim No: {item.parts?.drawing_number}</Text>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>İşçi</Text>
                    <Text style={styles.infoValue}>{item.users?.full_name}</Text>
                </View>
                <View style={styles.infoSeparator} />
                <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Makina</Text>
                    <Text style={styles.infoValue}>{item.machines?.name}</Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <View style={styles.realtimeBadge}>
                <View style={styles.realtimeDot} />
                <Text style={styles.realtimeText}>Canlı takip aktif</Text>
            </View>

            <FlatList
                data={operations}
                keyExtractor={(item) => item.id}
                renderItem={renderOperation}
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
                            title="Aktif işlem yok"
                            description="Şu anda işleme alınmış herhangi bir parça bulunmuyor."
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
        backgroundColor: colors.backgroundSecondary,
    },
    realtimeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    realtimeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#1a7f4b',
        marginRight: 8,
    },
    realtimeText: {
        fontSize: 13,
        color: '#1a7f4b',
        fontWeight: '600',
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
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#1a7f4b',
        marginRight: 6,
    },
    statusLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#1a7f4b',
        flex: 1,
    },
    updatedAt: {
        fontSize: 11,
        color: colors.textSecondary,
    },
    partName: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 3,
    },
    drawingNumber: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginVertical: 14,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoItem: {
        flex: 1,
    },
    infoSeparator: {
        width: 1,
        height: 32,
        backgroundColor: colors.border,
        marginHorizontal: 16,
    },
    infoLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 3,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
    },
});
