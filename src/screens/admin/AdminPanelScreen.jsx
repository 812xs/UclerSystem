import React, { useCallback, useState } from 'react';
import {
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import ChevronRightIcon from '../../assets/icons/ChevronRightIcon';
import FadeInView from '../../components/FadeInView';
import LoadingOverlay from '../../components/LoadingOverlay';
import QrCodeCard from '../../components/QrCodeCard';
import { showToast } from '../../components/Toast';
import {
    createAdmin,
    getAdmins,
    createWorker,
    createMachine,
    createPart,
    getActiveOperations,
} from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

const MENU_ITEMS = [
    {
        key: 'workers',
        label: 'Çalışanlar',
        description: 'Çalışan ekle ve QR kodlarını görüntüle',
        screen: 'WorkerList',
        accentColor: '#1677FF',
    },
    {
        key: 'machines',
        label: 'Makinalar',
        description: 'Makina ekle ve QR kodlarını görüntüle',
        screen: 'MachineList',
        accentColor: '#0956C7',
    },
    {
        key: 'parts',
        label: 'Parçalar',
        description: 'Parça ekle ve QR kodlarını görüntüle',
        screen: 'PartList',
        accentColor: '#172B4D',
    },
    {
        key: 'operations',
        label: 'Aktif Üretimler',
        description: 'Anlık üretim durumunu takip et',
        screen: 'ActiveOperations',
        accentColor: '#1a7f4b',
    },
    {
        key: 'completed',
        label: 'Geçmiş Üretimler',
        description: 'Tamamlanan tüm parça işlemlerini görüntüle',
        screen: 'CompletedOperations',
        accentColor: '#6b7280',
    },
    {
        key: 'forms',
        label: 'Alınan Formlar',
        description: 'Mesai, izin ve durum raporlarını yönet',
        screen: 'ReceivedForms',
        accentColor: '#b45309',
    },
];

function CreateAdminModal({ visible, onClose, onCreated }) {
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        if (!name.trim() || !password.trim()) {
            showToast('Ad ve şifre zorunludur.', 'warning');
            return;
        }
        setLoading(true);
        const { data, error } = await createAdmin(name.trim(), password.trim());
        setLoading(false);
        if (error) {
            showToast(error, 'error');
            return;
        }
        showToast(`"${name.trim()}" yönetici olarak eklendi.`, 'success');
        setName('');
        setPassword('');
        onCreated(data);
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable style={[styles.modalSheet, shadow.soft]} onPress={() => {}}>
                    <View style={styles.modalHandle} />
                    <Text style={styles.modalTitle}>Yönetici Ekle</Text>

                    <Text style={styles.inputLabel}>Ad Soyad <Text style={styles.required}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        value={name}
                        onChangeText={setName}
                        placeholder="Yönetici adı"
                        placeholderTextColor={colors.textSecondary}
                        autoCapitalize="words"
                        returnKeyType="next"
                    />

                    <Text style={styles.inputLabel}>Şifre <Text style={styles.required}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Şifre"
                        placeholderTextColor={colors.textSecondary}
                        secureTextEntry
                        returnKeyType="done"
                        onSubmitEditing={handleCreate}
                    />

                    <Pressable
                        style={styles.createButton}
                        onPress={handleCreate}
                        disabled={loading}
                        accessibilityRole="button"
                    >
                        <Text style={styles.createButtonText}>Oluştur</Text>
                    </Pressable>
                    <LoadingOverlay visible={loading} />
                </Pressable>
            </Pressable>
        </Modal>
    );
}

