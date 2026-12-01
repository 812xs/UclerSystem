import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import AdminHomeScreen from '../screens/admin/AdminHomeScreen';
import CreateWorkerScreen from '../screens/admin/CreateWorkerScreen';
import CreateMachineScreen from '../screens/admin/CreateMachineScreen';
import CreatePartScreen from '../screens/admin/CreatePartScreen';
import ActiveOperationsScreen from '../screens/admin/ActiveOperationsScreen';
import WorkerListScreen from '../screens/admin/WorkerListScreen';
import MachineListScreen from '../screens/admin/MachineListScreen';
import PartListScreen from '../screens/admin/PartListScreen';
import QrDetailScreen from '../screens/admin/QrDetailScreen';
import { colors, motion } from '../theme';

const Stack = createNativeStackNavigator();

export default function AdminNavigator() {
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
                name="AdminHome"
                component={AdminHomeScreen}
                options={{ title: 'Yönetim Paneli' }}
            />
            <Stack.Screen
                name="CreateWorker"
                component={CreateWorkerScreen}
                options={{ title: 'İşçi Ekle' }}
            />
            <Stack.Screen
                name="CreateMachine"
                component={CreateMachineScreen}
                options={{ title: 'Makina Ekle' }}
            />
            <Stack.Screen
                name="CreatePart"
                component={CreatePartScreen}
                options={{ title: 'Parça Ekle' }}
            />
            <Stack.Screen
                name="ActiveOperations"
                component={ActiveOperationsScreen}
                options={{ title: 'Aktif Üretimler' }}
            />
            <Stack.Screen
                name="WorkerList"
                component={WorkerListScreen}
                options={{ title: 'İşçiler' }}
            />
            <Stack.Screen
                name="MachineList"
                component={MachineListScreen}
                options={{ title: 'Makinalar' }}
            />
            <Stack.Screen
                name="PartList"
                component={PartListScreen}
                options={{ title: 'Parçalar' }}
            />
            <Stack.Screen
                name="QrDetail"
                component={QrDetailScreen}
                options={{ title: 'QR Kod' }}
            />
        </Stack.Navigator>
    );
}
