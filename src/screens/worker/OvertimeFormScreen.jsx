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
import { submitOvertimeForm } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import { colors, radius, typography } from '../../theme';

export default function OvertimeFormScreen({ navigation }) {
    const user = useAuthStore((s) => s.user);
    const [department, setDepartment] = useState('');
    const [workDate, setWorkDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!department.trim()) {
            showToast('Bölüm alanı zorunludur.', 'warning');
            return;
        }
        if (!workDate.trim()) {
            showToast('Tarih alanı zorunludur.', 'warning');
            return;
        }
        if (!startTime.trim() || !endTime.trim()) {
            showToast('Başlangıç ve bitiş saati zorunludur.', 'warning');
            return;
        }

        setLoading(true);
        const { error } = await submitOvertimeForm({
            department: department.trim(),
            workDate: workDate.trim(),
            startTime: startTime.trim(),
            endTime: endTime.trim(),
        });
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        showToast('Mesai formunuz gönderildi.', 'success');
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
                            Yapıldığı Tarih <Text style={styles.required}>*</Text>
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={workDate}
                            onChangeText={setWorkDate}
                            placeholder="GG.AA.YYYY"
                            placeholderTextColor={colors.textSecondary}
                            keyboardType="numeric"
                            returnKeyType="next"
                            maxLength={10}
                        />
                    </View>

                    <View style={styles.row}>
                        <View style={[styles.field, styles.flex]}>
                            <Text style={styles.label}>
                                Başlangıç Saati <Text style={styles.required}>*</Text>
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={startTime}
                                onChangeText={setStartTime}
                                placeholder="08:00"
                                placeholderTextColor={colors.textSecondary}
                                keyboardType="numeric"
                                returnKeyType="next"
                                maxLength={5}
                            />
                        </View>

                        <View style={styles.rowSpacer} />

                        <View style={[styles.field, styles.flex]}>
                            <Text style={styles.label}>
                                Bitiş Saati <Text style={styles.required}>*</Text>
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={endTime}
                                onChangeText={setEndTime}
                                placeholder="18:00"
                                placeholderTextColor={colors.textSecondary}
                                keyboardType="numeric"
                                returnKeyType="done"
                                maxLength={5}
                                onSubmitEditing={handleSubmit}
                            />
                        </View>
                    </View>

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
        marginBottom: 18,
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
    row: {
        flexDirection: 'row',
        marginBottom: 18,
    },
    rowSpacer: {
        width: 12,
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
