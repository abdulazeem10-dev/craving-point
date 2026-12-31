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

import { accountKey, claimsOf, isPlatformToken } from '../api/client';
import { IdleGuard } from '../components/IdleGuard';
import { LoadingCover, PlanLock } from '../components/Covers';
import { Toast } from '../components/Toast';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAuthStore } from '../store/authStore';
import { can, isOwner, pagesFor } from '../store/access';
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
  const profile = useDocStore((s) => s.profile);
  const authBlocked = useDocStore((s) => s.syncBlocked?.kind === 'auth');
  const cartOwner = useOrderStore((s) => s.cartOwner);
  const owner = restaurant ? accountKey(token) : null;
  const pages = pagesFor(profile);
  const bills = can(profile, 'billing');
  const serves = bills || can(profile, 'orders');
  const collects = bills || can(profile, 'payments');
  const accessible = loaded && !authBlocked;
  // Let the screens render as soon as local state is ready. Font loading can finish in the background;
  // waiting for every font before mounting navigation delays first interaction on slower connections.
  const ready = hydrated && (!owner || cartOwner === owner);

  useEffect(() => {
    if (hydrated) useOrderStore.getState().bindCart(owner);
  }, [hydrated, owner]);

  useEffect(() => {
    if (!token) return;
    const expires = Number(claimsOf(token)?.exp) * 1000;
    const timer = setTimeout(() => {
      if (platform) useAuthStore.getState().clear();
      else useDocStore.setState({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended. Sign in again.' } });
    }, Math.max(0, (Number.isFinite(expires) ? expires : Date.now()) - Date.now()));
    return () => clearTimeout(timer);
  }, [token, platform]);

  useDataLifecycle(hydrated && restaurant);

  // A page opened directly (a reload on the website) needs its data before it draws. Once the screens are up they
  // stay, so signing in moves on without starting the navigation over.
  const [opened, setOpened] = useState(false);
  if (ready && !opened && (!restaurant || loaded)) setOpened(true);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <IdleGuard>
        {opened ? (
          <Stack
            // Day / night: every open screen is drawn again in the new colours, the navigation stays where it is.
            screenLayout={({ children }) => <Fragment key={dark ? 'dark' : 'light'}>{children}</Fragment>}
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              // Drill-in screens (Menu, tables, orders) slide: the
              // direction tells you where you are. Reduced motion: fade instead.
              animation: restaurant ? 'none' : reduceMotion ? 'fade' : 'slide_from_right',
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
              <Stack.Protected guard={accessible && bills}>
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
                <Stack.Screen name="cart" options={{ animation: 'none' }} />
              </Stack.Protected>
              <Stack.Protected guard={accessible && serves}>
                {/* Delivery: name, phone and address. */}
                <Stack.Screen name="customer" />
                <Stack.Screen name="orders" />
                <Stack.Screen name="table/[no]" />
                <Stack.Screen name="dine/[no]" dangerouslySingular={(_name, params) => String(params.no ?? '')} />
                <Stack.Screen name="waiting" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && (serves || collects || pages.reports)}>
                <Stack.Screen
                  name="bill/[no]"
                  options={{
                    gestureEnabled: false,
                    animation: 'none',
                  }}
                />
              </Stack.Protected>
              <Stack.Protected guard={accessible && (serves || collects)}>
                <Stack.Screen name="closed" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && collects}>
                <Stack.Screen name="unpaid" />
              </Stack.Protected>
              {/* Opened from the Home menu button. */}
              <Stack.Protected guard={accessible && pages.reports}>
                <Stack.Screen name="manage/reports" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && pages.cashflow}>
                <Stack.Screen name="manage/cashflow" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && pages.menu}>
                <Stack.Screen name="manage/menu" />
                <Stack.Screen name="manage/dish" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && pages.customers}>
                <Stack.Screen name="manage/customers" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && pages.payments}>
                <Stack.Screen name="manage/payments" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && pages.staff}>
                <Stack.Screen name="manage/staff" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && isOwner(profile)}>
                <Stack.Screen name="manage/settings" />
                <Stack.Screen name="manage/bill-header" />
                <Stack.Screen name="manage/bill-format" />
                <Stack.Screen name="manage/charges" />
                <Stack.Screen name="manage/kitchen" />
                <Stack.Screen name="manage/tables" />
                <Stack.Screen name="manage/pin" />
                <Stack.Screen name="manage/password" />
                <Stack.Screen name="manage/idle" />
                <Stack.Screen name="manage/backup" />
              </Stack.Protected>
              <Stack.Protected guard={accessible}>
                <Stack.Screen name="manage/printer" />
              </Stack.Protected>
              <Stack.Protected guard={accessible && (serves || collects || pages.reports)}>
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
            </Stack.Protected>
          </Stack>
        ) : null}
        {!ready ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={colors.red} size="large" />
          </View>
        ) : null}
        {ready && restaurant && (!loaded || authBlocked) ? <LoadingCover /> : null}
        <PlanLock />
        <Toast />
        </IdleGuard>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
