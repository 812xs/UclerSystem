import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from '../../components/Icon';
import { PartImages } from '../../components/PartImages';
import { showToast } from '../../components/Toast';
import { Button, Card, Chip, EmptyState, ErrorBanner, IconBadge, InfoRow, Screen, SectionTitle } from '../../components/ui';
import { completeOperation, startPart } from '../../services/api';
import { colors, font, radius } from '../../theme';
import { formatDateTime } from '../../utils/format';

export default function PartOperationScreen({ navigation, route }) {
    const { part, active_operation: op, machines } = route.params.scan;
    const [machineId, setMachineId] = useState(op?.is_mine ? op.machine_id : machines.length === 1 ? machines[0].id : null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const finish = (msg) => { showToast(msg); navigation.goBack(); };

    const start = async () => {
        if (!machineId) return setError('Lütfen işlemin yapılacağı makinayı seçin.');
        setLoading(true);
        setError('');
        const { data, error: err } = await startPart(part.id, machineId);
        setLoading(false);
        if (err) return setError(err);
        finish(data.action === 'continue' ? 'İşe devam ediyorsunuz.' : 'İş başlatıldı.');
    };

    const complete = async () => {
        setLoading(true);
        setError('');
        const { error: err } = await completeOperation(op.id);
        setLoading(false);
        if (err) return setError(err);
        finish('İş tamamlandı olarak işaretlendi.');
    };

    return (
        <Screen>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <IconBadge name="box" size={54} />
                <View style={{ flex: 1 }}>
                    <Text style={font.h2}>{part.name}</Text>
                    <Text style={font.small}>Resim No: {part.drawing_number}</Text>
                </View>
            </Card>

            <PartImages partId={part.id} />

            {op ? (
                <Card tone="warning">
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={font.h3}>Aktif işlem var</Text>
                        <Chip label={op.is_mine ? 'Sizde' : 'Başkasında'} tone={op.is_mine ? 'primary' : 'warning'} />
                    </View>
                    <InfoRow label="Çalışan" value={op.is_mine ? 'Siz' : op.worker_name} />
                    <InfoRow label="Makina" value={op.machine_name} />
                    <InfoRow label="Başlangıç" value={formatDateTime(op.started_at)} />
                    {!op.is_mine ? <Text style={[font.small, { marginTop: 8 }]}>Devam ederseniz işlem size devredilir.</Text> : null}
                </Card>
            ) : null}

            <ErrorBanner message={error} />
            <SectionTitle>Makina Seçin</SectionTitle>
            {machines.length === 0 ? (
                <Card><EmptyState icon="cog" title="Listenizde makina yok" text='Önce "Makinalarım" sekmesinden makina QR kodunu okutup ekleyin.' /></Card>
            ) : machines.map((m) => {
                const on = machineId === m.id;
                return (
                    <Pressable key={m.id} onPress={() => setMachineId(m.id)} style={[styles.machine, on && styles.machineOn]}>
                        <Icon name="cog" size={22} color={on ? colors.primary : colors.textSecondary} />
                        <View style={{ flex: 1 }}>
                            <Text style={font.h3}>{m.name}</Text>
                            {m.area ? <Text style={font.small}>{m.area}</Text> : null}
                        </View>
                        <View style={[styles.radio, on && styles.radioOn]}>{on ? <Icon name="check" size={13} color={colors.white} strokeWidth={3} /> : null}</View>
                    </Pressable>
                );
            })}

            <View style={{ gap: 10, marginTop: 12 }}>
                <Button title={op ? 'İşe Devam Et' : 'İşe Başla'} icon="flash" onPress={start} loading={loading} disabled={machines.length === 0} />
                {op?.is_mine ? <Button title="İşi Tamamla" icon="checkCircle" variant="success" onPress={complete} loading={loading} /> : null}
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    machine: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14, marginBottom: 10 },
    machineOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    radioOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
