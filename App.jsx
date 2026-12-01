import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';

import RootNavigator from './src/navigation/RootNavigator';
import { ToastContainer } from './src/components/Toast';
import UpdateModal from './src/components/UpdateModal';
import { checkForUpdate } from './src/services/updateService';
import { colors } from './src/theme';

const APP_VERSION = '1.0.0';

export default function App() {
    const [updateInfo, setUpdateInfo] = useState(null);

    useEffect(() => {
        checkForUpdate(APP_VERSION).then((result) => {
            if (result?.hasUpdate) {
                setUpdateInfo(result);
            }
        });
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
