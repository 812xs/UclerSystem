import React from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { colors, radius, shadow } from '../theme';

/**
 * @param {{
 *   visible: boolean,
 *   title: string,
 *   message?: string,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   confirmDanger?: boolean,
 *   loading?: boolean,
 *   children?: React.ReactNode,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 * }} props
 */
export default function ConfirmModal({
    visible,
    title,
    message,
    confirmLabel = 'Onayla',
    cancelLabel = 'Vazgeç',
    confirmDanger = false,
    loading = false,
    children,
    onConfirm,
    onCancel,
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onCancel}
        >
            <Pressable style={styles.overlay} onPress={onCancel}>
                <Pressable style={[styles.dialog, shadow.soft]} onPress={() => {}}>
                    <Text style={styles.title}>{title}</Text>
                    {!!message && <Text style={styles.message}>{message}</Text>}
                    {children}

                    <View style={styles.actions}>
                        <Pressable
                            style={styles.cancelButton}
                            onPress={onCancel}
                            disabled={loading}
                            accessibilityRole="button"
                        >
                            <Text style={styles.cancelButtonText}>{cancelLabel}</Text>
                        </Pressable>

                        <Pressable
                            style={[
                                styles.confirmButton,
                                confirmDanger && styles.confirmButtonDanger,
                                loading && styles.confirmButtonDisabled,
                            ]}
                            onPress={onConfirm}
                            disabled={loading}
                            accessibilityRole="button"
                        >
                            {loading
                                ? <ActivityIndicator color={colors.white} size="small" />
                                : <Text style={styles.confirmButtonText}>{confirmLabel}</Text>
                            }
                        </Pressable>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    dialog: {
        backgroundColor: colors.background,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 24,
        width: '100%',
    },
    title: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 10,
    },
    message: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 21,
        marginBottom: 24,
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
    },
    cancelButton: {
        flex: 1,
        height: 46,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    confirmButton: {
        flex: 1,
        height: 46,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmButtonDanger: {
        backgroundColor: '#dc2626',
    },
    confirmButtonDisabled: {
        backgroundColor: colors.border,
    },
    confirmButtonText: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.white,
    },
});
