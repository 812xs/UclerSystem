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
import { submitStatusReport } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import { colors, radius, typography } from '../../theme';

const REASON_OPTIONS = [
    { value: 'Makina Arızası', label: 'Makina Arızası' },
    { value: 'Malzeme Eksikliği', label: 'Malzeme Eksikliği' },
    { value: 'Bakım / Kesinti', label: 'Bakım / Kesinti' },
    { value: 'Diğer...', label: 'Diğer...' },
];

export default function StatusReportScreen({ navigation }) {
    const user = useAuthStore((s) => s.user);
    const [department, setDepartment] = useState('');
    const [selectedReason, setSelectedReason] = useState(null);
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);

    const isOther = selectedReason === 'Diğer...';

    const handleSubmit = async () => {
        if (!department.trim()) {
            showToast('Bölüm alanı zorunludur.', 'warning');
            return;
        }
        if (!selectedReason) {
            showToast('Sebep seçimi zorunludur.', 'warning');
            return;
        }
        if (isOther && !description.trim()) {
            showToast('Diğer seçeneği için açıklama zorunludur.', 'warning');
            return;
        }

        setLoading(true);
        const { error } = await submitStatusReport({
            department: department.trim(),
            reason: selectedReason,
            description: isOther ? description.trim() : null,
        });
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        showToast('Durum raporunuz gönderildi.', 'success');
        navigation.goBack();
    };

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.field}>
                        <Text style={styles.label}>
                            Ad Soyad <Text style={styles.required}>*</Text>
                        </Text>
                        <View style={styles.readonlyInput}>
                            <Text style={styles.readonlyText}>{user.full_name}</Text>
                        </View>
                    </View>

                    <View style={styles.field}>
                        <Text style={styles.label}>
                            Bölüm <Text style={styles.required}>*</Text>
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={department}
                            onChangeText={setDepartment}
                            placeholder="Çalıştığınız bölüm"
                            placeholderTextColor={colors.textSecondary}
                            autoCapitalize="words"
                            returnKeyType="next"
                        />
                    </View>

                    <View style={styles.field}>
                        <Text style={styles.label}>
                            Sebep <Text style={styles.required}>*</Text>
                        </Text>
                        <View style={styles.optionList}>
                            {REASON_OPTIONS.map((opt) => (
                                <Pressable
                                    key={opt.value}
                                    style={[
                                        styles.optionItem,
                                        selectedReason === opt.value && styles.optionItemSelected,
                                    ]}
                                    onPress={() => {
                                        setSelectedReason(opt.value);
                                        if (opt.value !== 'Diğer...') setDescription('');
                                    }}
                                    accessibilityRole="radio"
                                >
                                    <View style={[
                                        styles.radioOuter,
                                        selectedReason === opt.value && styles.radioOuterSelected,
                                    ]}>
                                        {selectedReason === opt.value && <View style={styles.radioInner} />}
                                    </View>
                                    <Text style={[
                                        styles.optionLabel,
                                        selectedReason === opt.value && styles.optionLabelSelected,
                                    ]}>
                                        {opt.label}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>

                    {isOther && (
                        <View style={styles.field}>
                            <Text style={styles.label}>
                                Açıklama <Text style={styles.required}>*</Text>
                            </Text>
                            <TextInput
                                style={styles.textArea}
                                value={description}
                                onChangeText={setDescription}
                                placeholder="Kısa bir açıklama yazın..."
                                placeholderTextColor={colors.textSecondary}
                                multiline
                                numberOfLines={3}
                                textAlignVertical="top"
                                returnKeyType="default"
                            />
                        </View>
                    )}

                    <Pressable
                        style={styles.submitButton}
                        onPress={handleSubmit}
                        disabled={loading}
                        accessibilityRole="button"
                    >
                        <Text style={styles.submitButtonText}>Formu Gönder</Text>
                    </Pressable>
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
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    field: {
        marginBottom: 20,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 8,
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
    textArea: {
        minHeight: 90,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        paddingTop: 12,
        fontSize: 15,
        color: colors.text,
        backgroundColor: colors.backgroundSecondary,
    },
    readonlyInput: {
        height: 50,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        justifyContent: 'center',
        backgroundColor: colors.backgroundSecondary,
        opacity: 0.7,
    },
    readonlyText: {
        fontSize: 15,
        color: colors.text,
    },
    optionList: {
        gap: 8,
    },
    optionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.border,
        backgroundColor: colors.backgroundSecondary,
    },
    optionItemSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.background,
    },
    radioOuter: {
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 2,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    radioOuterSelected: {
        borderColor: colors.primary,
    },
    radioInner: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.primary,
    },
    optionLabel: {
        fontSize: 14,
        color: colors.textSecondary,
        fontWeight: '500',
    },
    optionLabelSelected: {
        color: colors.text,
        fontWeight: '600',
    },
    submitButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    submitButtonText: {
        ...typography.button,
        color: colors.white,
    },
});
