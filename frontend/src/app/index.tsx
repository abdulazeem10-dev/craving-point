import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, PressScale } from '../components/AppButton';
import { HomeMenu, type HomeMenuItem } from '../components/HomeMenu';
import { HomeNotices } from '../components/HomeNotices';
import { Icon, orderTypeIcon, type IconName } from '../components/Icon';
import { NewOrderChooser } from '../components/NewOrderChooser';
import { ConfirmDialog } from '../components/PopCard';
import { Txt } from '../components/Txt';
import { useLayout } from '../hooks/useLayout';
import { useNow } from '../hooks/useNow';
import { can, pagesFor, useProfile } from '../store/access';
import { lockSystem } from '../store/idleStore';
import {
  ORDER_TYPE_LABEL,
  dueOf,
  unpaidOrders,
  useActiveCount,
  useBusyTableCount,
  useCartCount,
  useCartTotal,
  useClosedTodayCount,
  useOrderStore,
  waitingOrders,
  type OrderType,
} from '../store/orderStore';
import { useRestaurant } from '../store/settingsStore';
import { useThemeStore } from '../store/themeStore';
import { flushSave, signOut, useDocStore } from '../sync/docStore';
import { colors, shadow, themedStyles } from '../theme';
import { formatDayHeading, formatRupees, formatTime, plural } from '../utils/format';

/** The live sections on Home, top to bottom, with how their count reads. */
const MODES: { type: OrderType; one: string; many: string }[] = [
  { type: 'dinein', one: 'table busy', many: 'tables busy' },
  { type: 'takeaway', one: 'order waiting', many: 'orders waiting' },
  { type: 'delivery', one: 'order to deliver', many: 'orders to deliver' },
];

