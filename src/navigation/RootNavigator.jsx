import { NavigationContainer } from '@react-navigation/native';
import React from 'react';

import useAuthStore from '../store/authStore';
import AuthNavigator from './AuthNavigator';
import WorkerNavigator from './WorkerNavigator';

export default function RootNavigator() {
    const { isAuthenticated, user } = useAuthStore();

    return (
        <NavigationContainer>
            {!isAuthenticated && <AuthNavigator />}
            {isAuthenticated && (
                <WorkerNavigator role={user?.role ?? 'worker'} />
            )}
        </NavigationContainer>
    );
}
