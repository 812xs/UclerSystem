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
import { getAllParts } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function PartListScreen({ navigation }) {
    const [parts, setParts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadParts = useCallback(async () => {
        const { data, error } = await getAllParts();
        if (error) {
            showToast(error, 'error');
        } else {
            setParts(data);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadParts().finally(() => setLoading(false));
        }, [loadParts])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadParts();
        setRefreshing(false);
    };

    const renderPart = ({ item }) => (
        <Pressable
            style={[styles.card, shadow.soft]}
            onPress={() =>
                navigation.navigate('QrDetail', {
                    value: item.qr_value,
                    label: item.name,
                    sublabel: `Resim No: ${item.drawing_number}`,
                })
            }
            accessibilityRole="button"
        >
            <View style={styles.iconWrap}>
                <Text style={styles.iconText}>P</Text>
            </View>
            <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.drawing}>Resim No: {item.drawing_number}</Text>
            </View>
            <Text style={styles.qrHint}>QR</Text>
        </Pressable>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <Pressable
                style={styles.addButton}
                onPress={() => navigation.navigate('CreatePart')}
                accessibilityRole="button"
            >
                <View style={styles.addButtonRow}>
                    <PlusIcon size={20} color={colors.white} />
                    <Text style={[styles.addButtonText, { marginLeft: 8 }]}>Yeni Parça Ekle</Text>
                </View>
            </Pressable>

            <FlatList
                data={parts}
                keyExtractor={(item) => item.id}
                renderItem={(info) => (
                    <FadeInView delay={Math.min(info.index, 8) * 110}>{renderPart(info)}</FadeInView>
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
                            title="Henüz parça eklenmedi"
                            description="Yeni Parça Ekle butonuna basarak parça oluşturabilirsiniz."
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
        color: '#172B4D',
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
    drawing: {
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
