import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import EmptyIcon from '../assets/icons/EmptyIcon';
import { colors, typography } from '../theme';

/**
 * @param {{title: string, description?: string}} props
 */
export default function EmptyState({ title, description }) {
    return (
        <View style={styles.container}>
            <View style={styles.iconWrap}>
                <EmptyIcon size={30} color={colors.textSecondary} />
            </View>
            <Text style={styles.title}>{title}</Text>
            {description ? <Text style={styles.description}>{description}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingVertical: 48,
    },
    iconWrap: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.backgroundSecondary,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    iconText: {
        fontSize: 28,
        color: colors.textSecondary,
        fontWeight: '700',
    },
    title: {
        ...typography.body,
        fontWeight: '600',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    description: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 20,
    },
});
