import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import LoginScreen from '../screens/auth/LoginScreen';
import QrLoginScreen from '../screens/auth/QrLoginScreen';

import { colors, motion } from '../theme';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
    return (
        <Stack.Navigator screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
                animation: 'fade',
                animationDuration: motion.screen,
            }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="QrLogin" component={QrLoginScreen} />
        </Stack.Navigator>
    );
}
