import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FormRow } from '../../components/FormCards';
import { EmptyState, ErrorBanner, Screen, SkeletonList } from '../../components/ui';
import { useLoad } from '../../hooks';
import { getMyForms } from '../../services/api';
import { colors, radius } from '../../theme';

const FILTERS = [['all', 'Tümü'], ['overtime', 'Mesai'], ['leave', 'İzin'], ['status', 'Durum'], ['purchase', 'Satın Alma']];

export default function FormHistoryScreen() {
    const loader = useCallback(() => getMyForms(100), []);
    const { data, error, loading, refreshing, refresh, reload } = useLoad(loader, []);
    const [filter, setFilter] = useState('all');
    const list = data.filter((f) => filter === 'all' || f.type === filter);
    return (
        <Screen refreshing={refreshing} onRefresh={refresh}>
            <View style={styles.filters}>
                {FILTERS.map(([key, label]) => (
                    <Pressable key={key} onPress={() => setFilter(key)} style={[styles.filter, filter === key && styles.on]}>
                        <Text style={[styles.text, filter === key && { color: colors.white }]}>{label}</Text>
                    </Pressable>
                ))}
            </View>
            <ErrorBanner message={error} onRetry={reload} />
            {loading ? <SkeletonList count={4} /> : list.length === 0
                ? <EmptyState icon="file" title="Form bulunamadı" text="Gönderdiğiniz formlar burada listelenir." />
                : list.map((f) => <FormRow key={`${f.type}${f.id}`} item={f} />)}
        </Screen>
    );
}

const styles = StyleSheet.create({
    filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
    filter: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: '#E8EFFA' },
    on: { backgroundColor: colors.primary },
    text: { fontSize: 13.5, fontWeight: '700', color: colors.textSecondary },
});
