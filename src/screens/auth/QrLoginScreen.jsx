import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { loginWithQrToken } from '../../services/authService';
import useAuthStore from '../../store/authStore';
import { colors, radius, typography } from '../../theme';

export default function QrLoginScreen({ navigation }) {
    const [permission, requestPermission] = useCameraPermissions();
    const [loading, setLoading] = useState(false);
    const processingRef = useRef(false);
    const setUser = useAuthStore((s) => s.setUser);

    const handleBarCodeScanned = async ({ data }) => {
        if (processingRef.current) return;
        processingRef.current = true;

        setLoading(true);
        const { data: user, error } = await loginWithQrToken(data);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            setTimeout(() => {
                processingRef.current = false;
            }, 2000);
            return;
        }

        setUser(user);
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
                        style={styles.permissionButton}
                        onPress={requestPermission}
                        accessibilityRole="button"
                    >
                        <Text style={styles.permissionButtonText}>İzin Ver</Text>
                    </Pressable>
                    <Pressable
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                        accessibilityRole="button"
                    >
                        <Text style={styles.backButtonText}>Geri Dön</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.container}>
                <Text style={styles.title}>QR Kodu Okutun</Text>
                <Text style={styles.subtitle}>
                    Size verilen QR kodu kamera çerçevesine getirin.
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

                <Pressable
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    accessibilityRole="button"
                >
                    <Text style={styles.backButtonText}>Şifre ile Giriş Yap</Text>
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
        ...typography.title,
        color: colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 32,
    },
    cameraWrap: {
        width: 280,
        height: 280,
        borderRadius: radius.lg,
        overflow: 'hidden',
        position: 'relative',
        marginBottom: 32,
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
    permissionButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    permissionButtonText: {
        ...typography.button,
        color: colors.white,
    },
    backButton: {
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    backButtonText: {
        ...typography.button,
        color: colors.primary,
    },
});
