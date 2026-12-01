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

import FadeInView from '../../components/FadeInView';
import PlusIcon from '../../assets/icons/PlusIcon';
import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getAllWorkers } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function WorkerListScreen({ navigation }) {
    const [workers, setWorkers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadWorkers = useCallback(async () => {
        const { data, error } = await getAllWorkers();
        if (error) {
            showToast(error, 'error');
        } else {
            setWorkers(data);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadWorkers().finally(() => setLoading(false));
        }, [loadWorkers])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadWorkers();
        setRefreshing(false);
    };

    const renderWorker = ({ item }) => (
        <Pressable
            style={[styles.card, shadow.soft]}
            onPress={() =>
                navigation.navigate('QrDetail', {
                    value: item.qr_value,
                    label: item.full_name,
                    sublabel: 'Çalışan QR Kodu',
                })
            }
            accessibilityRole="button"
        >
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                    {item.full_name.charAt(0).toUpperCase()}
                </Text>
            </View>
            <View style={styles.info}>
                <Text style={styles.name}>{item.full_name}</Text>
                <Text style={styles.date}>
                    {new Date(item.created_at).toLocaleDateString('tr-TR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                    })}
                </Text>
            </View>
            <Text style={styles.qrHint}>QR</Text>
        </Pressable>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <Pressable
                style={styles.addButton}
                onPress={() => navigation.navigate('CreateWorker')}
                accessibilityRole="button"
            >
                <View style={styles.addButtonRow}>
                    <PlusIcon size={20} color={colors.white} />
                    <Text style={[styles.addButtonText, { marginLeft: 8 }]}>Yeni Çalışan Ekle</Text>
                </View>
            </Pressable>

            <FlatList
                data={workers}
                keyExtractor={(item) => item.id}
                renderItem={(info) => (
                    <FadeInView delay={Math.min(info.index, 8) * 110}>{renderWorker(info)}</FadeInView>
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
                            title="Henüz çalışan eklenmedi"
                            description="Yeni Çalışan Ekle butonuna basarak işçi oluşturabilirsiniz."
                        />
                    ) : null
                }
            />
            <LoadingOverlay visible={loading} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    addButtonRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    addButton: {
        margin: 20,
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addButtonText: {
        ...typography.button,
        color: colors.white,
    },
    list: {
        paddingHorizontal: 20,
        paddingBottom: 24,
        flexGrow: 1,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 10,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    avatarText: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.white,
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
    qrHint: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
});
