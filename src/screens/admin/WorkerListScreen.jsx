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
import { getAllWorkers, updateWorker, deleteWorker } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function WorkerListScreen({ navigation }) {
    const [workers, setWorkers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [editTarget, setEditTarget] = useState(null);
    const [editName, setEditName] = useState('');
    const [editLoading, setEditLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const loadWorkers = useCallback(async () => {
        const { data, error } = await getAllWorkers();
        if (error) showToast(error, 'error');
        else setWorkers(data);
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

    const handleEditConfirm = async () => {
        if (!editName.trim()) {
            showToast('Ad soyad boş olamaz.', 'warning');
            return;
        }
        setEditLoading(true);
        const { error } = await updateWorker(editTarget.id, editName.trim());
        setEditLoading(false);
        if (error) {
            showToast(error, 'error');
            return;
        }
        setWorkers((prev) =>
            prev.map((w) => (w.id === editTarget.id ? { ...w, full_name: editName.trim() } : w))
        );
        setEditTarget(null);
        showToast('Çalışan güncellendi.', 'success');
    };

    const handleDeleteConfirm = async () => {
        setDeleteLoading(true);
        const { error } = await deleteWorker(deleteTarget.id);
        setDeleteLoading(false);
        if (error) {
            showToast(error, 'error');
            setDeleteTarget(null);
            return;
        }
        setWorkers((prev) => prev.filter((w) => w.id !== deleteTarget.id));
        setDeleteTarget(null);
        showToast('Çalışan silindi.', 'success');
    };

    const renderWorker = ({ item }) => (
        <View style={[styles.card, shadow.soft]}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.full_name.charAt(0).toUpperCase()}</Text>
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
            <View style={styles.actions}>
                <Pressable
                    style={styles.actionBtn}
                    onPress={() =>
                        navigation.navigate('QrDetail', {
                            value: item.qr_value,
                            label: item.full_name,
                            sublabel: 'Çalışan QR Kodu',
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
                        setEditName(item.full_name);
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
                renderItem={renderWorker}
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

            {/* Düzenle Modal */}
            <ConfirmModal
                visible={!!editTarget && !editLoading}
                title="Çalışanı Düzenle"
                message=""
                confirmLabel="Kaydet"
                cancelLabel="Vazgeç"
                onConfirm={handleEditConfirm}
                onCancel={() => setEditTarget(null)}
            >
                <TextInput
                    style={styles.editInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Ad Soyad"
                    placeholderTextColor={colors.textSecondary}
                    autoCapitalize="words"
                    returnKeyType="done"
                    onSubmitEditing={handleEditConfirm}
                />
            </ConfirmModal>

            {/* Sil Modal */}
            <ConfirmModal
                visible={!!deleteTarget}
                title="Çalışanı Sil"
                message={deleteTarget ? `"${deleteTarget.full_name}" adlı çalışanı silmek istediğinize emin misiniz?` : ''}
                confirmLabel="Evet, Sil"
                cancelLabel="Vazgeç"
                confirmDanger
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
        marginBottom: 4,
    },
});
