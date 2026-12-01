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
import { showToast } from '../../components/Toast';
import { getWorkerProfile, changePassword } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import appJson from '../../../app.json';
import { colors, radius, shadow, typography } from '../../theme';

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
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
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [changingPassword, setChangingPassword] = useState(false);

    const loadProfile = useCallback(async () => {
        const { data, error } = await getWorkerProfile();
        if (error) showToast(error, 'error');
        else setProfile(data);
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadProfile().finally(() => setLoading(false));
        }, [loadProfile])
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

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* Profil Kartı */}
                <FadeInView delay={0}>
                    <View style={[styles.card, shadow.soft]}>
                        <AvatarBlock name={profile?.full_name ?? ''} />
                        <Text style={styles.profileName}>{profile?.full_name ?? '—'}</Text>
                        <Text style={styles.profileRole}>
                            {profile?.role === 'admin' ? 'Yönetici' : 'Çalışan'}
                        </Text>
                        <View style={styles.divider} />
                        <View style={styles.profileMeta}>
                            <Text style={styles.metaLabel}>Kayıt Tarihi</Text>
                            <Text style={styles.metaValue}>
                                {profile?.created_at ? formatDate(profile.created_at) : '—'}
                            </Text>
                        </View>
                    </View>
                </FadeInView>

                {/* Şifre Değiştir Kartı */}
                <FadeInView delay={80}>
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

                {/* İstatistikler & Bilgi Kartı */}
                <FadeInView delay={160}>
                    <View style={[styles.card, shadow.soft]}>
                        <Text style={styles.cardTitle}>Uygulama Bilgileri</Text>

                        <View style={styles.statRow}>
                            <Text style={styles.statLabel}>Tanımlı Makina Sayısı</Text>
                            <Text style={styles.statValue}>{profile?.machine_count ?? '—'}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statRow}>
                            <Text style={styles.statLabel}>İşlenmiş Parça Sayısı</Text>
                            <Text style={styles.statValue}>{profile?.completed_parts ?? '—'}</Text>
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

                {/* Çıkış Butonu */}
                <FadeInView delay={240}>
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
        marginBottom: 16,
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
