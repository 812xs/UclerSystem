import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View, StyleSheet } from 'react-native';

import RootNavigator from './src/navigation/RootNavigator';
import { ToastContainer } from './src/components/Toast';
import { colors } from './src/theme';

export default function App() {
    return (
        <SafeAreaProvider>
            <StatusBar style="dark" backgroundColor={colors.background} />
            <View style={styles.root}>
                <RootNavigator />
                <ToastContainer />
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
    },
});
