import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { isPlatformToken } from '../api/client';
import { LoadingCover, PlanLock } from '../components/Covers';
import { Toast } from '../components/Toast';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAuthStore } from '../store/authStore';
import { useOrderStore } from '../store/orderStore';
import { useThemeStore } from '../store/themeStore';
import { flushSave, load, useDocStore } from '../sync/docStore';
import { colors } from '../theme';
import { saveToFolder } from '../utils/backupFolder';

const SAVED = [useAuthStore.persist, useThemeStore.persist, useOrderStore.persist];
const subscribeHydration = (cb: () => void) => {
  const stops = SAVED.map((p) => p.onFinishHydration(cb));
  return () => stops.forEach((stop) => stop());
};
const getHydrated = () => SAVED.every((p) => p.hasHydrated());

/** True once the sign-in, the look and the cart have been read back from storage. */
function useStoreHydrated() {
  return useSyncExternalStore(subscribeHydration, getHydrated, getHydrated);
}

/** Loads the restaurant on start and on every return to the app, and saves what is waiting when it is left. */
function useDataLifecycle(active: boolean) {
  useEffect(() => {
    if (!active) return;
    // The phone's own backup folder gets today's copy, if one was chosen. A problem shows on the Backup page.
    void load()
      .then(() => (useDocStore.getState().loaded ? saveToFolder() : undefined))
      .catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
      else void flushSave();
    });
    return () => sub.remove();
  }, [active]);
}

export default function RootLayout() {
  useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  const hydrated = useStoreHydrated();
  const reduceMotion = useReducedMotion();
  const dark = useThemeStore((s) => s.dark);
  const token = useAuthStore((s) => s.token);
  const platform = isPlatformToken(token);
  const restaurant = token != null && !platform;
  const loaded = useDocStore((s) => s.loaded);
  // Let the screens render as soon as local state is ready. Font loading can finish in the background;
  // waiting for every font before mounting navigation delays first interaction on slower connections.
  const ready = hydrated;

  useDataLifecycle(hydrated && restaurant);

  // A page opened directly (a reload on the website) needs its data before it draws. Once the screens are up they
  // stay, so signing in moves on without starting the navigation over.
  const [opened, setOpened] = useState(false);
  if (ready && !opened && (!restaurant || loaded)) setOpened(true);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style={dark ? 'light' : 'dark'} />
        {opened ? (
          <Stack
            // Day / night: every open screen is drawn again in the new colours, the navigation stays where it is.
            screenLayout={({ children }) => <Fragment key={dark ? 'dark' : 'light'}>{children}</Fragment>}
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              // Drill-in screens (Menu, tables, orders) slide: the
              // direction tells you where you are. Reduced motion: fade instead.
              animation: reduceMotion ? 'fade' : 'slide_from_right',
            }}
          >
            <Stack.Protected guard={token == null}>
              <Stack.Screen name="login" options={{ animation: 'fade' }} />
            </Stack.Protected>
            <Stack.Protected guard={platform}>
              <Stack.Screen name="platform" options={{ animation: 'fade' }} />
            </Stack.Protected>
            <Stack.Protected guard={restaurant}>
              <Stack.Screen name="index" />
              <Stack.Screen name="menu" />
              <Stack.Screen
                name="item/[id]"
                options={{
                  presentation: 'transparentModal',
                  // The sheet animates itself (scrim + slide), in and out.
                  animation: 'none',
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              />
              {/* Cart is opened after every dish added, so keep it a quick fade. */}
              <Stack.Screen name="cart" options={{ animation: 'fade', animationDuration: 200 }} />
              {/* Delivery: name, phone and address. */}
              <Stack.Screen name="customer" />
              <Stack.Screen
                name="bill/[no]"
                options={{
                  gestureEnabled: false,
                  animation: reduceMotion ? 'fade' : 'fade_from_bottom',
                  animationDuration: 250,
                }}
              />
              {/* Dine In / Take Away tabs. Switching tabs happens inside the screen, without a transition. */}
              <Stack.Screen name="orders" />
              <Stack.Screen name="table/[no]" />
              {/* One screen per order number, so returning to an order finds it instead of stacking a copy. */}
              <Stack.Screen name="dine/[no]" dangerouslySingular={(_name, params) => String(params.no ?? '')} />
              <Stack.Screen name="closed" />
              <Stack.Screen name="waiting" />
              <Stack.Screen name="unpaid" />
              {/* Opened from the Home menu button. */}
              <Stack.Screen name="manage/reports" />
              <Stack.Screen name="manage/cashflow" />
              <Stack.Screen name="manage/menu" />
              <Stack.Screen name="manage/dish" />
              <Stack.Screen name="manage/customers" />
              <Stack.Screen name="manage/payments" />
              <Stack.Screen name="manage/staff" />
              <Stack.Screen name="manage/settings" />
              <Stack.Screen name="manage/printer" />
              <Stack.Screen name="manage/backup" />
              <Stack.Screen
                name="order/[no]"
                options={{
                  presentation: 'transparentModal',
                  // The card animates itself (scale + fade), in and out.
                  animation: 'none',
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              />
            </Stack.Protected>
          </Stack>
        ) : null}
        {!ready ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={colors.red} size="large" />
          </View>
        ) : null}
        {ready && restaurant && !loaded ? <LoadingCover /> : null}
        <PlanLock />
        <Toast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
