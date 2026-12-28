import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font } from '../theme';
import { FORM_TYPE_LABELS, formatDate, formatDateTime, reasonLabel, statusLabel, statusTone } from '../utils/format';
import { Card, Chip, IconBadge } from './ui';

const TYPE_ICON = { overtime: ['clock', 'primary'], leave: ['calendar', 'purple'], status: ['alert', 'warning'], purchase: ['cart', 'success'] };

/** me_list_forms satırı */
export function FormRow({ item }) {
    const [icon, tone] = TYPE_ICON[item.type] || ['file', 'primary'];
    let detail = '';
    if (item.type === 'overtime') detail = `${formatDate(item.date)} · ${item.start_time}–${item.end_time} (${item.hours} sa)`;
    if (item.type === 'leave') detail = `${formatDate(item.date)} · ${item.reason}`;
    if (item.type === 'status') detail = `${reasonLabel(item.reason)}${item.description ? ' · ' + item.description : ''}`;
    if (item.type === 'purchase') detail = `${item.product_name} · ${item.quantity} adet · ${item.reason}`;
    return (
        <Card style={styles.row}>
            <IconBadge name={icon} tone={tone} />
            <View style={{ flex: 1 }}>
                <Text style={font.h3}>{FORM_TYPE_LABELS[item.type]}</Text>
                <Text style={[font.small, { marginTop: 2 }]} numberOfLines={2}>{detail}</Text>
                {item.review_note ? <Text style={[font.small, { marginTop: 3, fontStyle: 'italic' }]}>“{item.review_note}”</Text> : null}
                <Text style={[font.small, { marginTop: 4, fontSize: 12 }]}>{item.department ? `${item.department} · ` : ''}{formatDateTime(item.created_at)}</Text>
            </View>
            <Chip label={statusLabel(item.status)} tone={statusTone(item.status)} />
        </Card>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
});
