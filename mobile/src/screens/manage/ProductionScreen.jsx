import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, EmptyState, ErrorBanner, IconBadge, Screen, Sheet, FadeIn } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { useLoad } from '../../hooks';
import { getActiveOperations, getCompletedOperations, getPartRoute } from '../../services/api';
import { font } from '../../theme';
import { formatDateTime } from '../../utils/format';
import { Segments } from './common';

export default function ProductionScreen() {
    const [tab, setTab] = useState('active');
    const [route, setRoute] = useState(null);
    const loader = useCallback(async () => {
        const res = await (tab === 'active' ? getActiveOperations() : getCompletedOperations());
        return res.error ? res : { data: { tab, rows: res.data } };
    }, [tab]);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader);
    const rows = data?.tab === tab ? data.rows : null;

    const openRoute = async (o) => {
        const res = await getPartRoute(o.part_id);
        if (res.error) return showToast(res.error, 'error');
        setRoute({ name: o.part_name, rows: res.data });
        return undefined;
    };

    return (
        <Screen ready={!loading} refreshing={refreshing} onRefresh={refresh}>
            <Segments options={[['active', 'Devam Eden'], ['done', 'Tamamlanan']]} value={tab} onChange={setTab} />
            <ErrorBanner message={error} onRetry={reload} />
            {!rows ? null : (
                <FadeIn key={tab}>
                    {rows.length === 0 ? <EmptyState icon="box" title="Kayıt yok" /> : rows.map((o) => (
                <Card key={o.id} tone={tab === 'active' ? 'primary' : 'success'} onPress={() => openRoute(o)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <IconBadge name="box" tone={tab === 'active' ? 'primary' : 'success'} />
                    <View style={{ flex: 1 }}>
                        <Text style={font.h3}>{o.part_name}</Text>
                        <Text style={font.small}>Resim No: {o.drawing_number}</Text>
                        <Text style={font.small}>{o.worker_name} · {o.machine_name}</Text>
                        <Text style={font.small}>{formatDateTime(o.completed_at || o.updated_at)}{o.duration_minutes != null ? ` · ${o.duration_minutes} dk` : ''}</Text>
                    </View>
                </Card>
            ))}
                </FadeIn>
            )}
            <Sheet visible={!!route} onClose={() => setRoute(null)} title={route ? `${route.name} geçmişi` : ''}>
                {route?.rows.map((l) => (
                    <View key={l.id} style={{ marginBottom: 12 }}>
                        <Text style={font.body}>{l.worker_name} · {l.machine_name}</Text>
                        <Text style={font.small}>{{ start: 'Başladı', continue: 'Devraldı', complete: 'Tamamladı' }[l.action] || l.action} · {formatDateTime(l.created_at)}</Text>
                    </View>
                ))}
            </Sheet>
        </Screen>
    );
}
