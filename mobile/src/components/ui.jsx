import React, { useContext, useEffect, useRef, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import {
    ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl,
    ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, shadow, space } from '../theme';
import Icon from './Icon';

/** Yavaş ve yumuşak giriş animasyonu (solma + hafif yukarı kayma). */
export function FadeIn({ children, delay = 0, duration = 450, distance = 10, style }) {
    const v = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(v, { toValue: 1, duration, delay, useNativeDriver: true }).start();
    }, [v, duration, delay]);
    return (
        <Animated.View style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }, style]}>
            {children}
        </Animated.View>
    );
}

/** Kaydırılabilir ekran iskeleti: klavye, yenileme, güvenli alan. */
/**
 * ready=false iken hiçbir içerik/şablon çizilmez; hazır olunca tüm ekran tek parça olarak belirir.
 */
export function Screen({ children, refreshing, onRefresh, scroll = true, padded = true, style, contentStyle, ready = true, animate = true }) {
    // Ekrana geri dönüldüğünde kaydırma konumu korunur (başa atmaz).
    const nav = useContext(NavigationContext);
    const scrollRef = useRef(null);
    const offset = useRef(0);
    useEffect(() => {
        if (!nav) return undefined;
        return nav.addListener('focus', () => {
            const y = offset.current;
            if (y > 0) requestAnimationFrame(() => scrollRef.current?.scrollTo({ y, animated: false }));
        });
    }, [nav]);
    const body = scroll ? (
        <ScrollView
            ref={scrollRef}
            onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; }}
            scrollEventThrottle={32}
            style={styles.flex}
            contentContainerStyle={[padded && styles.padded, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}
        >
            {children}
        </ScrollView>
    ) : (
        <View style={[styles.flex, padded && styles.padded, contentStyle]}>{children}</View>
    );
    return (
        <KeyboardAvoidingView style={[styles.screen, style]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {!ready ? <Waiting /> : animate ? <FadeIn style={styles.flex}>{body}</FadeIn> : body}
        </KeyboardAvoidingView>
    );
}

/** Veri beklenirken boş zemin; yalnızca uzun sürerse dönen simge. */
export function Waiting() {
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setSlow(true), 700);
        return () => clearTimeout(t);
    }, []);
    return <View style={styles.flex}>{slow ? <Loader /> : null}</View>;
}

/** Üst başlık bandı (Ana Sayfa/Makinalarım/Parçalarım gibi sekme ekranları için). */
export function PageHeader({ title, subtitle, right }) {
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.pageHeader, { paddingTop: insets.top + 12 }]}>
            <View style={styles.flex}>
                <Text style={font.h1}>{title}</Text>
                {subtitle ? <Text style={[font.small, { marginTop: 2 }]}>{subtitle}</Text> : null}
            </View>
            {right}
        </View>
    );
}

export function Card({ children, style, onPress, tone }) {
    const toneStyle = tone ? { borderLeftWidth: 4, borderLeftColor: colors[tone] } : null;
    if (onPress) {
        return (
            <Pressable onPress={onPress} style={({ pressed }) => [styles.card, toneStyle, style, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
                {children}
            </Pressable>
        );
    }
    return <View style={[styles.card, toneStyle, style]}>{children}</View>;
}

export function SectionTitle({ children, action, onAction }) {
    return (
        <View style={styles.sectionRow}>
            <Text style={font.h3}>{children}</Text>
            {action ? <Pressable onPress={onAction} hitSlop={8}><Text style={styles.link}>{action}</Text></Pressable> : null}
        </View>
    );
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style, small }) {
    const isPrimary = variant === 'primary';
    const bg = { primary: colors.primary, soft: colors.primarySoft, danger: colors.danger, dangerSoft: colors.dangerSoft, success: colors.success, outline: colors.surface }[variant];
    const fg = { primary: colors.white, soft: colors.primaryDark, danger: colors.white, dangerSoft: colors.danger, success: colors.white, outline: colors.primary }[variant];
    const off = disabled || loading;
    return (
        <Pressable
            onPress={off ? undefined : onPress}
            style={({ pressed }) => [
                styles.button, small && styles.buttonSmall,
                { backgroundColor: bg, opacity: off ? 0.55 : pressed ? 0.88 : 1 },
                variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary },
                isPrimary && shadow, style,
            ]}
        >
            {loading ? <ActivityIndicator color={fg} /> : (
                <>
                    {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} /> : null}
                    <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
                </>
            )}
        </Pressable>
    );
}

export function Field({ label, error, icon, secure, right, style, inputStyle, ...props }) {
    const [focus, setFocus] = useState(false);
    const [hidden, setHidden] = useState(true);
    return (
        <View style={[{ marginBottom: space.lg }, style]}>
            {label ? <Text style={[font.label, { marginBottom: 6 }]}>{label}</Text> : null}
            <View style={[styles.inputWrap, focus && styles.inputFocus, !!error && styles.inputError, props.editable === false && { backgroundColor: colors.background }]}>
                {icon ? <Icon name={icon} size={18} color={focus ? colors.primary : colors.textSecondary} /> : null}
                <TextInput
                    autoComplete="off"
                    autoCorrect={false}
                    importantForAutofill="no"
                    textContentType={secure ? 'password' : 'none'}
                    {...props}
                    secureTextEntry={secure && hidden}
                    onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
                    onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
                    placeholderTextColor="#A0AEC0"
                    style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }, inputStyle]}
                />
                {secure ? (
                    <Pressable onPress={() => setHidden((v) => !v)} hitSlop={10}>
                        <Icon name={hidden ? 'eye' : 'eyeOff'} size={18} color={colors.textSecondary} />
                    </Pressable>
                ) : right}
            </View>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
    );
}

