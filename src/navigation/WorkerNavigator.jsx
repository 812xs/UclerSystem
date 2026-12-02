import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

import WorkerHomeScreen from '../screens/worker/WorkerHomeScreen';
import WorkerMachinesScreen from '../screens/worker/WorkerMachinesScreen';
import WorkerJobsScreen from '../screens/worker/WorkerJobsScreen';
import AccountScreen from '../screens/worker/AccountScreen';
import MachineScanScreen from '../screens/worker/MachineScanScreen';
import PartScanScreen from '../screens/worker/PartScanScreen';
import PartOperationScreen from '../screens/worker/PartOperationScreen';
import OvertimeFormScreen from '../screens/worker/OvertimeFormScreen';
import LeaveFormScreen from '../screens/worker/LeaveFormScreen';
import StatusReportScreen from '../screens/worker/StatusReportScreen';
import DeviceAuthorizeScreen from '../screens/worker/DeviceAuthorizeScreen';
import AdminPanelScreen from '../screens/admin/AdminPanelScreen';
import WorkerListScreen from '../screens/admin/WorkerListScreen';
import MachineListScreen from '../screens/admin/MachineListScreen';
import PartListScreen from '../screens/admin/PartListScreen';
import ActiveOperationsScreen from '../screens/admin/ActiveOperationsScreen';
import CompletedOperationsScreen from '../screens/admin/CompletedOperationsScreen';
import ReceivedFormsScreen from '../screens/admin/ReceivedFormsScreen';
import QrDetailScreen from '../screens/admin/QrDetailScreen';
import CreateWorkerScreen from '../screens/admin/CreateWorkerScreen';
import CreateMachineScreen from '../screens/admin/CreateMachineScreen';
import CreatePartScreen from '../screens/admin/CreatePartScreen';
import { colors, motion } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const headerOptions = {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontWeight: '700', fontSize: 18 },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: colors.background },
};

const stackScreenOptions = {
    ...headerOptions,
    animation: 'fade_from_bottom',
    animationDuration: motion.screen,
};

function HomeStack() {
    return (
        <Stack.Navigator screenOptions={stackScreenOptions}>
            <Stack.Screen name="WorkerHome" component={WorkerHomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="MachineScan" component={MachineScanScreen} options={{ title: 'Makina Ekle' }} />
            <Stack.Screen name="PartScan" component={PartScanScreen} options={{ title: 'Parça Tara' }} />
            <Stack.Screen name="PartOperation" component={PartOperationScreen} options={{ title: 'İşlem' }} />
            <Stack.Screen name="OvertimeForm" component={OvertimeFormScreen} options={{ title: 'Mesai Formu' }} />
            <Stack.Screen name="LeaveForm" component={LeaveFormScreen} options={{ title: 'İzin Formu' }} />
            <Stack.Screen name="StatusReport" component={StatusReportScreen} options={{ title: 'Durum Bildir' }} />
        </Stack.Navigator>
    );
}

function AdminStack() {
    return (
        <Stack.Navigator screenOptions={stackScreenOptions}>
            <Stack.Screen name="AdminPanel" component={AdminPanelScreen} options={{ headerShown: false }} />
            <Stack.Screen name="WorkerList" component={WorkerListScreen} options={{ title: 'Çalışanlar' }} />
            <Stack.Screen name="MachineList" component={MachineListScreen} options={{ title: 'Makinalar' }} />
            <Stack.Screen name="PartList" component={PartListScreen} options={{ title: 'Parçalar' }} />
            <Stack.Screen name="ActiveOperations" component={ActiveOperationsScreen} options={{ title: 'Aktif Üretimler' }} />
            <Stack.Screen name="CompletedOperations" component={CompletedOperationsScreen} options={{ title: 'Geçmiş Üretimler' }} />
            <Stack.Screen name="ReceivedForms" component={ReceivedFormsScreen} options={{ title: 'Alınan Formlar' }} />
            <Stack.Screen name="QrDetail" component={QrDetailScreen} options={{ title: 'QR Kod' }} />
            <Stack.Screen name="CreateWorker" component={CreateWorkerScreen} options={{ title: 'Çalışan Ekle' }} />
            <Stack.Screen name="CreateMachine" component={CreateMachineScreen} options={{ title: 'Makina Ekle' }} />
            <Stack.Screen name="CreatePart" component={CreatePartScreen} options={{ title: 'Parça Ekle' }} />
        </Stack.Navigator>
    );
}

function AccountStack() {
    return (
        <Stack.Navigator screenOptions={stackScreenOptions}>
            <Stack.Screen name="Account" component={AccountScreen} options={{ title: 'Hesabım' }} />
            <Stack.Screen name="DeviceAuthorize" component={DeviceAuthorizeScreen} options={{ title: 'Cihaz Yetkilendirme' }} />
        </Stack.Navigator>
    );
}

function HomeIcon({ color, size }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <Path d="M9 22V12h6v10" />
        </Svg>
    );
}

function MachinesIcon({ color, size }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
            <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </Svg>
    );
}

function JobsIcon({ color, size }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <Path d="M14 2v6h6" />
            <Path d="M9 13h6M9 17h4" />
        </Svg>
    );
}

function AdminIcon({ color, size }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </Svg>
    );
}

function AccountIcon({ color, size }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx={12} cy={8} r={4} />
            <Path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </Svg>
    );
}

/**
 * @param {{ role: 'admin' | 'worker' }} props
 */
export default function WorkerNavigator({ role }) {
    const isAdmin = role === 'admin';

    return (
        <Tab.Navigator
            screenOptions={{
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textSecondary,
                tabBarStyle: {
                    backgroundColor: colors.background,
                    borderTopColor: colors.border,
                    borderTopWidth: 1,
                    height: 56,
                    paddingBottom: 4,
                    paddingTop: 6,
                },
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                },
                tabBarItemStyle: {
                    paddingTop: 2,
                },
                ...headerOptions,
            }}
        >
            <Tab.Screen
                name="Ana Sayfa"
                component={HomeStack}
                options={{
                    headerShown: false,
                    tabBarIcon: ({ color }) => <HomeIcon color={color} size={22} />,
                    unmountOnBlur: true,
                }}
            />
            <Tab.Screen
                name="Makinalarım"
                component={WorkerMachinesScreen}
                options={{
                    tabBarIcon: ({ color }) => <MachinesIcon color={color} size={22} />,
                }}
            />
            <Tab.Screen
                name="İşlerim"
                component={WorkerJobsScreen}
                options={{
                    tabBarIcon: ({ color }) => <JobsIcon color={color} size={22} />,
                }}
            />
            <Tab.Screen
                name="Hesabım"
                component={AccountStack}
                options={{
                    headerShown: false,
                    tabBarIcon: ({ color }) => <AccountIcon color={color} size={22} />,
                }}
            />
            {isAdmin && (
                <Tab.Screen
                    name="Yönetim"
                    component={AdminStack}
                    options={{
                        headerShown: false,
                        tabBarIcon: ({ color }) => <AdminIcon color={color} size={22} />,
                    }}
                />
            )}
        </Tab.Navigator>
    );
}
