import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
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
import FadeInView from '../../components/FadeInView';
import PrimaryButton from '../../components/PrimaryButton';
import { loginWithPassword } from '../../services/authService';
import useAuthStore from '../../store/authStore';
import { colors, radius, shadow, typography } from '../../theme';

export default function LoginScreen({ navigation }) {
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { width } = useWindowDimensions();
    const setSession = useAuthStore((s) => s.setSession);

    const contentWidth = Math.min(width - 48, 420);

    const handleLogin = async () => {
        if (!password) {
            showToast('Şifre alanı boş olamaz.', 'error');
            return;
        }

        setLoading(true);
        const { data, error } = await loginWithPassword(password);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        setSession(data);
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
                        <FadeInView duration={900}>
                            <View style={styles.header}>
                                <Text style={styles.appName}>Üçler Makina</Text>
                                <Text style={styles.subtitle}>Üretim Takip Sistemi</Text>
                            </View>
                        </FadeInView>

                        <FadeInView delay={350} duration={900}>
                            <View style={[styles.card, shadow.soft]}>
                                <Text style={styles.cardTitle}>Giriş Yap</Text>

                                <View style={styles.fieldGroup}>
                                    <Text style={styles.label}>Şifre</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={password}
                                        onChangeText={setPassword}
                                        placeholder="Şifrenizi girin"
                                        placeholderTextColor={colors.textSecondary}
                                        secureTextEntry
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        returnKeyType="done"
                                        onSubmitEditing={handleLogin}
                                        accessibilityLabel="Şifre"
                                    />
                                </View>

                                <PrimaryButton title="Giriş Yap" onPress={handleLogin} style={styles.fullButton} />

                                <View style={styles.dividerRow}>
                                    <View style={styles.dividerLine} />
                                    <Text style={styles.dividerText}>veya</Text>
                                    <View style={styles.dividerLine} />
                                </View>

                                <PrimaryButton
                                    title="QR Kod ile Giriş Yap"
                                    variant="outline"
                                    onPress={() => navigation.navigate('QrLogin')}
                                    style={styles.fullButton}
                                />
                            </View>
                        </FadeInView>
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
        backgroundColor: colors.background,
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
    fullButton: {
        alignSelf: 'stretch',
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
});
