import { CameraView, useCameraPermissions, scanFromURLAsync } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { addAuthorizedDevice } from '../../services/workerService';
import { colors, radius, typography } from '../../theme';

export default function DeviceAuthorizeScreen({ navigation }) {
    const [permission, requestPermission] = useCameraPermissions();
    const [loading, setLoading] = useState(false);
    const [galleryLoading, setGalleryLoading] = useState(false);
    const processingRef = useRef(false);

    const processQrData = async (data) => {
        if (processingRef.current) return;
        if (!data || !data.startsWith('DEVICE:')) {
            showToast('Geçersiz QR kodu. Masaüstü uygulamasından üretilen kodu okutun.', 'error');
            return;
        }
        processingRef.current = true;
        setLoading(true);
        const { error } = await addAuthorizedDevice(data);
        setLoading(false);

        if (error) {
            showToast(error, 'error');
            setTimeout(() => { processingRef.current = false; }, 2000);
            return;
        }

        showToast('Cihaz başarıyla yetkilendirildi.', 'success');
        navigation.goBack();
    };

    const handleBarCodeScanned = ({ data }) => processQrData(data);

    const handlePickFromGallery = async () => {
        setGalleryLoading(true);
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 1,
        });
        setGalleryLoading(false);

        if (result.canceled) return;

        const uri = result.assets[0].uri;
        const scanned = await scanFromURLAsync(uri, ['qr']);

        if (!scanned || scanned.length === 0) {
            showToast('Görselde QR kod bulunamadı.', 'error');
            return;
        }

        processQrData(scanned[0].data);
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
                    <Pressable style={styles.primaryButton} onPress={requestPermission} accessibilityRole="button">
                        <Text style={styles.primaryButtonText}>İzin Ver</Text>
                    </Pressable>
                    <Pressable style={[styles.outlineButton, { marginTop: 10 }]} onPress={handlePickFromGallery} accessibilityRole="button">
                        {galleryLoading
                            ? <ActivityIndicator color={colors.primary} size="small" />
                            : <Text style={styles.outlineButtonText}>Galeriden Seç</Text>
                        }
                    </Pressable>
                    <Pressable style={[styles.outlineButton, { marginTop: 10 }]} onPress={() => navigation.goBack()} accessibilityRole="button">
                        <Text style={styles.outlineButtonText}>Geri Dön</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.container}>
                <Text style={styles.title}>Cihaz Yetkilendirme</Text>
                <Text style={styles.subtitle}>
                    Masaüstü uygulamasının giriş ekranındaki QR kodu kamera çerçevesine getirin.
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
                    style={styles.galleryButton}
                    onPress={handlePickFromGallery}
                    disabled={galleryLoading}
                    accessibilityRole="button"
                >
                    {galleryLoading
                        ? <ActivityIndicator color={colors.primary} size="small" />
                        : <Text style={styles.galleryButtonText}>Galeriden Seç</Text>
                    }
                </Pressable>

                <Pressable style={styles.outlineButton} onPress={() => navigation.goBack()} accessibilityRole="button">
                    <Text style={styles.outlineButtonText}>Geri Dön</Text>
                </Pressable>
            </View>
            <LoadingOverlay visible={loading} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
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
        marginBottom: 28,
    },
    cameraWrap: {
        width: 320,
        height: 320,
        borderRadius: radius.lg,
        overflow: 'hidden',
        position: 'relative',
        marginBottom: 20,
    },
    camera: {
        width: 320,
        height: 320,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
    },
    frame: {
        width: 230,
        height: 230,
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
        width: '100%',
    },
    primaryButtonText: {
        ...typography.button,
        color: colors.white,
    },
    galleryButton: {
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.md,
        height: 50,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 12,
    },
    galleryButtonText: {
        ...typography.button,
        color: colors.text,
    },
    outlineButton: {
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },
    outlineButtonText: {
        ...typography.button,
        color: colors.primary,
    },
});
