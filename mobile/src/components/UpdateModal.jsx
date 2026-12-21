import React from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, space } from '../theme';
import { currentVersion } from '../services/updateService';

export default function UpdateModal({ info, onClose }) {
    if (!info) return null;
    return (
        <Modal transparent animationType="fade" visible onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <View style={styles.card}>
                    <Text style={styles.title}>Yeni sürüm var</Text>
                    <Text style={styles.text}>v{currentVersion} → <Text style={styles.bold}>v{info.version}</Text></Text>
                    <Text style={styles.hint}>Güncellemek için indirip kurun.</Text>
                    <Pressable style={styles.primary} onPress={() => Linking.openURL(info.url)}>
                        <Text style={styles.primaryText}>İndir</Text>
                    </Pressable>
                    <Pressable style={styles.secondary} onPress={onClose}>
                        <Text style={styles.secondaryText}>Sonra</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.xl },
    card: { width: '100%', maxWidth: 360, backgroundColor: colors.white, borderRadius: radius.xl, padding: space.xl, ...shadow },
    title: { fontSize: 20, fontWeight: '800', color: colors.text },
    text: { fontSize: 15, color: colors.text, marginTop: space.sm },
    bold: { fontWeight: '800', color: colors.primary },
    hint: { fontSize: 13, color: colors.textSecondary, marginTop: space.xs, marginBottom: space.lg },
    primary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 13, alignItems: 'center' },
    primaryText: { color: colors.white, fontWeight: '700', fontSize: 15 },
    secondary: { paddingVertical: 12, alignItems: 'center', marginTop: space.xs },
    secondaryText: { color: colors.textSecondary, fontWeight: '600' },
});
