import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastContainer } from './src/components/Toast';
import UpdateModal from './src/components/UpdateModal';
import { checkForUpdate } from './src/services/updateService';
import RootNavigator from './src/navigation/RootNavigator';
import useAuthStore from './src/store/authStore';
import { colors } from './src/theme';

export default function App() {
    const restore = useAuthStore((s) => s.restore);
    const [update, setUpdate] = useState(null);
    useEffect(() => { restore(); }, [restore]);
    useEffect(() => { checkForUpdate().then((u) => u && setUpdate(u)); }, []);

    return (
        <SafeAreaProvider>
            <StatusBar style="dark" />
            <View style={{ flex: 1, backgroundColor: colors.background }}>
                <RootNavigator />
                <ToastContainer />
                <UpdateModal info={update} onClose={() => setUpdate(null)} />
            </View>
        </SafeAreaProvider>
    );
}
