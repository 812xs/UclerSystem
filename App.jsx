import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, View, StyleSheet } from 'react-native';

import RootNavigator from './src/navigation/RootNavigator';
import { ToastContainer } from './src/components/Toast';
import UpdateModal from './src/components/UpdateModal';
import { checkForUpdate } from './src/services/updateService';
import { colors } from './src/theme';

const UPDATE_CHECK_INTERVAL_MS = 15 * 60 * 1000;

export default function App() {
    const [updateInfo, setUpdateInfo] = useState(null);
    const lastCheckRef = useRef(0);
    const appStateRef = useRef(AppState.currentState);

    const runCheck = async () => {
        const now = Date.now();
        if (now - lastCheckRef.current < UPDATE_CHECK_INTERVAL_MS) return;
        lastCheckRef.current = now;

        const result = await checkForUpdate();
        if (result?.hasUpdate) {
            setUpdateInfo(result);
        }
    };

    useEffect(() => {
        runCheck();

        const subscription = AppState.addEventListener('change', (nextState) => {
            if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
                runCheck();
            }
            appStateRef.current = nextState;
        });

        return () => subscription.remove();
    }, []);

    return (
        <SafeAreaProvider>
            <StatusBar style="dark" backgroundColor={colors.background} />
            <View style={styles.root}>
                <RootNavigator />
                <ToastContainer />
                {updateInfo && (
                    <UpdateModal
                        visible
                        latestVersion={updateInfo.latestVersion}
                        downloadUrl={updateInfo.downloadUrl}
                        onDismiss={() => setUpdateInfo(null)}
                    />
                )}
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
