import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import WorkerHomeScreen from '../screens/worker/WorkerHomeScreen';
import MachineScanScreen from '../screens/worker/MachineScanScreen';
import PartScanScreen from '../screens/worker/PartScanScreen';
import PartOperationScreen from '../screens/worker/PartOperationScreen';
import { colors, motion } from '../theme';

const Stack = createNativeStackNavigator();

export default function WorkerNavigator() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerStyle: { backgroundColor: colors.background },
                headerTintColor: colors.text,
                headerTitleStyle: { fontWeight: '700', fontSize: 18 },
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.background },
                animation: 'fade_from_bottom',
                animationDuration: motion.screen,
            }}
        >
            <Stack.Screen
                name="WorkerHome"
                component={WorkerHomeScreen}
                options={{ title: 'Ana Sayfa' }}
            />
            <Stack.Screen
                name="MachineScan"
                component={MachineScanScreen}
                options={{ title: 'Makina Ekle' }}
            />
            <Stack.Screen
                name="PartScan"
                component={PartScanScreen}
                options={{ title: 'Parça Tara' }}
            />
            <Stack.Screen
                name="PartOperation"
                component={PartOperationScreen}
                options={{ title: 'İşlem' }}
            />
        </Stack.Navigator>
    );
}
