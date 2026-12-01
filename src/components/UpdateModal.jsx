import React from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { openDownloadUrl } from '../services/updateService';
import { colors, radius, shadow, typography } from '../theme';

/**
 * @param {{visible: boolean, latestVersion: string, downloadUrl: string, onDismiss: () => void}} props
 */
export default function UpdateModal({ visible, latestVersion, downloadUrl, onDismiss }) {
    const handleDownload = async () => {
        onDismiss();
        await openDownloadUrl(downloadUrl);
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onDismiss}
        >
            <View style={styles.overlay}>
                <View style={[styles.card, shadow.soft]}>
                    <View style={styles.iconWrap}>
                        <Text style={styles.iconText}>↑</Text>
                    </View>

                    <Text style={styles.title}>Güncelleme Mevcut</Text>
                    <Text style={styles.version}>Sürüm {latestVersion}</Text>
                    <Text style={styles.description}>
                        Uygulamanın yeni bir sürümü yayınlandı. Daha iyi bir deneyim için güncellemenizi öneririz.
                    </Text>

                    <Pressable
                        style={styles.primaryButton}
                        onPress={handleDownload}
                        accessibilityRole="button"
                    >
                        <Text style={styles.primaryButtonText}>Güncelle</Text>
                    </Pressable>

                    <Pressable
                        style={styles.secondaryButton}
                        onPress={onDismiss}
                        accessibilityRole="button"
                    >
                        <Text style={styles.secondaryButtonText}>Şimdi Değil</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 28,
        width: '100%',
        maxWidth: 360,
        alignItems: 'center',
    },
    iconWrap: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    iconText: {
        fontSize: 24,
        color: colors.white,
        fontWeight: '800',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 4,
        textAlign: 'center',
    },
    version: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary,
        marginBottom: 14,
        textAlign: 'center',
    },
    description: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 21,
        marginBottom: 24,
    },
    primaryButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 50,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
    },
    primaryButtonText: {
        ...typography.button,
        color: colors.white,
    },
    secondaryButton: {
        height: 44,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textSecondary,
    },
});
