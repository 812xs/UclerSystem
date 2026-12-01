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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { createWorker } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function CreateWorkerScreen({ navigation }) {
    const [fullName, setFullName] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        const trimmedName = fullName.trim();

        if (!trimmedName) {
            showToast('Ad soyad boş olamaz.', 'error');
            return;
        }

        if (!password || password.length < 6) {
            showToast('Şifre en az 6 karakter olmalıdır.', 'error');
            return;
        }

        setLoading(true);
        const { data, error } = await createWorker(trimmedName, password);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        showToast(`"${data.full_name}" oluşturuldu.`, 'success');

        navigation.navigate('QrDetail', {
            value: data.qr_value,
            label: data.full_name,
            sublabel: 'Çalışan QR Kodu',
        });
    };

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={[styles.card, shadow.soft]}>
                        <Text style={styles.cardTitle}>Çalışan Bilgileri</Text>

                        <View style={styles.fieldGroup}>
                            <Text style={styles.label}>
                                Ad Soyad <Text style={styles.required}>*</Text>
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={fullName}
                                onChangeText={setFullName}
                                placeholder="Çalışanın adını ve soyadını girin"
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
                                placeholder="En az 6 karakter"
                                placeholderTextColor={colors.textSecondary}
                                secureTextEntry
                                returnKeyType="done"
                                onSubmitEditing={handleCreate}
                                accessibilityLabel="Şifre"
                            />
                        </View>

                        <View style={styles.infoBox}>
                            <Text style={styles.infoText}>
                                Çalışan oluşturulduktan sonra QR kodu otomatik olarak görüntülenecektir.
                                Bu QR kodu yazdırıp işçiye verebilirsiniz.
                            </Text>
                        </View>

                        <Pressable
                            style={styles.createButton}
                            onPress={handleCreate}
                            accessibilityRole="button"
                        >
                            <Text style={styles.createButtonText}>Çalışan Oluştur</Text>
                        </Pressable>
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
        padding: 20,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 24,
    },
    cardTitle: {
        fontSize: 18,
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
    infoBox: {
        backgroundColor: '#EFF6FF',
        borderWidth: 1,
        borderColor: '#BFDBFE',
        borderRadius: radius.md,
        padding: 14,
        marginBottom: 20,
        marginTop: 4,
    },
    infoText: {
        fontSize: 13,
        color: '#1E40AF',
        lineHeight: 19,
    },
    createButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
    },
    createButtonText: {
        ...typography.button,
        color: colors.white,
    },
});
