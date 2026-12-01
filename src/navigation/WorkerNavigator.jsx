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
import { colors, motion, radius } from '../theme';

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

function TabIcon({ label, focused }) {
    const icons = {
        'Ana Sayfa': focused ? '⌂' : '⌂',
        'Makinalarım': focused ? '⚙' : '⚙',
        'İşlerim': focused ? '◉' : '◎',
        'Hesabım': focused ? '●' : '○',
    };
    return (
        <Text style={{ fontSize: 20, color: focused ? colors.primary : colors.textSecondary }}>
            {icons[label] ?? '●'}
        </Text>
    );
}

export default function WorkerNavigator() {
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
