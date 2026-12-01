import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { getPartRoute } from '../services/adminService';
import { colors, radius, shadow } from '../theme';

function formatDate(dateString) {
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

function buildRouteLabel(entry) {
    let action;
    if (entry.action === 'continue') {
        action = `${entry.machine_name} Makinasında İşleme Devam Ediyor`;
    } else if (entry.action === 'complete') {
        action = `${entry.machine_name} Makinasında İşi Bitirdi`;
    } else {
        action = `${entry.machine_name} Makinasında İşleme Aldı`;
    }
    return `${entry.worker_name} ${action}.`;
}

/**
 * @param {{visible: boolean, partId: string|null, partName: string|null, onClose: () => void}} props
 */
export default function PartRouteModal({ visible, partId, partName, onClose }) {
    const [route, setRoute] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!visible || !partId) return;
        setLoading(true);
        setError(null);
        getPartRoute(partId).then(({ data, error: err }) => {
            if (err) setError(err);
            else setRoute(data ?? []);
            setLoading(false);
        });
    }, [visible, partId]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.sheet, shadow.soft]} onPress={() => {}}>
                    <View style={styles.handle} />

                    <Text style={styles.title}>{partName ?? 'Parça Rotası'}</Text>
                    <Text style={styles.subtitle}>İşlem geçmişi</Text>

                    {loading && (
                        <View style={styles.center}>
                            <ActivityIndicator color={colors.primary} size="large" />
                        </View>
                    )}

                    {!loading && error && (
                        <View style={styles.center}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    {!loading && !error && route.length === 0 && (
                        <View style={styles.center}>
                            <Text style={styles.emptyText}>Bu parça için henüz işlem kaydı yok.</Text>
                        </View>
                    )}

                    {!loading && !error && route.length > 0 && (
                        <ScrollView
                            style={styles.scroll}
                            showsVerticalScrollIndicator={false}
                        >
                            {route.map((entry, index) => (
                                <View key={entry.id} style={styles.routeItem}>
                                    <View style={styles.timelineLeft}>
                                        <View style={[
                                            styles.timelineDot,
                                            index === 0 && styles.timelineDotFirst,
                                        ]} />
                                        {index < route.length - 1 && <View style={styles.timelineLine} />}
                                    </View>
                                    <View style={styles.routeContent}>
                                        <Text style={styles.routeDate}>{formatDate(entry.created_at)}</Text>
                                        <Text style={styles.routeLabel}>{buildRouteLabel(entry)}</Text>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    )}

                    <Pressable
                        style={styles.closeButton}
                        onPress={onClose}
                        accessibilityRole="button"
                    >
                        <Text style={styles.closeButtonText}>Kapat</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 20,
        paddingBottom: 32,
        paddingTop: 12,
        maxHeight: '80%',
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.border,
        alignSelf: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 2,
    },
    subtitle: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 20,
    },
    center: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    errorText: {
        fontSize: 14,
        color: '#dc2626',
        textAlign: 'center',
    },
    emptyText: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    scroll: {
        maxHeight: 360,
        marginBottom: 16,
    },
    routeItem: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    timelineLeft: {
        width: 24,
        alignItems: 'center',
        marginRight: 12,
    },
    timelineDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.textSecondary,
        marginTop: 4,
    },
    timelineDotFirst: {
        backgroundColor: colors.primary,
    },
    timelineLine: {
        flex: 1,
        width: 2,
        backgroundColor: colors.border,
        marginTop: 2,
        marginBottom: -4,
    },
    routeContent: {
        flex: 1,
        paddingBottom: 16,
    },
    routeDate: {
        fontSize: 11,
        color: colors.textSecondary,
        marginBottom: 3,
    },
    routeLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.text,
        lineHeight: 20,
    },
    closeButton: {
        backgroundColor: colors.backgroundSecondary,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
});