/**
 * Screen 1: Dine In, Takeaway and Delivery (live counts), a big NEW ORDER button, Waiting and Not paid, then
 * Closed orders (completed today), all one width. Top right: day / night, and the menu button with the pages
 * this sign-in may open.
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet, gutter } = useLayout();
  const startNewOrder = useOrderStore((s) => s.startNewOrder);
  const setHub = useOrderStore((s) => s.setHub);
  const cartType = useOrderStore((s) => s.cartType);
  const now = useNow();
  const restaurant = useRestaurant();
  const busyTables = useBusyTableCount();
  const activeTakeaway = useActiveCount('takeaway');
  const activeDelivery = useActiveCount('delivery');
  const closedToday = useClosedTodayCount(now);
  const cartCount = useCartCount();
  const cartTotal = useCartTotal();
  const [choosing, setChoosing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const orders = useOrderStore((s) => s.orders);
  const waiting = useMemo(() => waitingOrders(orders).length, [orders]);
  const due = useMemo(() => unpaidOrders(orders).reduce((sum, o) => sum + dueOf(o), 0), [orders]);
  const dark = useThemeStore((s) => s.dark);
  const toggleDark = useThemeStore((s) => s.toggle);
  const profile = useProfile();
  const pages = pagesFor(profile);
  // Staff only see the parts of the counter their sign-in may change.
  const bills = can(profile, 'billing');
  const serves = bills || can(profile, 'orders');
  const collects = bills || can(profile, 'payments');

  const askSignOut = async () => {
    // Give waiting changes a chance to go up first; ask only when some are still here.
    if (useDocStore.getState().pendingSync) await flushSave();
    if (useDocStore.getState().pendingSync) setLeaving(true);
    else await signOut();
  };

  const menuItems: HomeMenuItem[] = [
    ...(pages.reports ? [{ label: 'Reports', icon: 'chart', onPress: () => router.push('/manage/reports') } as const] : []),
    ...(pages.cashflow ? [{ label: 'Cash flow', icon: 'cash', onPress: () => router.push('/manage/cashflow') } as const] : []),
    ...(pages.payments ? [{ label: 'Payments & bills', icon: 'wallet', onPress: () => router.push('/manage/payments') } as const] : []),
    ...(pages.menu ? [{ label: 'Menu & prices', icon: 'book', onPress: () => router.push('/manage/menu') } as const] : []),
    ...(pages.customers ? [{ label: 'Customers', icon: 'person', onPress: () => router.push('/manage/customers') } as const] : []),
    ...(pages.staff ? [{ label: 'Staff', icon: 'people', onPress: () => router.push('/manage/staff') } as const] : []),
    { label: 'Printer', icon: 'printer', onPress: () => router.push('/manage/printer') },
    ...(pages.backup ? [{ label: 'Backup', icon: 'download', onPress: () => router.push('/manage/backup') } as const] : []),
    ...(pages.settings ? [{ label: 'Settings', icon: 'settings', onPress: () => router.push('/manage/settings') } as const] : []),
    { label: 'Sign out', icon: 'logout', onPress: () => void askSignOut() },
  ];

  const columnWidth = isTablet ? 460 : 340;

  const openOrders = (type: OrderType) => {
    setHub(type);
    router.push('/orders');
  };

  const choose = (type: OrderType) => {
    // Move on at once: the choice is the answer, no need to watch the card leave.
    setChoosing(false);
    if (type === 'dinein') {
      openOrders('dinein');
    } else {
      startNewOrder(type);
      router.push('/menu');
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20, paddingHorizontal: gutter },
        ]}
      >
        <View style={styles.brandRow}>
          {restaurant.name.trim().toLowerCase() === 'craving point' ? (
            <Image source={require('../../assets/icon.png')} style={styles.logo} resizeMode="cover" accessibilityLabel="Craving Point logo" />
          ) : (
            <View style={styles.logo}>
              <Txt size={isTablet ? 24 : 20} weight="bold" color="#FFFFFF">
                {restaurant.name
                  .split(/[\s-]+/)
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </Txt>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Txt size={isTablet ? 24 : 20} weight="bold">
              {restaurant.name}
            </Txt>
            <Txt size={13} color={colors.muted}>
              {[formatDayHeading(now), formatTime(now)].filter(Boolean).join(' · ')}
            </Txt>
          </View>
          <PressScale
            onPress={toggleDark}
            accessibilityRole="switch"
            accessibilityState={{ checked: dark }}
            accessibilityLabel="Night mode"
            hitSlop={2}
            style={(pressed) => [styles.menuBtn, styles.themeBtn, pressed && { backgroundColor: colors.redTint }]}
          >
            <Icon name={dark ? 'sun' : 'moon'} size={23} />
          </PressScale>
          <PressScale
            onPress={() => setMenuOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Menu"
            hitSlop={6}
            style={(pressed) => [styles.menuBtn, pressed && { backgroundColor: colors.redTint }]}
          >
            <Icon name="menu" size={26} />
          </PressScale>
        </View>

        <View style={[styles.column, { maxWidth: columnWidth }]}>
          <HomeNotices />
          {profile.appLock?.enabled ? <AppButton label="Lock system" variant="outline" left={<Icon name="lock" size={20} color={colors.red} />}
            onPress={lockSystem} style={styles.fullWidth} /> : null}
          {serves ? null : (
            <Txt size={14} color={colors.muted} align="center">
              Your sign-in cannot take orders. The pages you can open are in the menu, top right.
            </Txt>
          )}
          {(serves ? MODES : []).map((m) => {
            const count = m.type === 'dinein' ? busyTables : m.type === 'takeaway' ? activeTakeaway : activeDelivery;
            return (
              <ModeCard
                key={m.type}
                icon={orderTypeIcon(m.type)}
                label={ORDER_TYPE_LABEL[m.type]}
                count={count}
                unit={count === 1 ? m.one : m.many}
                big={isTablet}
                onPress={() => openOrders(m.type)}
              />
            );
          })}

          {bills ? (
            <PressScale
              onPress={() => setChoosing(true)}
              accessibilityRole="button"
              accessibilityLabel="New order. Choose Dine In, Takeaway or Delivery"
              scaleTo={0.96}
              outerStyle={styles.fullWidth}
              style={(pressed) => [
                styles.newOrder,
                { height: isTablet ? 200 : 160 },
                pressed && { backgroundColor: colors.redPressed },
              ]}
            >
              <View style={styles.plusRing}>
                <Icon name="plus" size={isTablet ? 40 : 34} color={colors.red} strokeWidth={3} />
              </View>
              <Txt size={isTablet ? 30 : 26} weight="bold" color="#FFFFFF" style={styles.newOrderText}>
                NEW ORDER
              </Txt>
              <Txt size={13} color="#FFFFFF" style={{ opacity: 0.85 }}>
                Dine In, Takeaway or Delivery
              </Txt>
            </PressScale>
          ) : null}

          {bills && cartCount > 0 ? (
            <AppButton
              variant="outline"
              label={`Continue ${ORDER_TYPE_LABEL[cartType].toLowerCase()} · ${plural(cartCount, 'item')} · ${formatRupees(cartTotal)}`}
              onPress={() => router.push('/cart')}
              height={isTablet ? 56 : 50}
              fontSize={14}
              style={styles.fullWidth}
            />
          ) : null}

          <View style={styles.pair}>
            {serves ? (
              <SmallCard
                icon="clock"
                label="Waiting"
                value={String(waiting)}
                active={waiting > 0}
                hint={waiting === 1 ? 'order to hand over' : 'orders to hand over'}
                onPress={() => router.push('/waiting')}
              />
            ) : null}
            {collects ? (
              <SmallCard
                icon="wallet"
                label="Not paid"
                value={formatRupees(due)}
                active={due > 0}
                hint="to collect"
                onPress={() => router.push('/unpaid')}
              />
            ) : null}
          </View>

          {serves || collects ? (
            <ModeCard
              icon="archive"
              label="Closed orders"
              count={closedToday}
              unit="completed today"
              big={isTablet}
              onPress={() => router.push('/closed')}
            />
          ) : null}
        </View>
      </ScrollView>

      {choosing ? (
        <NewOrderChooser big={isTablet} onChoose={choose} onCancel={() => setChoosing(false)} />
      ) : null}
      {menuOpen ? <HomeMenu top={insets.top + 12} right={gutter} items={menuItems} onClose={() => setMenuOpen(false)} /> : null}
      {leaving ? (
        <ConfirmDialog
          title="Some changes are not sent yet"
          message="They stay saved on this device and go up when this restaurant signs in here again."
          confirmLabel="Sign out anyway"
          cancelLabel="Stay signed in"
          onConfirm={() => void signOut()}
          onCancel={() => setLeaving(false)}
        />
      ) : null}
    </View>
  );
}

/** Half-width card: what is still open, for any day. */
function SmallCard({
  icon,
  label,
  value,
  active,
  hint,
  onPress,
}: {
  icon: IconName;
  label: string;
  value: string;
  active: boolean;
  hint: string;
  onPress: () => void;
}) {
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value} ${hint}`}
      outerStyle={styles.half}
      style={(pressed) => [styles.smallCard, pressed && { backgroundColor: colors.redTint }]}
    >
      <View style={styles.smallHead}>
        <Icon name={icon} size={20} color={colors.red} strokeWidth={2.2} />
        <Txt size={15} weight="bold" numberOfLines={1}>
          {label}
        </Txt>
      </View>
      <Txt size={24} weight="bold" tabular color={active ? colors.red : colors.faint} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      <Txt size={12} color={colors.muted} numberOfLines={1}>
        {hint}
      </Txt>
    </PressScale>
  );
}

/** Wide capsule: big icon on the left, label, and the live count on the right. */
function ModeCard({
  icon,
  label,
  count,
  unit,
  big,
  onPress,
}: {
  icon: IconName;
  label: string;
  count: number;
  unit: string;
  big: boolean;
  onPress: () => void;
}) {
  // Phone: a little shorter, so four capsules and NEW ORDER fit without scrolling.
  const height = big ? 120 : 96;
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count} ${unit}`}
      outerStyle={styles.fullWidth}
      style={(pressed) => [
        styles.modeCard,
        { height, borderRadius: height / 2, paddingLeft: big ? 14 : 10 },
        pressed && { backgroundColor: colors.redTint },
      ]}
    >
      <View style={[styles.modeIcon, big && styles.modeIconBig]}>
        <Icon name={icon} size={big ? 46 : 38} color={colors.red} strokeWidth={2.2} />
      </View>
      <View style={styles.modeText}>
        <Txt size={big ? 22 : 19} weight="bold" numberOfLines={1}>
          {label}
        </Txt>
        <Txt size={big ? 14 : 13} color={colors.muted} numberOfLines={1}>
          {unit}
        </Txt>
      </View>
      <Txt size={big ? 50 : 44} weight="bold" color={count > 0 ? colors.red : colors.faint} tabular style={styles.modeCount}>
        {count}
      </Txt>
      <Icon name="chevron-right" size={20} color={colors.faint} />
    </PressScale>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    gap: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  themeBtn: {
    marginRight: -12,
  },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  smallCard: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.surface,
    ...shadow,
  },
  smallHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  column: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 8,
  },
  fullWidth: {
    width: '100%',
  },
  modeCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingRight: 20,
    backgroundColor: colors.surface,
    ...shadow,
  },
  modeIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeIconBig: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  modeText: {
    flex: 1,
  },
  modeCount: {
    // Poppins sits high in its line box; nudge the big number onto the label's centre line.
    marginTop: 4,
  },
  newOrder: {
    width: '100%',
    backgroundColor: colors.red,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
    ...shadow,
  },
  plusRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  newOrderText: {
    letterSpacing: 2,
  },
}));
