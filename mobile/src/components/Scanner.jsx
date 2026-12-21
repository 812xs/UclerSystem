import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius } from '../theme';
import Icon from './Icon';
import { Button } from './ui';

/**
 * Kamera ile QR okutur. onScan(data) → Promise<string|void>.
 * Hata mesajı (string) dönerse alt bantta gösterilir ve tarama devam eder; aksi halde başarı sayılır.
 */
export function QrScanner({ onScan, hint = 'QR kodu çerçeveye hizalayın' }) {
    const [permission, requestPermission] = useCameraPermissions();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const lock = useRef(false);
    const last = useRef({ data: '', at: 0 });

    useEffect(() => {
        if (permission && !permission.granted && permission.canAskAgain) requestPermission();
    }, [permission]); // eslint-disable-line react-hooks/exhaustive-deps

    const handle = useCallback(async ({ data }) => {
        const now = Date.now();
        if (lock.current) return;
        if (data === last.current.data && now - last.current.at < 2500) return;
        lock.current = true;
        last.current = { data, at: now };
        setBusy(true);
        setMessage('');
        try {
            const err = await onScan(data);
            if (typeof err === 'string' && err) setMessage(err);
        } finally {
            setBusy(false);
            lock.current = false;
            last.current.at = Date.now();
        }
    }, [onScan]);

    if (!permission) return <View style={styles.fill} />;
    if (!permission.granted) {
        return (
            <View style={[styles.fill, styles.center, { padding: 28 }]}>
                <View style={styles.permIcon}><Icon name="qr" size={34} color={colors.primary} /></View>
                <Text style={[font.h3, { marginTop: 16, textAlign: 'center' }]}>Kamera izni gerekli</Text>
                <Text style={[font.small, { marginTop: 6, textAlign: 'center', marginBottom: 20 }]}>QR kod okutmak için kamera erişimine izin verin.</Text>
                {permission.canAskAgain
                    ? <Button title="İzin Ver" onPress={requestPermission} />
                    : <Button title="Ayarları Aç" onPress={() => Linking.openSettings()} />}
            </View>
        );
    }

    return (
        <View style={styles.fill}>
            <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={handle}
            />
            <View style={styles.overlay} pointerEvents="none">
                <View style={styles.frame}>
                    {['tl', 'tr', 'bl', 'br'].map((c) => <View key={c} style={[styles.corner, styles[c]]} />)}
                </View>
                <Text style={styles.hint}>{busy ? 'Okunuyor…' : hint}</Text>
            </View>
            {message ? (
                <View style={styles.msg}>
                    <Icon name="alert" size={18} color={colors.white} />
                    <Text style={styles.msgText}>{message}</Text>
                </View>
            ) : null}
        </View>
    );
}

/** Tam ekran tarayıcı penceresi */
export function ScanModal({ visible, title, hint, onClose, onScan }) {
    const insets = useSafeAreaInsets();
    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={{ flex: 1, backgroundColor: '#000' }}>
                {visible ? <QrScanner onScan={onScan} hint={hint} /> : null}
                <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
                    <Pressable onPress={onClose} style={styles.close} hitSlop={10}>
                        <Icon name="x" size={22} color={colors.white} />
                    </Pressable>
                    <Text style={styles.title}>{title}</Text>
                    <View style={{ width: 40 }} />
                </View>
            </View>
        </Modal>
    );
}

const SIZE = 240;
const styles = StyleSheet.create({
    fill: { flex: 1, backgroundColor: colors.background },
    center: { alignItems: 'center', justifyContent: 'center' },
    permIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    frame: { width: SIZE, height: SIZE },
    corner: { position: 'absolute', width: 38, height: 38, borderColor: colors.white },
    tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
    tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
    bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
    br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
    hint: { marginTop: 28, color: colors.white, fontWeight: '600', fontSize: 15, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, overflow: 'hidden' },
    msg: { position: 'absolute', left: 16, right: 16, bottom: 40, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.danger, padding: 14, borderRadius: radius.md },
    msgText: { color: colors.white, flex: 1, fontWeight: '600' },
    topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
    close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
    title: { color: colors.white, fontWeight: '700', fontSize: 17 },
});
