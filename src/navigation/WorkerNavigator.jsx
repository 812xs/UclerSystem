import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Text } from 'react-native';

import WorkerHomeScreen from '../screens/worker/WorkerHomeScreen';
import WorkerMachinesScreen from '../screens/worker/WorkerMachinesScreen';
import WorkerJobsScreen from '../screens/worker/WorkerJobsScreen';
import MachineScanScreen from '../screens/worker/MachineScanScreen';
import PartScanScreen from '../screens/worker/PartScanScreen';
import PartOperationScreen from '../screens/worker/PartOperationScreen';
import AdminPanelScreen from '../screens/admin/AdminPanelScreen';
import WorkerListScreen from '../screens/admin/WorkerListScreen';
import MachineListScreen from '../screens/admin/MachineListScreen';
import PartListScreen from '../screens/admin/PartListScreen';
import ActiveOperationsScreen from '../screens/admin/ActiveOperationsScreen';
import QrDetailScreen from '../screens/admin/QrDetailScreen';
import CreateWorkerScreen from '../screens/admin/CreateWorkerScreen';
import CreateMachineScreen from '../screens/admin/CreateMachineScreen';
import CreatePartScreen from '../screens/admin/CreatePartScreen';
import { colors, motion } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const stackScreenOptions = {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontWeight: '700', fontSize: 18 },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: colors.background },
    animation: 'fade_from_bottom',
    animationDuration: motion.screen,
};

function HomeStack() {
    return (
        <Stack.Navigator screenOptions={stackScreenOptions}>
            <Stack.Screen
                name="WorkerHome"
                component={WorkerHomeScreen}
                options={{ headerShown: false }}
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

function AdminStack() {
    return (
        <Stack.Navigator screenOptions={stackScreenOptions}>
            <Stack.Screen
                name="AdminPanel"
                component={AdminPanelScreen}
                options={{ headerShown: false }}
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
                name="ActiveOperations"
                component={ActiveOperationsScreen}
                options={{ title: 'Aktif Üretimler' }}
            />
            <Stack.Screen
                name="QrDetail"
                component={QrDetailScreen}
                options={{ title: 'QR Kod' }}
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
        </Stack.Navigator>
    );
}

const TAB_ICONS = {
    'Ana Sayfa': '⌂',
    'Makinalarım': '⚙',
    'İşlerim': '◉',
    'Hesabım': '○',
    'Yönetim Paneli': '◈',
};

function TabIcon({ label, focused }) {
    return (
        <Text style={{ fontSize: 20, color: focused ? colors.primary : colors.textSecondary }}>
            {TAB_ICONS[label] ?? '●'}
        </Text>
    );
}

/**
 * @param {{ role: 'admin' | 'worker' }} props
 */
export default function WorkerNavigator({ role }) {
    const isAdmin = role === 'admin';

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textSecondary,
                tabBarStyle: {
                    backgroundColor: colors.background,
                    borderTopColor: colors.border,
                    borderTopWidth: 1,
                    height: 60,
                    paddingBottom: 8,
                    paddingTop: 6,
                },
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                },
                tabBarIcon: ({ focused }) => (
                    <TabIcon label={route.name} focused={focused} />
                ),
            })}
        >
            <Tab.Screen name="Ana Sayfa" component={HomeStack} />
            <Tab.Screen name="Makinalarım" component={WorkerMachinesScreen} />
            <Tab.Screen name="İşlerim" component={WorkerJobsScreen} />
            {isAdmin && (
                <Tab.Screen name="Yönetim Paneli" component={AdminStack} />
            )}
            <Tab.Screen
                name="Hesabım"
                component={WorkerHomeScreen}
                listeners={{
                    tabPress: (e) => {
                        e.preventDefault();
                    },
                }}
                options={{
                    tabBarInactiveTintColor: colors.border,
                }}
            />
        </Tab.Navigator>
    );
}
