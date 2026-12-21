import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import { QrScanner } from '../../components/Scanner';
import { Button, Field, Screen } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { loginWithPassword, loginWithQr } from '../../services/api';
import useAuthStore from '../../store/authStore';
import { colors, font, radius, shadow, space } from '../../theme';

export default function LoginScreen() {
    const insets = useSafeAreaInsets();
    const signIn = useAuthStore((s) => s.signIn);
    const [mode, setMode] = useState('password');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        const e = {};
        if (!password) e.password = 'Şifre gerekli.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setLoading(true);
        const { data, error } = await loginWithPassword(password);
        setLoading(false);
        if (error) return showToast(error, 'error');
        signIn(data.user, data.token);
    };

    const onQr = async (text) => {
        const { data, error } = await loginWithQr(text);
        if (error) return error;
        signIn(data.user, data.token);
        return undefined;
    };

    return (
        <View style={styles.root}>
            <View style={[styles.hero, { paddingTop: insets.top + 36 }]}>
                <View style={styles.logo}><Image source={require('../../../assets/login-icon.png')} style={styles.logoImg} resizeMode="contain" /></View>
                <Text style={styles.brand}>Üçler Makina</Text>
                <Text style={styles.tagline}>Üretim · Form · QR takip sistemi</Text>
            </View>

            <View style={styles.sheet}>
                <View style={styles.tabs}>
                    {[['password', 'Şifre ile Giriş', 'lock'], ['qr', 'QR ile Giriş', 'qr']].map(([key, label, icon]) => (
                        <Pressable key={key} onPress={() => setMode(key)} style={[styles.tab, mode === key && styles.tabActive]}>
                            <Icon name={icon} size={16} color={mode === key ? colors.primary : colors.textSecondary} />
                            <Text style={[styles.tabText, mode === key && { color: colors.primary }]}>{label}</Text>
                        </Pressable>
                    ))}
                </View>

                {mode === 'password' ? (
                    <Screen contentStyle={{ paddingTop: space.xl }} style={{ backgroundColor: 'transparent' }}>
                        <Field label="Şifre" icon="lock" secure value={password} onChangeText={(t) => { setPassword(t); setErrors({}); }}
                            placeholder="Şifrenizi girin" error={errors.password} onSubmitEditing={submit}
                            returnKeyType="go" textContentType="password" />
                        <Button title="Giriş Yap" onPress={submit} loading={loading} style={{ marginTop: space.sm }} />
                    </Screen>
                ) : (
                    <View style={{ flex: 1, paddingTop: space.lg }}>
                        <Text style={[font.small, { textAlign: 'center', marginBottom: space.md }]}>Kişisel QR kartınızı kameraya gösterin.</Text>
                        <View style={styles.scanBox}><QrScanner onScan={onQr} hint="Kişisel QR kodunuzu okutun" /></View>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.primary },
    hero: { alignItems: 'center', paddingBottom: 34 },
    logoImg: { width: 124, height: 70 },
    logo: { width: 148, height: 92, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow },
    brand: { color: colors.white, fontSize: 30, fontWeight: '800', marginTop: 14 },
    tagline: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
    sheet: { flex: 1, backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: space.lg, paddingTop: space.xl },
    tabs: { flexDirection: 'row', backgroundColor: '#E8EFFA', borderRadius: radius.md, padding: 4 },
    tab: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: radius.sm },
    tabActive: { backgroundColor: colors.white, ...shadow },
    tabText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
    scanBox: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', marginBottom: space.lg },
});
