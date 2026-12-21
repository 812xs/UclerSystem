import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { colors, radius, shadow } from '../theme';
import Icon from './Icon';

const useToastStore = create((set) => ({
    toast: null,
    show: (message, type = 'success') => set({ toast: { id: Date.now() + Math.random(), message, type } }),
    hide: () => set({ toast: null }),
}));

export const showToast = (message, type = 'success') => useToastStore.getState().show(message, type);

export function ToastContainer() {
    const toast = useToastStore((s) => s.toast);
    const hide = useToastStore((s) => s.hide);
    const insets = useSafeAreaInsets();
    const anim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!toast) return undefined;
        anim.setValue(0);
        Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
        const t = setTimeout(() => {
            Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => hide());
        }, 2800);
        return () => clearTimeout(t);
    }, [toast, anim, hide]);

    if (!toast) return null;
    const tone = toast.type === 'error' ? colors.danger : toast.type === 'info' ? colors.primary : colors.success;
    return (
        <Animated.View
            pointerEvents="none"
            style={[styles.wrap, { top: insets.top + 8, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }]}
        >
            <View style={[styles.toast, { borderLeftColor: tone }]}>
                <Icon name={toast.type === 'error' ? 'alert' : 'checkCircle'} size={20} color={tone} />
                <Text style={styles.text}>{toast.message}</Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { position: 'absolute', left: 16, right: 16, zIndex: 999 },
    toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, borderLeftWidth: 4, ...shadow },
    text: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
});