function AdminQrModal({ visible, admin, onClose }) {
    if (!admin) return null;
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable style={[styles.qrSheet, shadow.soft]} onPress={() => {}}>
                    <Text style={styles.modalTitle}>{admin.full_name}</Text>
                    <Text style={styles.modalSubtitle}>Yönetici QR Kodu</Text>
                    <QrCodeCard value={admin.qr_token} label={admin.full_name} />
                    <Pressable style={styles.closeButton} onPress={onClose} accessibilityRole="button">
                        <Text style={styles.closeButtonText}>Kapat</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

export default function AdminPanelScreen({ navigation }) {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [createModalVisible, setCreateModalVisible] = useState(false);
    const [selectedAdmin, setSelectedAdmin] = useState(null);

    const loadAdmins = useCallback(async () => {
        const { data, error } = await getAdmins();
        if (error) showToast(error, 'error');
        else setAdmins(data ?? []);
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadAdmins().finally(() => setLoading(false));
        }, [loadAdmins])
    );

    const handleAdminCreated = (data) => {
        setCreateModalVisible(false);
        setAdmins((prev) => [data, ...prev]);
        setSelectedAdmin(data);
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.pageTitle}>Yönetim Paneli</Text>

                {/* Yönetim Menüsü */}
                <Text style={styles.sectionLabel}>İşlemler</Text>
                {MENU_ITEMS.map((item, index) => (
                    <FadeInView key={item.key} delay={index * 100}>
                        <Pressable
                            style={[styles.menuCard, shadow.soft]}
                            onPress={() => navigation.navigate(item.screen)}
                            accessibilityRole="button"
                            accessibilityLabel={item.label}
                        >
                            <View style={[styles.menuAccent, { backgroundColor: item.accentColor }]} />
                            <View style={styles.menuContent}>
                                <Text style={styles.menuLabel}>{item.label}</Text>
                                <Text style={styles.menuDescription}>{item.description}</Text>
                            </View>
                            <ChevronRightIcon size={22} color={colors.textSecondary} />
                        </Pressable>
                    </FadeInView>
                ))}

                {/* Yöneticiler */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionLabel}>Yöneticiler</Text>
                    <Pressable
                        style={styles.addButton}
                        onPress={() => setCreateModalVisible(true)}
                        accessibilityRole="button"
                    >
                        <Text style={styles.addButtonText}>+ Ekle</Text>
                    </Pressable>
                </View>

                {!loading && admins.length === 0 && (
                    <View style={styles.emptySection}>
                        <Text style={styles.emptyText}>Henüz yönetici eklenmedi.</Text>
                    </View>
                )}

                {admins.map((admin, index) => (
                    <FadeInView key={admin.id} delay={MENU_ITEMS.length * 100 + index * 80}>
                        <Pressable
                            style={[styles.adminCard, shadow.soft]}
                            onPress={() => setSelectedAdmin(admin)}
                            accessibilityRole="button"
                            accessibilityLabel={`${admin.full_name} QR kodunu görüntüle`}
                        >
                            <View style={styles.adminAvatar}>
                                <Text style={styles.adminAvatarText}>
                                    {admin.full_name.charAt(0).toUpperCase()}
                                </Text>
                            </View>
                            <View style={styles.adminInfo}>
                                <Text style={styles.adminName}>{admin.full_name}</Text>
                                <Text style={styles.adminRole}>Yönetici</Text>
                            </View>
                            <Text style={styles.qrHint}>QR</Text>
                        </Pressable>
                    </FadeInView>
                ))}
            </ScrollView>

            <LoadingOverlay visible={loading} />

            <CreateAdminModal
                visible={createModalVisible}
                onClose={() => setCreateModalVisible(false)}
                onCreated={handleAdminCreated}
            />

            <AdminQrModal
                visible={!!selectedAdmin}
                admin={selectedAdmin}
                onClose={() => setSelectedAdmin(null)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scroll: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 32,
    },
    pageTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text,
        marginBottom: 20,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 24,
        marginBottom: 12,
    },
    sectionLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 12,
        marginTop: 8,
    },
    addButton: {
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
        backgroundColor: colors.background,
    },
    addButtonText: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.primary,
    },
    menuCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 10,
        overflow: 'hidden',
    },
    menuAccent: {
        width: 5,
        alignSelf: 'stretch',
    },
    menuContent: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 14,
    },
    menuLabel: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 2,
    },
    menuDescription: {
        fontSize: 12,
        color: colors.textSecondary,
        lineHeight: 17,
    },
    emptySection: {
        paddingVertical: 16,
        alignItems: 'center',
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 10,
    },
    emptyText: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    adminCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 10,
    },
    adminAvatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    adminAvatarText: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.white,
    },
    adminInfo: {
        flex: 1,
    },
    adminName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 2,
    },
    adminRole: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    qrHint: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
        paddingHorizontal: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'flex-end',
    },
    modalSheet: {
        backgroundColor: colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 20,
        paddingBottom: 36,
        paddingTop: 12,
    },
    modalHandle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.border,
        alignSelf: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 4,
    },
    modalSubtitle: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 6,
        marginTop: 14,
    },
    required: {
        color: '#dc2626',
    },
    input: {
        height: 50,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        fontSize: 15,
        color: colors.text,
        backgroundColor: colors.backgroundSecondary,
    },
    createButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 24,
    },
    createButtonText: {
        ...typography.button,
        color: colors.white,
    },
    qrSheet: {
        backgroundColor: colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 20,
        paddingBottom: 36,
        paddingTop: 20,
        alignItems: 'center',
    },
    closeButton: {
        marginTop: 16,
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        height: 48,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
});
