import React, { useCallback, useState } from 'react';
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import EmptyState from '../../components/EmptyState';
import FadeInView from '../../components/FadeInView';
import LoadingOverlay from '../../components/LoadingOverlay';
import { showToast } from '../../components/Toast';
import { getForms } from '../../services/adminService';
import { colors, radius, shadow } from '../../theme';

const TABS = [
    { key: 'overtime', label: 'Mesai Formları' },
    { key: 'leave', label: 'İzin Formları' },
    { key: 'status', label: 'Durum Raporları' },
];

function formatDate(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateTime(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

function OvertimeCard({ item, index }) {
    return (
        <FadeInView delay={Math.min(index, 8) * 80}>
            <View style={[styles.card, shadow.soft]}>
                <View style={styles.cardHeader}>
                    <Text style={styles.workerName}>{item.full_name}</Text>
                    <Text style={styles.submittedAt}>{formatDateTime(item.submitted_at)}</Text>
                </View>
                <Text style={styles.department}>Bölüm: {item.department}</Text>
                <Text style={styles.detail}>Tarih: {formatDate(item.work_date)}</Text>
                <Text style={styles.detail}>Saat: {item.start_time} – {item.end_time}</Text>
            </View>
        </FadeInView>
    );
}

function LeaveCard({ item, index }) {
    return (
        <FadeInView delay={Math.min(index, 8) * 80}>
            <View style={[styles.card, shadow.soft]}>
                <View style={styles.cardHeader}>
                    <Text style={styles.workerName}>{item.full_name}</Text>
                    <Text style={styles.submittedAt}>{formatDateTime(item.submitted_at)}</Text>
                </View>
                <Text style={styles.department}>Bölüm: {item.department}</Text>
                <Text style={styles.detail}>İzin Tarihi: {formatDate(item.leave_date)}</Text>
                <Text style={styles.detail}>Neden: {item.reason}</Text>
            </View>
        </FadeInView>
    );
}

function StatusCard({ item, index }) {
    return (
        <FadeInView delay={Math.min(index, 8) * 80}>
            <View style={[styles.card, shadow.soft]}>
                <View style={styles.cardHeader}>
                    <Text style={styles.workerName}>{item.full_name}</Text>
                    <Text style={styles.submittedAt}>{formatDateTime(item.submitted_at)}</Text>
                </View>
                <Text style={styles.department}>Bölüm: {item.department}</Text>
                <Text style={styles.detail}>Sebep: {item.reason}</Text>
                {item.description ? (
                    <Text style={styles.detail}>Açıklama: {item.description}</Text>
                ) : null}
            </View>
        </FadeInView>
    );
}

export default function ReceivedFormsScreen() {
    const [activeTab, setActiveTab] = useState('overtime');
    const [forms, setForms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadForms = useCallback(async (tab) => {
        const { data, error } = await getForms(tab);
        if (error) showToast(error, 'error');
        else setForms(data ?? []);
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            loadForms(activeTab).finally(() => setLoading(false));
        }, [loadForms, activeTab])
    );

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setForms([]);
        setLoading(true);
        loadForms(tab).finally(() => setLoading(false));
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadForms(activeTab);
        setRefreshing(false);
    };

    const renderItem = ({ item, index }) => {
        if (activeTab === 'overtime') return <OvertimeCard item={item} index={index} />;
        if (activeTab === 'leave') return <LeaveCard item={item} index={index} />;
        return <StatusCard item={item} index={index} />;
    };

    const emptyTitles = {
        overtime: 'Mesai formu yok',
        leave: 'İzin formu yok',
        status: 'Durum raporu yok',
    };

    const emptyDescriptions = {
        overtime: 'Çalışanlar mesai formu gönderdiğinde burada görünecek.',
        leave: 'Çalışanlar izin formu gönderdiğinde burada görünecek.',
        status: 'Çalışanlar durum raporu gönderdiğinde burada görünecek.',
    };

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <View style={styles.tabBar}>
                {TABS.map((tab) => (
                    <Pressable
                        key={tab.key}
                        style={[styles.tabButton, activeTab === tab.key && styles.tabButtonActive]}
                        onPress={() => handleTabChange(tab.key)}
                        accessibilityRole="tab"
                    >
                        <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
                            {tab.label}
                        </Text>
                    </Pressable>
                ))}
            </View>

            <FlatList
                data={forms}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
                }
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            title={emptyTitles[activeTab]}
                            description={emptyDescriptions[activeTab]}
                        />
                    ) : null
                }
            />
            <LoadingOverlay visible={loading} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.background,
    },
    tabButton: {
        flex: 1,
        height: 36,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.backgroundSecondary,
    },
    tabButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    tabLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    tabLabelActive: {
        color: colors.white,
    },
    list: {
        padding: 16,
        flexGrow: 1,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    workerName: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text,
        flex: 1,
    },
    submittedAt: {
        fontSize: 11,
        color: colors.textSecondary,
    },
    department: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 4,
    },
    detail: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 2,
        lineHeight: 19,
    },
});
