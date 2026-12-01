import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import QrCodeCard from '../../components/QrCodeCard';
import { colors } from '../../theme';

export default function QrDetailScreen({ route }) {
    const { value, label, sublabel } = route.params;

    return (
        <SafeAreaView style={styles.safe} edges={['bottom']}>
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.container}>
                    <QrCodeCard
                        value={value}
                        label={label}
                        sublabel={sublabel}
                        size={220}
                    />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.backgroundSecondary,
    },
    scroll: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    container: {
        width: '100%',
        maxWidth: 400,
    },
});