const TONES = {
    primary: [colors.primarySoft, colors.primaryDark],
    success: [colors.successSoft, '#067647'],
    warning: [colors.warningSoft, '#B54708'],
    danger: [colors.dangerSoft, '#B42318'],
    purple: [colors.purpleSoft, '#5925DC'],
    neutral: ['#EDF2F7', colors.textSecondary],
    light: ['#FFFFFF', colors.primaryDark], // koyu/mavi zemin üstünde okunaklı rozet
};
export function Chip({ label, tone = 'neutral', style }) {
    const [bg, fg] = TONES[tone] || TONES.neutral;
    return (
        <View style={[styles.chip, { backgroundColor: bg }, style]}>
            <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
        </View>
    );
}

export function IconBadge({ name, tone = 'primary', size = 44 }) {
    const [bg, fg] = TONES[tone] || TONES.primary;
    return (
        <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={name} size={size * 0.5} color={fg} />
        </View>
    );
}

export function Avatar({ name, size = 52 }) {
    const initials = String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toLocaleUpperCase('tr-TR')).join('');
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.white, fontWeight: '800', fontSize: size * 0.38 }}>{initials}</Text>
        </View>
    );
}

export function EmptyState({ icon = 'box', title, text, action, onAction }) {
    return (
        <View style={styles.empty}>
            <View style={styles.emptyCircle}><Icon name={icon} size={34} color={colors.primary} /></View>
            <Text style={[font.h3, { marginTop: space.lg, textAlign: 'center' }]}>{title}</Text>
            {text ? <Text style={[font.small, { marginTop: 6, textAlign: 'center', lineHeight: 19 }]}>{text}</Text> : null}
            {action ? <Button title={action} onPress={onAction} small style={{ marginTop: space.lg, alignSelf: 'center', paddingHorizontal: 22 }} icon="plus" /> : null}
        </View>
    );
}

export function Loader({ text }) {
    return (
        <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
            {text ? <Text style={[font.small, { marginTop: 10 }]}>{text}</Text> : null}
        </View>
    );
}

export function ErrorBanner({ message, onRetry }) {
    if (!message) return null;
    return (
        <View style={styles.errorBanner}>
            <Icon name="alert" size={18} color={colors.danger} />
            <Text style={styles.errorBannerText}>{message}</Text>
            {onRetry ? <Pressable onPress={onRetry}><Text style={styles.link}>Tekrar dene</Text></Pressable> : null}
        </View>
    );
}

/** Alttan açılan sayfa */
export function Sheet({ visible, onClose, title, children }) {
    const insets = useSafeAreaInsets();
    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <Pressable style={styles.backdrop} onPress={onClose} />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ maxHeight: '88%' }}>
                <View style={[styles.sheet, { paddingBottom: insets.bottom + 16, flexShrink: 1 }]}>
                    <View style={styles.grabber} />
                    {title ? <Text style={[font.h2, { marginBottom: space.md }]}>{title}</Text> : null}
                    <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>{children}</ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

/** Onay penceresi */
export function ConfirmModal({ visible, title, message, confirmText = 'Onayla', danger, loading, onConfirm, onCancel }) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
            <View style={styles.centerBackdrop}>
                <View style={styles.dialog}>
                    <Text style={font.h2}>{title}</Text>
                    <Text style={[font.body, { marginTop: 8, color: colors.textSecondary, lineHeight: 21 }]}>{message}</Text>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: space.xl }}>
                        <Button title="Vazgeç" variant="soft" onPress={onCancel} style={styles.flex} />
                        <Button title={confirmText} variant={danger ? 'danger' : 'primary'} onPress={onConfirm} loading={loading} style={styles.flex} />
                    </View>
                </View>
            </View>
        </Modal>
    );
}

export function InfoRow({ label, value }) {
    return (
        <View style={styles.infoRow}>
            <Text style={font.small}>{label}</Text>
            <Text style={[font.body, { fontWeight: '600', flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.background },
    padded: { padding: space.lg, paddingBottom: 40 },
    pageHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingBottom: space.md, backgroundColor: colors.background },
    card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, marginBottom: space.md, borderWidth: 1, borderColor: colors.border, ...shadow },
    sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.md, marginBottom: space.md },
    link: { color: colors.primary, fontWeight: '700', fontSize: 14 },
    button: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    buttonSmall: { minHeight: 42, borderRadius: radius.sm, paddingHorizontal: 14 },
    buttonText: { fontSize: 16, fontWeight: '700' },
    inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 52 },
    inputFocus: { borderColor: colors.primary, backgroundColor: '#FAFCFF' },
    inputError: { borderColor: colors.danger },
    input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 12 },
    errorText: { color: colors.danger, fontSize: 12.5, marginTop: 5, fontWeight: '500' },
    chip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
    chipText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.2 },
    empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
    emptyCircle: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    loader: { paddingVertical: 60, alignItems: 'center' },
    errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: 12, marginBottom: space.md },
    errorBannerText: { flex: 1, color: '#B42318', fontSize: 13.5, fontWeight: '500' },
    backdrop: { flex: 1, backgroundColor: colors.overlay },
    sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.lg },
    grabber: { alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 12 },
    centerBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 24 },
    dialog: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: 22 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
});
