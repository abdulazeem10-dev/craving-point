import { withManagementLock } from '../../components/ManagementLock';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { usePrintBill } from '../../components/PrintBill';
import { Receipt } from '../../components/Receipt';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import { useLayout } from '../../hooks/useLayout';
import { ORDER_TYPE_LABEL, orderPlace, tableOrders, useOrderStore } from '../../store/orderStore';
import { colors, shadowLifted, themedStyles } from '../../theme';

/** Screen 5: the bill. `fresh=1` means it was just checked out (takeaway / delivery) or billed (dine-in). */
function BillScreen() {
  const { no, fresh } = useLocalSearchParams<{ no: string; fresh?: string }>();
  const isFresh = fresh === '1';
  const order = useOrderStore((s) => s.orders.find((o) => o.no === Number(no)));
  const orders = useOrderStore((s) => s.orders);
  const setHub = useOrderStore((s) => s.setHub);
  const dineIn = order?.type === 'dinein';
  const insets = useSafeAreaInsets();
  const { width, isTablet, gutter } = useLayout();
  const { print, sheet } = usePrintBill();

  const goHome = useCallback(() => router.dismissTo('/'), []);
  // After a table's bill, go back to the tables.
  const goTables = useCallback(() => {
    setHub('dinein');
    router.dismissTo('/orders');
  }, [setHub]);
  const done = dineIn ? goTables : goHome;
  const back = useCallback(() => {
    if (isFresh) done();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [isFresh, done]);

  // A finished bill should never go back to its (now empty) cart or closed order.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android' || !isFresh) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        done();
        return true;
      });
      return () => sub.remove();
    }, [isFresh, done]),
  );

  if (!order) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Bill" onBack={back} />
        <View style={styles.missing}>
          <Txt size={16} color={colors.muted}>
            Bill #{no} was not found.
          </Txt>
          <AppButton label="Go home" onPress={goHome} style={{ minWidth: 180 }} />
        </View>
      </View>
    );
  }

  const paperWidth = Math.min(isTablet ? 400 : 360, width - gutter * 2);
  const leftOnTable = dineIn && order.table != null ? tableOrders(orders, order.table).length : 0;
  const paidNote = order.paid ? `Paid by ${order.method}` : 'In Not paid';
  const placeNote = dineIn
    ? leftOnTable === 0
      ? `Table ${order.table} is free now`
      : `Table ${order.table} still has ${leftOnTable} ${leftOnTable === 1 ? 'order' : 'orders'}`
    : `Added to active ${ORDER_TYPE_LABEL[order.type].toLowerCase()} orders`;
  const savedNote = `${paidNote} · ${placeNote}`;
  const freshTitle = dineIn ? `Bill · ${orderPlace(order)}` : 'Order placed';

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={isFresh ? freshTitle : `Bill #${order.no}`}
        subtitle={isFresh ? `Bill #${order.no} · ${ORDER_TYPE_LABEL[order.type]}` : ORDER_TYPE_LABEL[order.type]}
        onBack={back}
        backIcon={isFresh ? 'close' : 'back'}
      />

      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}>
        {isFresh ? (
          <View style={styles.savedPill}>
            <View style={styles.tick}>
              <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.6} />
            </View>
            <Txt size={13} weight="medium" color={colors.ink} style={{ flexShrink: 1 }}>
              {savedNote}
            </Txt>
          </View>
        ) : null}
        <Receipt order={order} width={paperWidth} />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>
        <View style={[styles.actions, { maxWidth: 560 }]}>
          <AppButton
            label="Print"
            variant="outline"
            onPress={() => print(order)}
            height={isTablet ? 60 : 54}
            left={<Icon name="printer" size={20} color={colors.red} />}
            style={styles.flex}
          />
          {isFresh ? (
            <AppButton
              label={dineIn ? 'Done' : 'New order'}
              onPress={done}
              height={isTablet ? 60 : 54}
              left={<Icon name={dineIn ? 'check' : 'plus'} size={20} color="#FFFFFF" strokeWidth={2.4} />}
              style={styles.flex}
            />
          ) : null}
        </View>
      </View>
      {sheet}
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 14,
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 14,
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  footer: {
    backgroundColor: colors.surface,
    paddingTop: 12,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    alignItems: 'center',
    ...shadowLifted,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  flex: {
    flex: 1,
  },
}));

const ProtectedBill = withManagementLock(BillScreen);
export default function BillRoute() {
  const { fresh } = useLocalSearchParams<{ fresh?: string }>();
  return fresh === '1' ? <BillScreen /> : <ProtectedBill />;
}
