import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';

import { colors } from '../theme';

/**
 * @param {{visible: boolean}} props
 */
export default function LoadingOverlay({ visible }) {
    return (
        <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.box}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: colors.overlay,
        alignItems: 'center',
        justifyContent: 'center',
    },
    box: {
        width: 80,
        height: 80,
        backgroundColor: colors.background,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
