import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { View, ActivityIndicator } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { GlobalModals } from '../pos/GlobalModals';
import { Toast } from '../pos/ui';
import { TrialLock } from '../pos/TrialLock';
import { useThemeStore } from '../store/themeStore';
import { useAuthStore, useAuthHydrated } from '../store/authStore';
import { usePos, flushPendingSave, stopPolling } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { isPlatformToken } from '../services/api';

export default function RootLayout() {
  const C = usePosTheme();
  const isDark = useThemeStore((s) => s.isDark);
  const authReady = useAuthHydrated();
  const [fontsLoaded] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });

  // When the app comes back to the front, push any changes saved on the phone and pull the latest.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      // the app may be closed while in the background: write any change still waiting to be saved
      if (state !== 'active') { flushPendingSave(); stopPolling(); return; }
      const token = useAuthStore.getState().token;
      if (!token || isPlatformToken(token)) return;
      usePos.getState().load();
    });
    return () => sub.remove();
  }, []);

  // wait for the saved login too, otherwise a signed-in user is briefly sent to the login screen
  if (!fontsLoaded || !authReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.red} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="new" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        </Stack>
        {/* Mounted once for the whole app (not per screen) so modals never double-open or flash. */}
        <GlobalModals />
        {/* trial ended: covers every screen until the plan is active */}
        <TrialLock />
        <Toast />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
