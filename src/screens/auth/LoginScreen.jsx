import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { loginWithPassword } from '../../services/authService';
import useAuthStore from '../../store/authStore';
import { colors, radius, shadow, typography } from '../../theme';

export default function LoginScreen({ navigation }) {
    const [fullName, setFullName] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { width } = useWindowDimensions();
    const setUser = useAuthStore((s) => s.setUser);

    const contentWidth = Math.min(width - 48, 420);

    const handleLogin = async () => {
        const trimmedName = fullName.trim();

        if (!trimmedName) {
            showToast('Ad soyad alanı boş olamaz.', 'error');
            return;
        }

        if (!password) {
            showToast('Şifre alanı boş olamaz.', 'error');
            return;
        }

        setLoading(true);
        const { data, error } = await loginWithPassword(trimmedName, password);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        setUser(data);
    };

    const handleQrLogin = () => {
        navigation.navigate('QrLogin');
    };

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={[styles.content, { width: contentWidth }]}>
                        <View style={styles.header}>
                            <Text style={styles.appName}>Üçler Makina</Text>
                            <Text style={styles.subtitle}>Üretim Takip Sistemi</Text>
                        </View>

                        <View style={[styles.card, shadow.soft]}>
                            <Text style={styles.cardTitle}>Giriş Yap</Text>

                            <View style={styles.fieldGroup}>
                                <Text style={styles.label}>
                                    Ad Soyad <Text style={styles.required}>*</Text>
                                </Text>
                                <TextInput
                                    style={styles.input}
                                    value={fullName}
                                    onChangeText={setFullName}
                                    placeholder="Adınızı ve soyadınızı girin"
                                    placeholderTextColor={colors.textSecondary}
                                    autoCapitalize="words"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    accessibilityLabel="Ad soyad"
                                />
                            </View>

                            <View style={styles.fieldGroup}>
                                <Text style={styles.label}>
                                    Şifre <Text style={styles.required}>*</Text>
                                </Text>
                                <TextInput
                                    style={styles.input}
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="Şifrenizi girin"
                                    placeholderTextColor={colors.textSecondary}
                                    secureTextEntry
                                    returnKeyType="done"
                                    onSubmitEditing={handleLogin}
                                    accessibilityLabel="Şifre"
                                />
                            </View>

                            <Pressable
                                style={styles.primaryButton}
                                onPress={handleLogin}
                                accessibilityRole="button"
                                accessibilityLabel="Giriş Yap"
                            >
                                <Text style={styles.primaryButtonText}>Giriş Yap</Text>
                            </Pressable>

                            <View style={styles.dividerRow}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>veya</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            <Pressable
                                style={styles.secondaryButton}
                                onPress={handleQrLogin}
                                accessibilityRole="button"
                                accessibilityLabel="QR Kod ile Giriş Yap"
                            >
                                <Text style={styles.secondaryButtonText}>QR Kod ile Giriş Yap</Text>
                            </Pressable>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
            <LoadingOverlay visible={loading} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.backgroundSecondary,
    },
    flex: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        paddingHorizontal: 24,
    },
    content: {
        width: '100%',
    },
    header: {
        alignItems: 'center',
        marginBottom: 32,
    },
    appName: {
        ...typography.title,
        color: colors.text,
        textAlign: 'center',
    },
    subtitle: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 6,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 32,
        paddingHorizontal: 24,
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 24,
    },
    fieldGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 8,
    },
    required: {
        color: '#c0392b',
    },
    input: {
        height: 50,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: 16,
        fontSize: 16,
        color: colors.text,
        backgroundColor: colors.backgroundSecondary,
    },
    primaryButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    primaryButtonText: {
        ...typography.button,
        color: colors.white,
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: colors.border,
    },
    dividerText: {
        fontSize: 13,
        color: colors.textSecondary,
        marginHorizontal: 12,
    },
    secondaryButton: {
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radius.md,
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryButtonText: {
        ...typography.button,
        color: colors.primary,
    },
});
