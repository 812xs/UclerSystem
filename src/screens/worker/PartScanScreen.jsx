import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getPartByQrToken, getActiveOperation, getWorkerMachines } from '../../services/workerService';
import useAuthStore from '../../store/authStore';
import { colors, radius, typography } from '../../theme';

export default function PartScanScreen({ navigation }) {
    const [permission, requestPermission] = useCameraPermissions();
    const [loading, setLoading] = useState(false);
    const processingRef = useRef(false);
    const user = useAuthStore((s) => s.user);

    const handleBarCodeScanned = async ({ data }) => {
        if (processingRef.current) return;
        processingRef.current = true;

        setLoading(true);

        const { data: part, error: partError } = await getPartByQrToken(data);

        if (partError) {
            setLoading(false);
            showToast(partError, 'error');
            setTimeout(() => { processingRef.current = false; }, 2000);
            return;
        }

        const { data: activeOp } = await getActiveOperation(part.id);
        const { data: workerMachines, error: machinesError } = await getWorkerMachines(user.id);

        setLoading(false);

        if (machinesError) {
            showToast(machinesError, 'error');
            setTimeout(() => { processingRef.current = false; }, 2000);
            return;
        }

        if (!workerMachines || workerMachines.length === 0) {
            showToast('Önce hesabınıza bir makina eklemelisiniz.', 'warning');
            setTimeout(() => { processingRef.current = false; }, 2000);
            return;
        }

        navigation.navigate('PartOperation', {
            part,
            activeOperation: activeOp,
            workerMachines,
        });

        setTimeout(() => { processingRef.current = false; }, 1000);
    };

    if (!permission) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={styles.center}>
                    <Text style={styles.infoText}>Kamera izni kontrol ediliyor...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!permission.granted) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={styles.center}>
                    <Text style={styles.infoText}>
                        QR kod okutmak için kamera iznine ihtiyaç var.
                    </Text>
                    <Pressable
                        style={styles.primaryButton}
                        onPress={requestPermission}
                        accessibilityRole="button"
                    >
                        <Text style={styles.primaryButtonText}>İzin Ver</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <View style={styles.container}>
                <Text style={styles.title}>Parça QR Kodunu Okutun</Text>
                <Text style={styles.subtitle}>
                    İşleme alacağınız parçanın QR kodunu kamera çerçevesine getirin.
                </Text>

                <View style={styles.cameraWrap}>
                    <CameraView
                        style={styles.camera}
                        facing="back"
                        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                        onBarcodeScanned={handleBarCodeScanned}
                    />
                    <View style={styles.overlay} pointerEvents="none">
                        <View style={styles.frame} />
                    </View>
                </View>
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
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    container: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 24,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 32,
        fontSize: 14,
    },
    cameraWrap: {
        width: 280,
        height: 280,
        borderRadius: radius.lg,
        overflow: 'hidden',
        position: 'relative',
    },
    camera: {
        width: 280,
        height: 280,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
    },
    frame: {
        width: 200,
        height: 200,
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: radius.md,
        backgroundColor: 'transparent',
    },
    infoText: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 24,
    },
    primaryButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: {
        ...typography.button,
        color: colors.white,
    },
});
