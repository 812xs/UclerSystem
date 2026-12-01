import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { colors, radius, shadow, typography } from '../theme';

/**
 * @param {{value: string, label: string, sublabel?: string, size?: number}} props
 */
export default function QrCodeCard({ value, label, sublabel, size = 200 }) {
    return (
        <View style={[styles.card, shadow.soft]}>
            <View style={styles.qrWrap}>
                <QRCode
                    value={value}
                    size={size}
                    color={colors.text}
                    backgroundColor={colors.background}
                    quietZone={12}
                />
            </View>
            <Text style={styles.label}>{label}</Text>
            {sublabel ? <Text style={styles.sublabel}>{sublabel}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 28,
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    qrWrap: {
        padding: 16,
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 20,
    },
    label: {
        ...typography.body,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 4,
    },
    sublabel: {
        fontSize: 13,
        lineHeight: 18,
        color: colors.textSecondary,
        textAlign: 'center',
    },
});
