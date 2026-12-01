import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

import { colors, radius } from '../theme';

const TOAST_DURATION = 3000;
const ANIMATION_DURATION = 250;

const TYPE_STYLES = {
    success: { backgroundColor: '#1a7f4b', icon: '✓' },
    error: { backgroundColor: '#c0392b', icon: '✕' },
    info: { backgroundColor: colors.primary, icon: 'i' },
    warning: { backgroundColor: '#d97706', icon: '!' },
};

let toastRef = null;

/**
 * @param {Object} props
 * @param {function} props.registerRef
 */
export function ToastContainer() {
    const [toast, setToast] = useState(null);
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(-20)).current;
    const timerRef = useRef(null);

    const show = useCallback(
        (message, type = 'info') => {
            if (timerRef.current) clearTimeout(timerRef.current);

            setToast({ message, type });

            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: ANIMATION_DURATION,
                    useNativeDriver: true,
                }),
                Animated.timing(translateY, {
                    toValue: 0,
                    duration: ANIMATION_DURATION,
                    useNativeDriver: true,
                }),
            ]).start();

            timerRef.current = setTimeout(() => {
                Animated.parallel([
                    Animated.timing(opacity, {
                        toValue: 0,
                        duration: ANIMATION_DURATION,
                        useNativeDriver: true,
                    }),
                    Animated.timing(translateY, {
                        toValue: -20,
                        duration: ANIMATION_DURATION,
                        useNativeDriver: true,
                    }),
                ]).start(() => setToast(null));
            }, TOAST_DURATION);
        },
        [opacity, translateY]
    );

    useEffect(() => {
        toastRef = { show };
        return () => {
            toastRef = null;
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [show]);

    if (!toast) return null;

    const typeStyle = TYPE_STYLES[toast.type] || TYPE_STYLES.info;

    return (
        <Animated.View
            style={[
                styles.container,
                { backgroundColor: typeStyle.backgroundColor, opacity, transform: [{ translateY }] },
            ]}
            accessibilityLiveRegion="polite"
        >
            <Text style={styles.text}>{toast.message}</Text>
        </Animated.View>
    );
}

/**
 * @param {string} message
 * @param {'success'|'error'|'info'|'warning'} type
 */
export function showToast(message, type = 'info') {
    if (toastRef) {
        toastRef.show(message, type);
    }
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 56,
        right: 16,
        left: 16,
        borderRadius: radius.md,
        paddingVertical: 14,
        paddingHorizontal: 18,
        zIndex: 9999,
        elevation: 10,
    },
    text: {
        color: '#ffffff',
        fontSize: 15,
        fontWeight: '500',
        lineHeight: 22,
    },
});
