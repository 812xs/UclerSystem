import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../../theme';

/** Yatay seçim düğmeleri: options = [[anahtar, etiket, sayı?]] */
export function Segments({ options, value, onChange }) {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.wrap} contentContainerStyle={{ gap: 8 }}>
            {options.map(([key, label, count]) => (
                <Pressable key={key} onPress={() => onChange(key)} style={[styles.item, value === key && styles.on]}>
                    <Text style={[styles.text, value === key && { color: colors.white }]}>{label}</Text>
                    {count ? <View style={styles.badge}><Text style={styles.badgeText}>{count}</Text></View> : null}
                </Pressable>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    wrap: { flexGrow: 0, marginBottom: 14 },
    item: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: '#E8EFFA' },
    on: { backgroundColor: colors.primary },
    text: { fontSize: 13.5, fontWeight: '700', color: colors.textSecondary },
    badge: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
    badgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
});
