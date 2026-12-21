import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, space } from '../theme';
import { DAYS_SHORT, MONTHS, formatDate, formatTime, fromIsoDate, toIsoDate } from '../utils/format';
import Icon from './Icon';
import { Button, Sheet } from './ui';

function PickerButton({ label, value, placeholder, icon, onPress, error }) {
    return (
        <View style={{ marginBottom: space.lg }}>
            <Text style={[font.label, { marginBottom: 6 }]}>{label}</Text>
            <Pressable onPress={onPress} style={[styles.btn, !!error && { borderColor: colors.danger }]}>
                <Icon name={icon} size={18} color={colors.primary} />
                <Text style={[styles.btnText, !value && { color: '#A0AEC0' }]}>{value || placeholder}</Text>
                <Icon name="chevronDown" size={18} color={colors.textSecondary} />
            </Pressable>
            {error ? <Text style={styles.err}>{error}</Text> : null}
        </View>
    );
}

/** Takvim ızgaralı tarih seçici. value: 'YYYY-MM-DD' */
export function DateField({ label, value, onChange, error, placeholder = 'Tarih seçin' }) {
    const [open, setOpen] = useState(false);
    const selected = fromIsoDate(value);
    const [cursor, setCursor] = useState(selected || new Date());

    useEffect(() => { if (open) setCursor(selected || new Date()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    const cells = useMemo(() => {
        const y = cursor.getFullYear();
        const m = cursor.getMonth();
        const offset = (new Date(y, m, 1).getDay() + 6) % 7; // Pazartesi başlangıç
        const days = new Date(y, m + 1, 0).getDate();
        return [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
    }, [cursor]);

    const today = toIsoDate(new Date());
    const move = (n) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

    return (
        <>
            <PickerButton label={label} value={value ? formatDate(value) : ''} placeholder={placeholder} icon="calendar" onPress={() => setOpen(true)} error={error} />
            <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
                <View style={styles.monthRow}>
                    <Pressable onPress={() => move(-1)} style={styles.nav} hitSlop={8}><Icon name="chevronLeft" size={20} color={colors.primary} /></Pressable>
                    <Text style={font.h3}>{MONTHS[cursor.getMonth()]} {cursor.getFullYear()}</Text>
                    <Pressable onPress={() => move(1)} style={styles.nav} hitSlop={8}><Icon name="chevronRight" size={20} color={colors.primary} /></Pressable>
                </View>
                <View style={styles.grid}>
                    {DAYS_SHORT.map((d) => <Text key={d} style={styles.dow}>{d}</Text>)}
                    {cells.map((day, i) => {
                        if (!day) return <View key={`e${i}`} style={styles.cell} />;
                        const iso = toIsoDate(new Date(cursor.getFullYear(), cursor.getMonth(), day));
                        const sel = iso === value;
                        return (
                            <Pressable key={iso} style={styles.cell} onPress={() => { onChange(iso); setOpen(false); }}>
                                <View style={[styles.day, sel && styles.daySel, !sel && iso === today && styles.dayToday]}>
                                    <Text style={[styles.dayText, sel && { color: colors.white, fontWeight: '800' }]}>{day}</Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
                <Button title="Bugün" variant="soft" small onPress={() => { onChange(today); setOpen(false); }} style={{ marginTop: space.md }} />
            </Sheet>
        </>
    );
}

const ITEM_H = 44;
function Wheel({ items, value, onChange }) {
    const ref = useRef(null);
    useEffect(() => {
        const t = setTimeout(() => ref.current?.scrollTo({ y: value * ITEM_H, animated: false }), 30);
        return () => clearTimeout(t);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const settle = (e) => {
        const idx = Math.max(0, Math.min(items.length - 1, Math.round(e.nativeEvent.contentOffset.y / ITEM_H)));
        onChange(idx);
    };
    return (
        <View style={styles.wheel}>
            <View pointerEvents="none" style={styles.wheelBand} />
            <ScrollView
                ref={ref} showsVerticalScrollIndicator={false} snapToInterval={ITEM_H} decelerationRate="fast"
                onMomentumScrollEnd={settle} onScrollEndDrag={settle}
                contentContainerStyle={{ paddingVertical: ITEM_H * 2 }}
            >
                {items.map((it, i) => (
                    <Pressable key={it} style={styles.wheelItem} onPress={() => { ref.current?.scrollTo({ y: i * ITEM_H, animated: true }); onChange(i); }}>
                        <Text style={[styles.wheelText, i === value && { color: colors.primary, fontWeight: '800', fontSize: 24 }]}>{it}</Text>
                    </Pressable>
                ))}
            </ScrollView>
        </View>
    );
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/** Saat seçici (5 dakikalık adımlar). value: 'HH:MM' */
export function TimeField({ label, value, onChange, error, placeholder = 'Saat seçin', defaultValue = '08:00' }) {
    const [open, setOpen] = useState(false);
    const base = /^\d{2}:\d{2}$/.test(value || '') ? value : defaultValue;
    const [h, setH] = useState(Number(base.slice(0, 2)));
    const [m, setM] = useState(Math.round(Number(base.slice(3)) / 5) % 12);

    return (
        <>
            <PickerButton label={label} value={value} placeholder={placeholder} icon="clock" onPress={() => setOpen(true)} error={error} />
            <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
                <View style={styles.wheels}>
                    <Wheel items={HOURS} value={h} onChange={setH} />
                    <Text style={styles.colon}>:</Text>
                    <Wheel items={MINUTES} value={m} onChange={setM} />
                </View>
                <Button title={`Seç  ${formatTime(h, m * 5)}`} onPress={() => { onChange(formatTime(h, m * 5)); setOpen(false); }} style={{ marginTop: space.md }} />
            </Sheet>
        </>
    );
}

const styles = StyleSheet.create({
    btn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 52 },
    btnText: { flex: 1, fontSize: 16, color: colors.text, fontWeight: '500' },
    err: { color: colors.danger, fontSize: 12.5, marginTop: 5 },
    monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.md },
    nav: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    dow: { width: `${100 / 7}%`, textAlign: 'center', color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 6 },
    cell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
    day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    daySel: { backgroundColor: colors.primary },
    dayToday: { borderWidth: 1.5, borderColor: colors.primary },
    dayText: { color: colors.text, fontSize: 15, fontWeight: '500' },
    wheels: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 },
    wheel: { width: 90, height: ITEM_H * 5, overflow: 'hidden' },
    wheelBand: { position: 'absolute', top: ITEM_H * 2, left: 0, right: 0, height: ITEM_H, backgroundColor: colors.primarySoft, borderRadius: radius.md },
    wheelItem: { height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
    wheelText: { fontSize: 20, color: colors.textSecondary },
    colon: { fontSize: 28, fontWeight: '800', color: colors.text },
});
