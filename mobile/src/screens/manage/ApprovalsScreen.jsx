import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, EmptyState, ErrorBanner, Field, Screen, Sheet, FadeIn } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { useLoad } from '../../hooks';
import { listForms, reviewForm } from '../../services/api';
import usePendingStore, { refreshPending } from '../../store/pendingStore';
import { font } from '../../theme';
import { formatDate, formatDateTime, reasonLabel, statusLabel, statusTone } from '../../utils/format';
import { Segments } from './common';

const TYPES = [['overtime', 'Mesai'], ['leave', 'İzin'], ['purchase', 'Satın Alma'], ['status', 'Durum']];

function detail(type, f) {
    if (type === 'overtime') return `${formatDate(f.date)} · ${f.start_time}–${f.end_time} (${f.hours} sa)`;
    if (type === 'leave') return `${formatDate(f.date)} · ${f.reason}`;
    if (type === 'purchase') return `${f.product_name} · ${f.quantity} adet\n${f.reason}`;
    return `${reasonLabel(f.reason)}${f.description ? '\n' + f.description : ''}`;
}

export default function ApprovalsScreen() {
    const counts = usePendingStore();
    const [type, setType] = useState('overtime');
    const [onlyOpen, setOnlyOpen] = useState('open');
    const [selected, setSelected] = useState(null);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState('');
    const openStatus = type === 'status' ? 'open' : 'pending';
    const loader = useCallback(async () => {
        const res = await listForms(type, onlyOpen === 'open' ? openStatus : null);
        return res.error ? res : { data: { type, rows: res.data } };
    }, [type, onlyOpen, openStatus]);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);
    const rows = data?.type === type ? data.rows : null;

    const decide = async (decision) => {
        setBusy(decision);
        const { error: err } = await reviewForm(type, selected.id, decision, type === 'status' ? null : note.trim());
        setBusy('');
        if (err) return showToast(err, 'error');
        showToast('Form güncellendi.');
        setSelected(null);
        reload();
        refreshPending();
        return undefined;
    };

    return (
        <Screen ready={!loading} refreshing={refreshing} onRefresh={refresh}>
            <Segments options={TYPES.map(([k, l]) => [k, l, counts[k]])} value={type} onChange={setType} />
            <Segments options={[['open', 'Bekleyenler'], ['all', 'Tümü']]} value={onlyOpen} onChange={setOnlyOpen} />
            <ErrorBanner message={error} onRetry={reload} />
            {!rows ? null : (
                <FadeIn key={type}>
                    {rows.length === 0 ? <EmptyState icon="checkCircle" title="Bekleyen form yok" /> : rows.map((f) => (
                <Card key={f.id} onPress={() => { setSelected(f); setNote(f.review_note || ''); }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <Text style={[font.h3, { flex: 1 }]}>{f.user_name}</Text>
                        <Chip label={statusLabel(f.status)} tone={statusTone(f.status)} />
                    </View>
                    <Text style={[font.body, { marginTop: 6 }]}>{detail(type, f)}</Text>
                    <Text style={[font.small, { marginTop: 6 }]}>{f.department ? `${f.department} · ` : ''}{formatDateTime(f.created_at)}</Text>
                </Card>
            ))}
                </FadeIn>
            )}
            <Sheet visible={!!selected} onClose={() => setSelected(null)} title={selected?.user_name}>
                {selected ? (
                    <>
                        <Text style={[font.body, { marginBottom: 14 }]}>{detail(type, selected)}</Text>
                        {type === 'status' ? (
                            <Button title={selected.status === 'open' ? 'Çözüldü olarak işaretle' : 'Yeniden aç'} loading={!!busy}
                                onPress={() => decide(selected.status === 'open' ? 'resolved' : 'open')} />
                        ) : (
                            <>
                                <Field label="Not (opsiyonel)" value={note} onChangeText={setNote} multiline placeholder="Çalışana görünecek not" />
                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                    <Button title="Reddet" variant="danger" loading={busy === 'rejected'} disabled={!!busy} onPress={() => decide('rejected')} style={{ flex: 1 }} />
                                    <Button title="Onayla" variant="success" loading={busy === 'approved'} disabled={!!busy} onPress={() => decide('approved')} style={{ flex: 1 }} />
                                </View>
                            </>
                        )}
                    </>
                ) : null}
            </Sheet>
        </Screen>
    );
}
