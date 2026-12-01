import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import AlertIcon from '../assets/icons/AlertIcon';
import CheckIcon from '../assets/icons/CheckIcon';
import CloseIcon from '../assets/icons/CloseIcon';
import InfoIcon from '../assets/icons/InfoIcon';
import { colors, motion, radius } from '../theme';

const TOAST_DURATION = 3800;

const TYPE_STYLES = {
    success: { backgroundColor: '#1a7f4b', Icon: CheckIcon },
    error: { backgroundColor: '#c0392b', Icon: CloseIcon },
    info: { backgroundColor: colors.primary, Icon: InfoIcon },
    warning: { backgroundColor: '#d97706', Icon: AlertIcon },
};

let toastRef = null;

export function ToastContainer() {
    const [toast, setToast] = useState(null);
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(-24)).current;
    const timerRef = useRef(null);

    const animate = useCallback(
        (visible, onDone) =>
            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: visible ? 1 : 0,
                    duration: motion.toast,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(translateY, {
                    toValue: visible ? 0 : -24,
                    duration: motion.toast,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
            ]).start(onDone),
        [opacity, translateY]
    );

    const show = useCallback(
        (message, type = 'info') => {
            if (timerRef.current) clearTimeout(timerRef.current);
            setToast({ message, type });
            animate(true);
            timerRef.current = setTimeout(() => animate(false, () => setToast(null)), TOAST_DURATION);
        },
        [animate]
    );

    useEffect(() => {
        toastRef = { show };
        return () => {
            toastRef = null;
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [show]);

    if (!toast) return null;

    const { backgroundColor, Icon } = TYPE_STYLES[toast.type] || TYPE_STYLES.info;

    return (
        <Animated.View
            style={[styles.container, { backgroundColor, opacity, transform: [{ translateY }] }]}
            accessibilityLiveRegion="polite"
            pointerEvents="none"
        >
            <View style={styles.icon}>
                <Icon size={20} color="#ffffff" />
            </View>
            <Text style={styles.text}>{toast.message}</Text>
        </Animated.View>
    );
}

/**
 * @param {string} message
 * @param {'success'|'error'|'info'|'warning'} type
 */
export function showToast(message, type = 'info') {
    if (toastRef) toastRef.show(message, type);
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 56,
        right: 16,
        left: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.md,
        paddingVertical: 14,
        paddingHorizontal: 16,
        zIndex: 9999,
        elevation: 10,
    },
    icon: {
        marginRight: 12,
    },
    text: {
        flex: 1,
        color: '#ffffff',
        fontSize: 15,
        fontWeight: '500',
        lineHeight: 22,
    },
});
