import React, { useCallback, useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    Pressable,
    View,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import FadeInView from '../../components/FadeInView';
import LoadingOverlay from '../../components/LoadingOverlay';
import ConfirmModal from '../../components/ConfirmModal';
import { showToast } from '../../components/Toast';
import {
    getWorkerProfile,
    changePassword,
    getAuthorizedDevices,
    addAuthorizedDevice,
    removeAuthorizedDevice,
} from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import appJson from '../../../app.json';
import { colors, radius, shadow, typography } from '../../theme';
import TrashIcon from '../../assets/icons/TrashIcon';

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatDateTime(dateString) {
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

function AvatarBlock({ name }) {
    const initials = name
        ? name.split(' ').map((w) => w.charAt(0).toUpperCase()).slice(0, 2).join('')
        : '?';

    return (
        <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
            </View>
        </View>
    );
}

export default function AccountScreen() {
    const signOut = useAuthStore((s) => s.signOut);
    const profile = useAuthStore((s) => s.user);
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [changingPassword, setChangingPassword] = useState(false);

    const [devices, setDevices] = useState([]);
    const [devicesLoading, setDevicesLoading] = useState(false);
    const [addDeviceToken, setAddDeviceToken] = useState('');
    const [addDeviceLoading, setAddDeviceLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const isAdmin = profile?.role === 'admin';

    const loadProfile = useCallback(async () => {
        const { data, error } = await getWorkerProfile();
        if (error) showToast(error, 'error');
        else setProfileData(data);
    }, []);

    const loadDevices = useCallback(async () => {
        if (!isAdmin) return;
        setDevicesLoading(true);
        const { data, error } = await getAuthorizedDevices();
        setDevicesLoading(false);
        if (error) showToast(error, 'error');
        else setDevices(data ?? []);
    }, [isAdmin]);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            Promise.all([loadProfile(), loadDevices()]).finally(() => setLoading(false));
        }, [loadProfile, loadDevices])
    );

    const handleChangePassword = async () => {
        if (!currentPassword.trim() || !newPassword.trim()) {
            showToast('Mevcut ve yeni şifre zorunludur.', 'warning');
            return;
        }
        if (newPassword.length < 4) {
            showToast('Yeni şifre en az 4 karakter olmalıdır.', 'warning');
            return;
        }
        setChangingPassword(true);
        const { error } = await changePassword(currentPassword, newPassword);
        setChangingPassword(false);
        if (error) {
            showToast(error, 'error');
            return;
        }
        showToast('Şifreniz başarıyla değiştirildi.', 'success');
        setCurrentPassword('');
        setNewPassword('');
    };

    const handleAddDevice = async () => {
        if (!addDeviceToken.trim()) {
            showToast('Cihaz kodu boş olamaz.', 'warning');
            return;
        }
        setAddDeviceLoading(true);
        const { error } = await addAuthorizedDevice(addDeviceToken.trim());
        setAddDeviceLoading(false);
        if (error) {
            showToast(error, 'error');
            return;
        }
        setAddDeviceToken('');
        showToast('Cihaz yetkilendirildi.', 'success');
        loadDevices();
    };

    const handleDeleteDevice = async () => {
        setDeleteLoading(true);
        const { error } = await removeAuthorizedDevice(deleteTarget.id);
        setDeleteLoading(false);
        if (error) {
            showToast(error, 'error');
            setDeleteTarget(null);
            return;
        }
        setDevices((prev) => prev.filter((d) => d.id !== deleteTarget.id));
        setDeleteTarget(null);
        showToast('Cihaz kaldırıldı.', 'success');
    };

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <FadeInView delay={0}>
                    <View style={[styles.card, shadow.soft]}>
                        <AvatarBlock name={profileData?.full_name ?? profile?.full_name ?? ''} />
                        <Text style={styles.profileName}>{profileData?.full_name ?? profile?.full_name ?? '—'}</Text>
                        <Text style={styles.profileRole}>
                            {(profileData?.role ?? profile?.role) === 'admin' ? 'Yönetici' : 'Çalışan'}
                        </Text>
                        <View style={styles.divider} />
                        <View style={styles.profileMeta}>
                            <Text style={styles.metaLabel}>Kayıt Tarihi</Text>
                            <Text style={styles.metaValue}>
                                {profileData?.created_at ? formatDate(profileData.created_at) : '—'}
                            </Text>
                        </View>
                    </View>
                </FadeInView>

                {isAdmin && (
                    <FadeInView delay={80}>
                        <View style={[styles.card, shadow.soft]}>
                            <Text style={styles.cardTitle}>Yetkilendirilen Cihazlar</Text>
                            <Text style={styles.cardDesc}>
                                Masaüstü uygulamasında görüntülenen QR kodu okutarak cihaz ekleyebilirsiniz.
                            </Text>

                            <View style={styles.addDeviceRow}>
                                <TextInput
                                    style={[styles.input, styles.addDeviceInput]}
                                    value={addDeviceToken}
                                    onChangeText={setAddDeviceToken}
                                    placeholder="Cihaz kodu"
                                    placeholderTextColor={colors.textSecondary}
                                    autoCapitalize="none"
                                    returnKeyType="done"
                                    onSubmitEditing={handleAddDevice}
                                />
                                <Pressable
                                    style={[styles.addDeviceBtn, addDeviceLoading && styles.buttonDisabled]}
                                    onPress={handleAddDevice}
                                    disabled={addDeviceLoading}
                                    accessibilityRole="button"
                                >
                                    {addDeviceLoading
                                        ? <ActivityIndicator color={colors.white} size="small" />
                                        : <Text style={styles.addDeviceBtnText}>Ekle</Text>
                                    }
                                </Pressable>
                            </View>

                            {devicesLoading ? (
                                <View style={styles.devicesLoading}>
                                    <ActivityIndicator color={colors.primary} size="small" />
                                </View>
                            ) : devices.length === 0 ? (
                                <View style={styles.emptyDevices}>
                                    <Text style={styles.emptyDevicesText}>Henüz yetkilendirilmiş cihaz yok.</Text>
                                </View>
                            ) : (
                                <View style={styles.deviceList}>
                                    {devices.map((device, index) => (
                                        <View key={device.id}>
                                            {index > 0 && <View style={styles.statDivider} />}
                                            <View style={styles.deviceRow}>
                                                <View style={styles.deviceInfo}>
                                                    <Text style={styles.deviceName}>{device.device_name ?? 'Bilinmeyen Cihaz'}</Text>
                                                    <Text style={styles.deviceDate}>{formatDateTime(device.created_at)}</Text>
                                                </View>
                                                <Pressable
                                                    style={styles.deviceDeleteBtn}
                                                    onPress={() => setDeleteTarget(device)}
                                                    accessibilityRole="button"
                                                    accessibilityLabel="Cihazı kaldır"
                                                >
                                                    <TrashIcon size={16} color="#dc2626" />
                                                </Pressable>
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>
                    </FadeInView>
                )}

                <FadeInView delay={isAdmin ? 160 : 80}>
                    <View style={[styles.card, shadow.soft]}>
                        <Text style={styles.cardTitle}>Şifre Değiştir</Text>

                        <Text style={styles.inputLabel}>Mevcut Şifre <Text style={styles.required}>*</Text></Text>
                        <TextInput
                            style={styles.input}
                            value={currentPassword}
                            onChangeText={setCurrentPassword}
                            placeholder="Mevcut şifreniz"
                            placeholderTextColor={colors.textSecondary}
                            secureTextEntry
                            returnKeyType="next"
                        />

                        <Text style={styles.inputLabel}>Yeni Şifre <Text style={styles.required}>*</Text></Text>
                        <TextInput
                            style={styles.input}
                            value={newPassword}
                            onChangeText={setNewPassword}
                            placeholder="Yeni şifreniz (en az 4 karakter)"
                            placeholderTextColor={colors.textSecondary}
                            secureTextEntry
                            returnKeyType="done"
                            onSubmitEditing={handleChangePassword}
                        />

                        <Pressable
                            style={[styles.changePasswordButton, changingPassword && styles.buttonDisabled]}
                            onPress={handleChangePassword}
                            disabled={changingPassword}
                            accessibilityRole="button"
                        >
                            {changingPassword
                                ? <ActivityIndicator color={colors.white} size="small" />
                                : <Text style={styles.changePasswordButtonText}>Şifre Değiştir</Text>
                            }
                        </Pressable>
                    </View>
                </FadeInView>

                <FadeInView delay={isAdmin ? 240 : 160}>
                    <View style={[styles.card, shadow.soft]}>
                        <Text style={styles.cardTitle}>Uygulama Bilgileri</Text>

                        <View style={styles.statRow}>
                            <Text style={styles.statLabel}>Tanımlı Makina Sayısı</Text>
                            <Text style={styles.statValue}>{profileData?.machine_count ?? '—'}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statRow}>
                            <Text style={styles.statLabel}>İşlenmiş Parça Sayısı</Text>
                            <Text style={styles.statValue}>{profileData?.completed_parts ?? '—'}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statRow}>
                            <Text style={styles.statLabel}>Uygulama Versiyonu</Text>
                            <Text style={styles.statValue}>v{appJson.expo.version}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statRow}>
                            <Text style={styles.statLabel}>Geliştirici & Yayıncı</Text>
                            <Text style={styles.statValue}>Vietra Teknoloji</Text>
                        </View>
                    </View>
                </FadeInView>

                <FadeInView delay={isAdmin ? 320 : 240}>
                    <Pressable
                        style={styles.logoutButton}
                        onPress={signOut}
                        accessibilityRole="button"
                    >
                        <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
                    </Pressable>
                </FadeInView>
            </ScrollView>
            <LoadingOverlay visible={loading} />

            <ConfirmModal
                visible={!!deleteTarget}
                title="Cihazı Kaldır"
                message={deleteTarget ? `"${deleteTarget.device_name ?? 'Bu cihaz'}" yetkilendirmesini kaldırmak istediğinize emin misiniz?` : ''}
                confirmLabel="Evet, Kaldır"
                cancelLabel="Vazgeç"
                confirmDanger
                loading={deleteLoading}
                onConfirm={handleDeleteDevice}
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
    scroll: {
        padding: 16,
        paddingBottom: 32,
        gap: 14,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 20,
    },
    avatarWrap: {
        alignItems: 'center',
        marginBottom: 14,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 16,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.white,
    },
    profileName: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 4,
    },
    profileRole: {
        fontSize: 13,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 16,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginBottom: 14,
    },
    profileMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    metaLabel: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    metaValue: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 8,
    },
    cardDesc: {
        fontSize: 12,
        color: colors.textSecondary,
        marginBottom: 14,
        lineHeight: 18,
    },
    addDeviceRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 16,
    },
    addDeviceInput: {
        flex: 1,
        marginTop: 0,
    },
    addDeviceBtn: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        paddingHorizontal: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addDeviceBtnText: {
        ...typography.button,
        color: colors.white,
    },
    devicesLoading: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    emptyDevices: {
        paddingVertical: 12,
        alignItems: 'center',
    },
    emptyDevicesText: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    deviceList: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        overflow: 'hidden',
    },
    deviceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 12,
        backgroundColor: colors.backgroundSecondary,
    },
    deviceInfo: {
        flex: 1,
    },
    deviceName: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 2,
    },
    deviceDate: {
        fontSize: 11,
        color: colors.textSecondary,
    },
    deviceDeleteBtn: {
        width: 32,
        height: 32,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: '#fecaca',
        backgroundColor: '#fff5f5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 6,
        marginTop: 10,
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
    changePasswordButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
    },
    buttonDisabled: {
        backgroundColor: colors.border,
    },
    changePasswordButtonText: {
        ...typography.button,
        color: colors.white,
    },
    statRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
    },
    statDivider: {
        height: 1,
        backgroundColor: colors.border,
    },
    statLabel: {
        fontSize: 13,
        color: colors.textSecondary,
        flex: 1,
    },
    statValue: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        textAlign: 'right',
    },
    logoutButton: {
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: '#dc2626',
        height: 50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoutButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#dc2626',
    },
});
