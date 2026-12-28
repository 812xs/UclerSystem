import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import { Loader } from '../components/ui';
import AccountScreen from '../screens/account/AccountScreen';
import DevicesScreen from '../screens/account/DevicesScreen';
import FormHistoryScreen from '../screens/account/FormHistoryScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import LeaveFormScreen from '../screens/forms/LeaveFormScreen';
import OvertimeFormScreen from '../screens/forms/OvertimeFormScreen';
import PurchaseFormScreen from '../screens/forms/PurchaseFormScreen';
import StatusFormScreen from '../screens/forms/StatusFormScreen';
import HomeScreen from '../screens/home/HomeScreen';
import MachinesScreen from '../screens/machines/MachinesScreen';
import PartOperationScreen from '../screens/parts/PartOperationScreen';
import PartsScreen from '../screens/parts/PartsScreen';
import ApprovalsScreen from '../screens/manage/ApprovalsScreen';
import AssetsScreen from '../screens/manage/AssetsScreen';
import ManageHomeScreen from '../screens/manage/ManageHomeScreen';
import ProductionScreen from '../screens/manage/ProductionScreen';
import ReportsScreen from '../screens/manage/ReportsScreen';
import StaffScreen from '../screens/manage/StaffScreen';
import useAuthStore from '../store/authStore';
import usePendingStore, { refreshPending } from '../store/pendingStore';
import { canUseMobilePanel } from '../utils/format';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.primary, card: colors.surface, text: colors.text, border: colors.border } };

const stackOptions = {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontWeight: '700', fontSize: 18 },
    headerShadowVisible: false,
    headerBackTitle: 'Geri',
    contentStyle: { backgroundColor: colors.background },
    animation: 'slide_from_right',
};

function HomeStack() {
    return (
        <Stack.Navigator screenOptions={stackOptions}>
            <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="OvertimeForm" component={OvertimeFormScreen} options={{ title: 'Mesai Formu' }} />
            <Stack.Screen name="LeaveForm" component={LeaveFormScreen} options={{ title: 'İzin Formu' }} />
            <Stack.Screen name="StatusForm" component={StatusFormScreen} options={{ title: 'Durum Bildirimi' }} />
            <Stack.Screen name="PurchaseForm" component={PurchaseFormScreen} options={{ title: 'Satın Alma Formu' }} />
        </Stack.Navigator>
    );
}

function PartsStack() {
    return (
        <Stack.Navigator screenOptions={stackOptions}>
            <Stack.Screen name="PartsList" component={PartsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="PartOperation" component={PartOperationScreen} options={{ title: 'Parça İşlemi' }} />
        </Stack.Navigator>
    );
}

function AccountStack() {
    return (
        <Stack.Navigator screenOptions={stackOptions}>
            <Stack.Screen name="Account" component={AccountScreen} options={{ headerShown: false }} />
            <Stack.Screen name="FormHistory" component={FormHistoryScreen} options={{ title: 'Form Geçmişim' }} />
            <Stack.Screen name="Devices" component={DevicesScreen} options={{ title: 'Masaüstü Yetkilendir' }} />
        </Stack.Navigator>
    );
}

function ManageStack() {
    return (
        <Stack.Navigator screenOptions={stackOptions}>
            <Stack.Screen name="ManageHome" component={ManageHomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Approvals" component={ApprovalsScreen} options={{ title: 'Form Onayları' }} />
            <Stack.Screen name="Production" component={ProductionScreen} options={{ title: 'Üretim Takibi' }} />
            <Stack.Screen name="Staff" component={StaffScreen} options={{ title: 'Personel' }} />
            <Stack.Screen name="Assets" component={AssetsScreen} options={{ title: 'Makinalar ve Parçalar' }} />
            <Stack.Screen name="Reports" component={ReportsScreen} options={{ title: 'Raporlar' }} />
        </Stack.Navigator>
    );
}

const TAB_ICONS = { 'Ana Sayfa': 'home', 'Makinalarım': 'cog', 'Parçalarım': 'box', 'Yönetim': 'shield', 'Hesabım': 'user' };

function Tabs() {
    const insets = useSafeAreaInsets();
    const manager = useAuthStore((s) => canUseMobilePanel(s.user?.role));
    const pending = usePendingStore((s) => s.total);
    useEffect(() => {
        if (!manager) return undefined;
        refreshPending();
        const t = setInterval(refreshPending, 15000);
        return () => clearInterval(t);
    }, [manager]);
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                sceneStyle: { backgroundColor: colors.background },
                popToTopOnBlur: true, // sekmeden ayrılınca iç sayfalar kapanır; dönüşte sekmenin ana sayfası açılır
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textSecondary,
                tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                    height: 58 + insets.bottom,
                    paddingTop: 6,
                    paddingBottom: Platform.OS === 'ios' ? insets.bottom : Math.max(insets.bottom, 6),
                },
                tabBarIcon: ({ color, focused }) => <Icon name={TAB_ICONS[route.name]} size={22} color={color} strokeWidth={focused ? 2.4 : 2} />,
            })}
        >
            <Tab.Screen name="Ana Sayfa" component={HomeStack} />
            <Tab.Screen name="Makinalarım" component={MachinesScreen} />
            <Tab.Screen name="Parçalarım" component={PartsStack} />
            {manager ? <Tab.Screen name="Yönetim" component={ManageStack} options={{ tabBarBadge: pending || undefined }} /> : null}
            <Tab.Screen name="Hesabım" component={AccountStack} />
        </Tab.Navigator>
    );
}

export default function RootNavigator() {
    const ready = useAuthStore((s) => s.ready);
    const token = useAuthStore((s) => s.token);
    if (!ready) return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center' }}><Loader /></View>;
    return (
        <NavigationContainer theme={navTheme}>
            {token ? <Tabs /> : <LoginScreen />}
        </NavigationContainer>
    );
}
