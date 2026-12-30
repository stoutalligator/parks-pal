import React, { useCallback, useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '@/context/AppContext';
import { RootStackParamList } from './types';
import WelcomeScreen from '@/screens/Welcome/WelcomeScreen';
import AuthScreen from '@/screens/Auth/AuthScreen';
import TabNavigator from './TabNavigator';
import LoadingScreen, { LOADING_MIN_MS } from '@/components/LoadingScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Never hold the splash longer than this, even if a load is stuck offline.
const SPLASH_MAX_MS = 10000;

export default function RootNavigator() {
  const { session, isGuest, authLoading, dataLoading } = useApp();
  const ready = !authLoading && !dataLoading;

  const [minShown, setMinShown] = useState(false);

  // The native splash makes way as soon as the loading scene is on screen.
  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    const shown = setTimeout(() => setMinShown(true), LOADING_MIN_MS);
    const stuck = setTimeout(hideSplash, SPLASH_MAX_MS);
    return () => {
      clearTimeout(shown);
      clearTimeout(stuck);
    };
  }, [hideSplash]);

  if (!ready || !minShown) return <LoadingScreen onShown={hideSplash} />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {session ? (
        <Stack.Screen name="Main" component={TabNavigator} options={{ animation: 'fade' }} />
      ) : isGuest ? (
        <>
          <Stack.Screen name="Main" component={TabNavigator} options={{ animation: 'fade' }} />
          <Stack.Screen name="Auth" component={AuthScreen} options={{ animation: 'slide_from_bottom' }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Auth" component={AuthScreen} options={{ animation: 'slide_from_right' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
