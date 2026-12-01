import React, { useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text } from 'react-native';

import { colors, motion, radius, shadow, typography } from '../theme';

/**
 * @param {{title: string, onPress: function, style?: object, variant?: 'solid'|'outline', disabled?: boolean}} props
 */
export default function PrimaryButton({ title, onPress, style, variant = 'solid', disabled = false }) {
    const scale = useRef(new Animated.Value(1)).current;
    const outline = variant === 'outline';

    const animateTo = (value, duration) =>
        Animated.timing(scale, {
            toValue: value,
            duration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
        }).start();

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            onPressIn={() => animateTo(0.96, motion.press)}
            onPressOut={() => animateTo(1, motion.press * 1.6)}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityState={{ disabled }}
        >
            <Animated.View
                style={[
                    styles.button,
                    outline ? styles.outline : shadow.soft,
                    disabled && styles.disabled,
                    style,
                    { transform: [{ scale }] },
                ]}
            >
                <Text style={[styles.text, outline && styles.outlineText]}>{title}</Text>
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        paddingVertical: 16,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 54,
    },
    outline: {
        backgroundColor: colors.background,
        borderWidth: 1.5,
        borderColor: colors.primary,
    },
    disabled: {
        backgroundColor: colors.border,
        shadowOpacity: 0,
        elevation: 0,
        borderColor: colors.border,
    },
    text: {
        ...typography.button,
        color: colors.white,
    },
    outlineText: {
        color: colors.primary,
    },
});
