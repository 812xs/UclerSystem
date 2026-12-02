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
import { getAllParts, updatePart, deletePart } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function PartListScreen({ navigation }) {
    const [parts, setParts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [editTarget, setEditTarget] = useState(null);
    const [editName, setEditName] = useState('');
    const [editDrawing, setEditDrawing] = useState('');
    const [editLoading, setEditLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const loadParts = useCallback(async () => {
        const { data, error } = await getAllParts();
        if (error) showToast(error, 'error');
        else setParts(data);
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

    const handleEditConfirm = async () => {
        if (!editName.trim()) {
            showToast('Parça adı boş olamaz.', 'warning');
            return;
        }
        if (!editDrawing.trim()) {
            showToast('Resim numarası boş olamaz.', 'warning');
            return;
        }
        setEditLoading(true);
        const { error } = await updatePart(editTarget.id, editName.trim(), editDrawing.trim());
        setEditLoading(false);
        if (error) {
            showToast(error, 'error');
            return;
        }
        setParts((prev) =>
            prev.map((p) =>
                p.id === editTarget.id
                    ? { ...p, name: editName.trim(), drawing_number: editDrawing.trim() }
                    : p
            )
        );
        setEditTarget(null);
        showToast('Parça güncellendi.', 'success');
    };

    const handleDeleteConfirm = async () => {
        setDeleteLoading(true);
        const { error } = await deletePart(deleteTarget.id);
        setDeleteLoading(false);
        if (error) {
            showToast(error, 'error');
            setDeleteTarget(null);
            return;
        }
        setParts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setDeleteTarget(null);
        showToast('Parça silindi.', 'success');
    };

    const renderPart = ({ item }) => (
        <View style={[styles.card, shadow.soft]}>
            <View style={styles.iconWrap}>
                <Text style={styles.iconText}>P</Text>
            </View>
            <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.drawing}>Resim No: {item.drawing_number}</Text>
            </View>
            <View style={styles.actions}>
                <Pressable
                    style={styles.actionBtn}
                    onPress={() =>
                        navigation.navigate('QrDetail', {
                            value: item.qr_value,
                            label: item.name,
                            sublabel: `Resim No: ${item.drawing_number}`,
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
                        setEditDrawing(item.drawing_number);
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
                renderItem={renderPart}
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

            <ConfirmModal
                visible={!!editTarget}
                title="Parça Düzenle"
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
                    placeholder="Parça Adı"
                    placeholderTextColor={colors.textSecondary}
                    autoCapitalize="words"
                    returnKeyType="next"
                />
                <TextInput
                    style={styles.editInput}
                    value={editDrawing}
                    onChangeText={setEditDrawing}
                    placeholder="Resim Numarası"
                    placeholderTextColor={colors.textSecondary}
                    autoCapitalize="characters"
                    returnKeyType="done"
                    onSubmitEditing={handleEditConfirm}
                />
            </ConfirmModal>

            <ConfirmModal
                visible={!!deleteTarget}
                title="Parça Sil"
                message={deleteTarget ? `"${deleteTarget.name}" adlı parçayı silmek istediğinize emin misiniz?` : ''}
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
        marginBottom: 12,
    },
});
