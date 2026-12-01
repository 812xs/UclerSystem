import React, { useState } from 'react';
import {
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { startOrContinueOperation } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import { colors, radius, shadow, typography } from '../../theme';

export default function PartOperationScreen({ route, navigation }) {
    const { part, activeOperation, workerMachines } = route.params;
    const user = useAuthStore((s) => s.user);
    const [selectedMachineId, setSelectedMachineId] = useState(null);
    const [loading, setLoading] = useState(false);

    const isAlreadyInProgress = !!activeOperation;
    const buttonLabel = isAlreadyInProgress ? 'İşleme Devam Ediyorum' : 'İşleme Başlıyorum';

    const handleConfirm = async () => {
        if (!selectedMachineId) {
            showToast('Lütfen bir makina seçin.', 'warning');
            return;
        }

        setLoading(true);
        const { data, error } = await startOrContinueOperation(part.id, user.id, selectedMachineId);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            return;
        }

        const message = data.isNew
            ? `"${part.name}" işleme alındı.`
            : `"${part.name}" işleme devam ediliyor.`;

        showToast(message, 'success');
        navigation.navigate('WorkerHome');
    };

    const renderMachine = ({ item }) => {
        const isSelected = selectedMachineId === item.machines.id;
        return (
            <Pressable
                style={[styles.machineItem, isSelected && styles.machineItemSelected]}
                onPress={() => setSelectedMachineId(item.machines.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
            >
                <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                    {isSelected && <View style={styles.radioInner} />}
                </View>
                <Text style={[styles.machineName, isSelected && styles.machineNameSelected]}>
                    {item.machines.name}
                </Text>
            </Pressable>
        );
    };

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <View style={styles.container}>
                <View style={[styles.partCard, shadow.soft]}>
                    <Text style={styles.partLabel}>Parça</Text>
                    <Text style={styles.partName}>{part.name}</Text>
                    <Text style={styles.partDrawing}>Resim No: {part.drawing_number}</Text>

                    {isAlreadyInProgress && (
                        <View style={styles.statusBadge}>
                            <Text style={styles.statusText}>
                                Şu an {activeOperation.users?.full_name} tarafından{' '}
                                {activeOperation.machines?.name} makinasında işleniyor
                            </Text>
                        </View>
                    )}
                </View>

                <Text style={styles.sectionTitle}>İşlem Yapılacak Makina</Text>
                <Text style={styles.sectionSubtitle}>
                    Hesabınıza tanımlı makinalardan birini seçin.
                </Text>

                <FlatList
                    data={workerMachines}
                    keyExtractor={(item) => item.id}
                    renderItem={renderMachine}
                    style={styles.machineList}
                    showsVerticalScrollIndicator={false}
                />

                <Pressable
                    style={[
                        styles.confirmButton,
                        !selectedMachineId && styles.confirmButtonDisabled,
                    ]}
                    onPress={handleConfirm}
                    disabled={!selectedMachineId}
                    accessibilityRole="button"
                    accessibilityLabel={buttonLabel}
                >
                    <Text style={styles.confirmButtonText}>{buttonLabel}</Text>
                </Pressable>
            </View>
            <LoadingOverlay visible={loading} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.backgroundSecondary,
    },
    container: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    partCard: {
        backgroundColor: colors.background,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 20,
        marginBottom: 24,
    },
    partLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 6,
    },
    partName: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 4,
    },
    partDrawing: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    statusBadge: {
        marginTop: 12,
        backgroundColor: '#FFF7ED',
        borderWidth: 1,
        borderColor: '#FED7AA',
        borderRadius: radius.md,
        paddingVertical: 10,
        paddingHorizontal: 14,
    },
    statusText: {
        fontSize: 13,
        color: '#92400E',
        fontWeight: '500',
        lineHeight: 18,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    machineList: {
        flex: 1,
        marginBottom: 16,
    },
    machineItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 10,
    },
    machineItemSelected: {
        borderColor: colors.primary,
        backgroundColor: '#EFF6FF',
    },
    radioOuter: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    radioOuterSelected: {
        borderColor: colors.primary,
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.primary,
    },
    machineName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    machineNameSelected: {
        color: colors.primary,
    },
    confirmButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    confirmButtonDisabled: {
        backgroundColor: colors.border,
    },
    confirmButtonText: {
        ...typography.button,
        color: colors.white,
    },
});
