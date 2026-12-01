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
import { createPart } from '../../services/adminService';
import { colors, radius, shadow, typography } from '../../theme';

export default function CreatePartScreen({ navigation }) {
    const [name, setName] = useState('');
    const [drawingNumber, setDrawingNumber] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        const trimmedName = name.trim();
        const trimmedDrawing = drawingNumber.trim();

        if (!trimmedName) {
            showToast('Parça adı boş olamaz.', 'error');
            return;
        }

        if (!trimmedDrawing) {
            showToast('Resim numarası boş olamaz.', 'error');
            return;
        }

        setLoading(true);
        const { data, error } = await createPart(trimmedName, trimmedDrawing);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        showToast(`"${data.name}" parçası oluşturuldu.`, 'success');

        navigation.navigate('QrDetail', {
            value: data.qr_token,
            label: data.name,
            sublabel: `Resim No: ${data.drawing_number}`,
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
                        <Text style={styles.cardTitle}>Parça Bilgileri</Text>

                        <View style={styles.fieldGroup}>
                            <Text style={styles.label}>
                                Parça Adı <Text style={styles.required}>*</Text>
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Parça adını girin"
                                placeholderTextColor={colors.textSecondary}
                                autoCapitalize="words"
                                autoCorrect={false}
                                returnKeyType="next"
                                accessibilityLabel="Parça adı"
                            />
                        </View>

                        <View style={styles.fieldGroup}>
                            <Text style={styles.label}>
                                Resim Numarası <Text style={styles.required}>*</Text>
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={drawingNumber}
                                onChangeText={setDrawingNumber}
                                placeholder="Resim numarasını girin"
                                placeholderTextColor={colors.textSecondary}
                                autoCapitalize="characters"
                                autoCorrect={false}
                                returnKeyType="done"
                                onSubmitEditing={handleCreate}
                                accessibilityLabel="Resim numarası"
                            />
                        </View>

                        <View style={styles.infoBox}>
                            <Text style={styles.infoText}>
                                Parça oluşturulduktan sonra QR kodu otomatik olarak görüntülenecektir.
                                Bu QR kodu yazdırıp parçaya yapıştırabilirsiniz.
                            </Text>
                        </View>

                        <Pressable
                            style={styles.createButton}
                            onPress={handleCreate}
                            accessibilityRole="button"
                        >
                            <Text style={styles.createButtonText}>Parça Oluştur</Text>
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
        backgroundColor: colors.backgroundSecondary,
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
