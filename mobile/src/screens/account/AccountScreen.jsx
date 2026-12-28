import React, { useState } from 'react';
import { currentVersion } from '../../services/updateService';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import { showToast } from '../../components/Toast';
import { Avatar, Button, Card, Chip, ConfirmModal, Field, IconBadge, InfoRow, Screen, Sheet } from '../../components/ui';
import { changePassword, deleteMyAccount } from '../../services/api';
import useAuthStore from '../../store/authStore';
import { colors, font, radius, shadow, space } from '../../theme';
import { roleLabel, roleRank } from '../../utils/format';

export default function AccountScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const user = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);
    const [pwOpen, setPwOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [cur, setCur] = useState('');
    const [next, setNext] = useState('');
    const [again, setAgain] = useState('');
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const canAuthorize = roleRank(user?.role) >= 50;

    const savePassword = async () => {
        const e = {};
        if (!cur) e.cur = 'Mevcut şifreyi girin.';
        if (next.length < 6) e.next = 'Yeni şifre en az 6 karakter olmalı.';
        if (next !== again) e.again = 'Şifreler eşleşmiyor.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setSaving(true);
        const { error } = await changePassword(cur, next);
        setSaving(false);
        if (error) return setErrors({ cur: error });
        showToast('Şifreniz güncellendi.');
        setPwOpen(false);
        setCur(''); setNext(''); setAgain('');
    };

    const deleteAccount = async () => {
        setDeleteOpen(false);
        const { error } = await deleteMyAccount();
        if (error) return showToast(error, 'error');
        showToast('Hesabınız silindi.');
        return signOut(false);
    };

    return (
        <Screen padded={false}>
            <View style={[styles.hero, { paddingTop: insets.top + 20 }]}>
                <Avatar name={user?.full_name} size={72} />
                <View style={styles.heroText}>
                    <Text style={styles.name} numberOfLines={2}>{user?.full_name}</Text>
                    <Chip label={roleLabel(user?.role)} tone="light" style={{ marginTop: 8 }} />
                </View>
            </View>

            <View style={{ padding: space.lg }}>
                <Card style={{ alignItems: 'center' }}>
                    <Text style={font.h3}>Kişisel QR Kartım</Text>
                    <Text style={[font.small, { marginBottom: 16, marginTop: 2 }]}>Girişte QR ile giriş sekmesinden okutabilirsiniz.</Text>
                    <View style={styles.qrBox}>{user?.qr_value ? <QRCode value={user.qr_value} size={176} /> : null}</View>
                    <Text style={[font.small, { marginTop: 12, textAlign: 'center' }]}>Bu kod size özeldir, değişmez. Başkalarıyla paylaşmayın.</Text>
                </Card>

                <Card>
                    <InfoRow label="Ad Soyad" value={user?.full_name} />
                    <InfoRow label="Rol" value={roleLabel(user?.role)} />
                    <InfoRow label="Uygulama Sürümü" value={`v${currentVersion}`} />
                </Card>

                <Menu icon="file" tone="primary" title="Form Geçmişim" sub="Mesai, izin, durum ve satın alma" onPress={() => navigation.navigate('FormHistory')} />
                {canAuthorize ? <Menu icon="monitor" tone="success" title="Masaüstü Yetkilendir" sub="QR ile cihaz ekle ve yetkili cihazlar" onPress={() => navigation.navigate('Devices')} /> : null}
                <Menu icon="key" tone="warning" title="Şifre Değiştir" sub="Hesap şifrenizi güncelleyin" onPress={() => setPwOpen(true)} />
                <Button title="Çıkış Yap" variant="dangerSoft" icon="logout" onPress={() => setLogoutOpen(true)} style={{ marginTop: space.md }} />
                <Button title="Hesabımı Sil" variant="outline" small onPress={() => setDeleteOpen(true)} style={{ marginTop: space.sm }} />
            </View>

            <Sheet visible={pwOpen} onClose={() => setPwOpen(false)} title="Şifre Değiştir">
                <Field label="Mevcut Şifre" secure value={cur} onChangeText={setCur} error={errors.cur} />
                <Field label="Yeni Şifre" secure value={next} onChangeText={setNext} error={errors.next} />
                <Field label="Yeni Şifre (Tekrar)" secure value={again} onChangeText={setAgain} error={errors.again} />
                <Button title="Kaydet" onPress={savePassword} loading={saving} />
            </Sheet>
            <ConfirmModal visible={logoutOpen} title="Çıkış yap" confirmText="Çıkış Yap" danger
                message="Oturumunuz kapatılacak. Tekrar giriş yapmanız gerekir." onConfirm={() => signOut(true)} onCancel={() => setLogoutOpen(false)} />
            <ConfirmModal visible={deleteOpen} title="Hesabımı sil" confirmText="Hesabımı Sil" danger
                message="Hesabınız silinecek, tüm cihazlardaki oturumlarınız kapanacak. Bu işlem geri alınamaz. Geçmiş iş ve form kayıtları şirket kaydı olarak saklanır."
                onConfirm={deleteAccount} onCancel={() => setDeleteOpen(false)} />
        </Screen>
    );
}

function Menu({ icon, tone, title, sub, onPress }) {
    return (
        <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBadge name={icon} tone={tone} />
            <View style={{ flex: 1 }}>
                <Text style={font.h3}>{title}</Text>
                <Text style={font.small}>{sub}</Text>
            </View>
            <Icon name="chevronRight" size={20} color={colors.textSecondary} />
        </Card>
    );
}

const styles = StyleSheet.create({
    hero: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: space.lg, paddingBottom: 26, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    heroText: { flex: 1, alignItems: 'flex-start' },
    name: { color: colors.white, fontSize: 22, fontWeight: '800' },
    username: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 2 },
    qrBox: { padding: 16, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, ...shadow },
});
