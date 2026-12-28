import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, ErrorBanner, InfoRow, Screen, SectionTitle, FadeIn } from '../../components/ui';
import { useLoad } from '../../hooks';
import { getReport } from '../../services/api';
import { font } from '../../theme';
import { MONTHS, formatDate, toIsoDate } from '../../utils/format';
import { Segments } from './common';

/** offset: 0 = bu hafta/ay, -1 = önceki. */
function range(mode, offset) {
    const now = new Date();
    if (mode === 'week') {
        const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
        const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
        return { from: toIsoDate(from), to: toIsoDate(to), label: `${formatDate(toIsoDate(from))} – ${formatDate(toIsoDate(to))}` };
    }
    const from = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const to = new Date(from.getFullYear(), from.getMonth() + 1, 0);
    return { from: toIsoDate(from), to: toIsoDate(to), label: `${MONTHS[from.getMonth()]} ${from.getFullYear()}` };
}

export default function ReportsScreen() {
    const [mode, setMode] = useState('week');
    const [offset, setOffset] = useState(0);
    const r = range(mode, offset);
    const loader = useCallback(() => getReport(r.from, r.to), [r.from, r.to]);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);
    const fresh = data && data.from === r.from && data.to === r.to;
    const t = data?.totals || {};

    return (
        <Screen ready={!loading} refreshing={refreshing} onRefresh={refresh}>
            <Segments options={[['week', 'Haftalık'], ['month', 'Aylık']]} value={mode} onChange={(m) => { setMode(m); setOffset(0); }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <Button title="‹" small variant="soft" onPress={() => setOffset((o) => o - 1)} />
                <Text style={[font.h3, { flex: 1, textAlign: 'center' }]}>{r.label}</Text>
                <Button title="›" small variant="soft" disabled={offset >= 0} onPress={() => setOffset((o) => o + 1)} />
            </View>
            <ErrorBanner message={error} onRetry={reload} />
            {!fresh ? null : (
                <FadeIn key={data.from + data.to}>
                    <Card>
                        <InfoRow label="Başlayan işlem" value={t.ops_started} />
                        <InfoRow label="Tamamlanan işlem" value={t.ops_completed} />
                        <InfoRow label="Mesai (saat)" value={t.overtime_hours} />
                        <InfoRow label="İzin formu" value={t.leave_count} />
                        <InfoRow label="Satın alma formu" value={t.purchase_count} />
                        <InfoRow label="Durum bildirimi" value={t.status_count} />
                    </Card>
                    <SectionTitle>Çalışan Bazlı</SectionTitle>
                    {data.by_worker.map((w) => (
                        <Card key={w.user_id}>
                            <Text style={font.h3}>{w.full_name}</Text>
                            <Text style={[font.small, { marginTop: 4 }]}>
                                İşlem {w.ops_completed}/{w.ops_started} · Mesai {w.overtime_hours} sa · İzin {w.leave_count} · Durum {w.status_count}
                            </Text>
                        </Card>
                    ))}
                </FadeIn>
            )}
        </Screen>
    );
}
