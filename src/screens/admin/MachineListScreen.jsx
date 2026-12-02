import React, { useCallback, useState } from 'react';
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import PlusIcon from '../../assets/icons/PlusIcon';
import EditIcon from '../../assets/icons/EditIcon';
import TrashIcon from '../../assets/icons/TrashIcon';
import QrIcon from '../../assets/icons/QrIcon';
import ConfirmModal from '../../components/ConfirmModal';
import EmptyState from '../../components/EmptyState';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getAllMachines, updateMachine, deleteMachine } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function MachineListScreen({ navigation }) {
    const [machines, setMachines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [editTarget, setEditTarget] = useState(null);
    const [editName, setEditName] = useState('');
    const [editLoading, setEditLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const loadMachines = useCallback(async () => {
        const { data, error } = await getAllMachines();
        if (error) showToast(error, 'error');
        else setMachines(data);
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

    const handleEditConfirm = async () => {
        if (!editName.trim()) {
            showToast('Makina adı boş olamaz.', 'warning');
            return;
        }
        setEditLoading(true);
        const { error } = await updateMachine(editTarget.id, editName.trim());
        setEditLoading(false);
        if (error) {
            showToast(error, 'error');
            return;
        }
        setMachines((prev) =>
            prev.map((m) => (m.id === editTarget.id ? { ...m, name: editName.trim() } : m))
        );
        setEditTarget(null);
        showToast('Makina güncellendi.', 'success');
    };

    const handleDeleteConfirm = async () => {
        setDeleteLoading(true);
        const { error } = await deleteMachine(deleteTarget.id);
        setDeleteLoading(false);
        if (error) {
            showToast(error, 'error');
            setDeleteTarget(null);
            return;
        }
        setMachines((prev) => prev.filter((m) => m.id !== deleteTarget.id));
        setDeleteTarget(null);
        showToast('Makina silindi.', 'success');
    };

    const renderMachine = ({ item }) => (
        <View style={[styles.card, shadow.soft]}>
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
            <View style={styles.actions}>
                <Pressable
                    style={styles.actionBtn}
                    onPress={() =>
                        navigation.navigate('QrDetail', {
                            value: item.qr_value,
                            label: item.name,
                            sublabel: 'Makina QR Kodu',
                        })
                    }
                    accessibilityRole="button"
                    accessibilityLabel="QR Kod"
                >
                    <QrIcon size={18} color={colors.primary} />
                </Pressable>
                <Pressable
                    style={styles.actionBtn}
                    onPress={() => {
                        setEditName(item.name);
                        setEditTarget(item);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Düzenle"
                >
                    <EditIcon size={18} color={colors.text} />
                </Pressable>
                <Pressable
                    style={[styles.actionBtn, styles.actionBtnDanger]}
                    onPress={() => setDeleteTarget(item)}
                    accessibilityRole="button"
                    accessibilityLabel="Sil"
                >
                    <TrashIcon size={18} color="#dc2626" />
                </Pressable>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <Pressable
                style={styles.addButton}
                onPress={() => navigation.navigate('CreateMachine')}
                accessibilityRole="button"
            >
                <View style={styles.addButtonRow}>
                    <PlusIcon size={20} color={colors.white} />
                    <Text style={[styles.addButtonText, { marginLeft: 8 }]}>Yeni Makina Ekle</Text>
                </View>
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

            <ConfirmModal
                visible={!!editTarget}
                title="Makina Düzenle"
                confirmLabel="Kaydet"
                cancelLabel="Vazgeç"
                loading={editLoading}
                onConfirm={handleEditConfirm}
                onCancel={() => setEditTarget(null)}
            >
                <TextInput
                    style={styles.editInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Makina Adı"
                    placeholderTextColor={colors.textSecondary}
                    autoCapitalize="words"
                    returnKeyType="done"
                    onSubmitEditing={handleEditConfirm}
                />
            </ConfirmModal>

            <ConfirmModal
                visible={!!deleteTarget}
                title="Makina Sil"
                message={deleteTarget ? `"${deleteTarget.name}" adlı makineyi silmek istediğinize emin misiniz?` : ''}
                confirmLabel="Evet, Sil"
                cancelLabel="Vazgeç"
                confirmDanger
                loading={deleteLoading}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setDeleteTarget(null)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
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
    addButtonRow: {
        flexDirection: 'row',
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
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    actionBtn: {
        width: 36,
        height: 36,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.backgroundSecondary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionBtnDanger: {
        borderColor: '#fecaca',
        backgroundColor: '#fff5f5',
    },
    editInput: {
        height: 48,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        fontSize: 15,
        color: colors.text,
        backgroundColor: colors.backgroundSecondary,
        marginBottom: 16,
    },
});
