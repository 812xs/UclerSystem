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

import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getAllMachines } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function MachineListScreen({ navigation }) {
    const [machines, setMachines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadMachines = useCallback(async () => {
        const { data, error } = await getAllMachines();
        if (error) {
            showToast(error, 'error');
        } else {
            setMachines(data);
        }
    }, []);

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
        <Pressable
            style={[styles.card, shadow.soft]}
            onPress={() =>
                navigation.navigate('QrDetail', {
                    value: item.qr_token,
                    label: item.name,
                    sublabel: 'Makina QR Kodu',
                })
            }
            accessibilityRole="button"
        >
            <View style={styles.iconWrap}>
                <Text style={styles.iconText}>M</Text>
            </View>
            <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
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
                onPress={() => navigation.navigate('CreateMachine')}
                accessibilityRole="button"
            >
                <Text style={styles.addButtonText}>+ Yeni Makina Ekle</Text>
            </Pressable>

            <FlatList
                data={machines}
                keyExtractor={(item) => item.id}
                renderItem={renderMachine}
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
                            description="Yeni Makina Ekle butonuna basarak makina oluşturabilirsiniz."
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
