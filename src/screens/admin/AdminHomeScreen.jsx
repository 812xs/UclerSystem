import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChevronRightIcon from '../../assets/icons/ChevronRightIcon';
import FadeInView from '../../components/FadeInView';
import useAuthStore from '../../store/authStore';
import { colors, radius, shadow, typography } from '../../theme';

const MENU_ITEMS = [
    {
        key: 'workers',
        label: 'İşçiler',
        description: 'İşçi ekle ve QR kodlarını görüntüle',
        screen: 'WorkerList',
        accentColor: '#1677FF',
    },
    {
        key: 'machines',
        label: 'Makinalar',
        description: 'Makina ekle ve QR kodlarını görüntüle',
        screen: 'MachineList',
        accentColor: '#0956C7',
    },
    {
        key: 'parts',
        label: 'Parçalar',
        description: 'Parça ekle ve QR kodlarını görüntüle',
        screen: 'PartList',
        accentColor: '#172B4D',
    },
    {
        key: 'operations',
        label: 'Aktif İşlemler',
        description: 'Anlık üretim durumunu takip et',
        screen: 'ActiveOperations',
        accentColor: '#1a7f4b',
    },
];

export default function AdminHomeScreen({ navigation }) {
    const user = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <View style={styles.topBar}>
                <View>
                    <Text style={styles.greeting}>Yönetici</Text>
                    <Text style={styles.userName}>{user.full_name}</Text>
                </View>
                <Pressable
                    style={styles.logoutButton}
                    onPress={signOut}
                    accessibilityRole="button"
                    accessibilityLabel="Çıkış Yap"
                >
                    <Text style={styles.logoutText}>Çıkış</Text>
                </Pressable>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.sectionTitle}>Yönetim</Text>

                {MENU_ITEMS.map((item, index) => (
                    <FadeInView key={item.key} delay={index * 140}>
                    <Pressable
                        style={[styles.menuCard, shadow.soft]}
                        onPress={() => navigation.navigate(item.screen)}
                        accessibilityRole="button"
                        accessibilityLabel={item.label}
                    >
                        <View style={[styles.menuAccent, { backgroundColor: item.accentColor }]} />
                        <View style={styles.menuContent}>
                            <Text style={styles.menuLabel}>{item.label}</Text>
                            <Text style={styles.menuDescription}>{item.description}</Text>
                        </View>
                        <ChevronRightIcon size={22} color={colors.textSecondary} />
                    </Pressable>
                    </FadeInView>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    greeting: {
        fontSize: 13,
        color: colors.textSecondary,
        fontWeight: '400',
    },
    userName: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.text,
        marginTop: 2,
    },
    logoutButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
    },
    logoutText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    scroll: {
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 32,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 16,
    },
    menuCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 12,
        overflow: 'hidden',
    },
    menuAccent: {
        width: 5,
        alignSelf: 'stretch',
    },
    menuContent: {
        flex: 1,
        paddingVertical: 18,
        paddingHorizontal: 16,
    },
    menuLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 3,
    },
    menuDescription: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 18,
    },
    menuArrow: {
        fontSize: 24,
        color: colors.textSecondary,
        paddingRight: 16,
        fontWeight: '300',
    },
});
