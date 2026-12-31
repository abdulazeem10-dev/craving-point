import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../../components/AppButton';
import { CancelOrderDialog, CancelOrderTab } from '../../components/CancelOrder';
import { Icon } from '../../components/Icon';
import { OrderLineRow, OrderLineSummary } from '../../components/OrderLineRow';
import { PaySheet, answers } from '../../components/PaySheet';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SwipeToComplete } from '../../components/SwipeToComplete';
import { Txt } from '../../components/Txt';
import { AREA_LABEL, MAX_ORDERS_PER_TABLE } from '../../data/tables';
import { useLayout } from '../../hooks/useLayout';
import { useNow } from '../../hooks/useNow';
import { can, useProfile } from '../../store/access';
import { countLines, tableOrders, useOrderStore, type Customer, type Payment, type SplitPayment } from '../../store/orderStore';
import { areaOf, useSettingsStore } from '../../store/settingsStore';
import { sendToKitchen, useNewForKitchen } from '../../print/kitchen';
import { colors, radius, shadow, shadowLifted, themedStyles } from '../../theme';
import { formatRupees, formatSince, formatTime, plural } from '../../utils/format';

/** Screens 8 / 10: one dine-in order. Add more above the total, Share table below it, cart handle to check out. */
export default function DineOrderScreen() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const orderNo = Number(no);
  const insets = useSafeAreaInsets();
  const { isTablet, gutter, maxContent } = useLayout();
  const bills = can(useProfile(), 'billing');
  const orders = useOrderStore((s) => s.orders);
  const changeOrderQty = useOrderStore((s) => s.changeOrderQty);
  const billOrder = useOrderStore((s) => s.billOrder);
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const now = useNow();
  // Keeps the order on screen while it is billed or cancelled and this screen is on its way out.
  const [leaving, setLeaving] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  /** Open while the payment is being taken. Tells the cart handle whether to finish or go back. */
  const [paying, setPaying] = useState<{ finish: (done: boolean) => void } | null>(null);

  const order = orders.find((o) => o.no === orderNo);
  const kitchenOn = useSettingsStore((s) => s.printing.kitchen.dinein);
  const kitchenNew = useNewForKitchen(order);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/orders'));
  const home = () => router.dismissTo('/');

  if (!order || order.type !== 'dinein' || order.table == null || (order.status !== 'active' && !leaving)) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Dine In" onBack={back} onHome={home} />
        <View style={styles.empty}>
          <Txt size={16} color={colors.muted} align="center">
            {order?.status === 'closed'
              ? `Order #${orderNo} is already billed.`
              : order?.status === 'cancelled'
                ? `Order #${orderNo} was cancelled.`
                : `Order #${orderNo} was not found.`}
          </Txt>
          <AppButton label="Back to tables" onPress={() => router.dismissTo('/orders')} style={{ minWidth: 200 }} />
        </View>
      </View>
    );
  }

  const table = order.table;
  const onTable = tableOrders(orders, table);
  const shared = onTable.length > 1 || (order.seat ?? 1) > 1;
  const canShare = onTable.length < MAX_ORDERS_PER_TABLE;
  const count = countLines(order.lines);
  const empty = order.lines.length === 0;

  const addMore = () => router.push({ pathname: '/menu', params: { order: String(order.no) } });
  const share = () => router.push({ pathname: '/menu', params: { table: String(table) } });

  const checkOut = () => new Promise<boolean>((finish) => setPaying({ finish }));

  const pay = (payment: Payment, split?: SplitPayment, customer?: Customer) => {
    setLeaving(true);
    const billed = billOrder(order.no, payment, split, customer);
    paying?.finish(billed != null);
    setPaying(null);
    if (billed) router.replace({ pathname: '/bill/[no]', params: { no: String(billed.no), fresh: '1' } });
  };

  // Kept as a cancelled record (Closed orders, Resume) and the place on the table is freed.
  const cancel = () => {
    setConfirmingCancel(false);
    setLeaving(true);
    cancelOrder(order.no);
    back();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Dine In"
        subtitle={`${AREA_LABEL[areaOf(table)]} · ${formatSince(order.createdAt, now)} · ${formatTime(order.createdAt)}`}
        onBack={back}
        onHome={home}
        right={
          shared ? (
            <AppButton
              label="All orders"
              variant="light"
              height={40}
              fontSize={13}
              onPress={() => router.push({ pathname: '/table/[no]', params: { no: String(table) } })}
            />
          ) : null
        }
      />

      <View style={[styles.barWrap, { paddingHorizontal: gutter, maxWidth: maxContent }]}>
        <SwipeToComplete
          label={`Check out · ${formatRupees(order.total)}`}
          accessibilityLabel={`Check out table ${table}`}
          height={isTablet ? 84 : 76}
          disabled={empty || !bills}
          onCommit={checkOut}
        >
          <View>
            <Txt size={isTablet ? 24 : 22} weight="bold">
              Table {table}
            </Txt>
            <Txt size={13} color={colors.muted} tabular>
              {shared ? `Order ${order.seat ?? 1} · ` : ''}#{order.no}
            </Txt>
          </View>
        </SwipeToComplete>
        <Txt size={12} color={colors.faint} style={styles.hint}>
          {!bills ? 'Billing permission is required to change dishes or check out.' : empty ? 'Add dishes to check out.' : 'Drag the cart left to check out and print the bill.'}
        </Txt>
      </View>

      {empty ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name="receipt" size={34} color={colors.red} />
          </View>
          <Txt size={18} weight="semibold">
            No dishes on this order
          </Txt>
          <Txt size={14} color={colors.muted} align="center">
            Add dishes, or cancel the order to free this place on the table.
          </Txt>
          {bills ? <AppButton label="Add dishes" onPress={addMore} style={styles.emptyBtn} /> : null}
          <AppButton
            label="Cancel order"
            variant="outline"
            onPress={() => {
              cancelOrder(order.no);
              back();
            }}
            style={styles.emptyBtn}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.listContent,
            { paddingHorizontal: gutter, maxWidth: maxContent, alignSelf: 'center', width: '100%' },
          ]}
        >
          <View style={styles.card}>
            {order.lines.map((line, i) => bills ? (
              <OrderLineRow
                key={line.key}
                line={line}
                first={i === 0}
                big={isTablet}
                onDec={() => changeOrderQty(order.no, line.key, -1)}
                onInc={() => changeOrderQty(order.no, line.key, +1)}
              />
            ) : <OrderLineSummary key={line.key} line={line} first={i === 0} />)}
          </View>
          {/* Hangs from the bottom edge of the dish list. */}
          <CancelOrderTab orderNo={order.no} big={isTablet} onPress={() => setConfirmingCancel(true)} />
        </ScrollView>
      )}

      {paying ? (
        <PaySheet
          title={`Table ${table}${shared ? ` · Order ${order.seat ?? 1}` : ''}`}
          amount={order.total}
          reference={`BILL-${order.no}`}
          {...answers(pay, 'Not paid')}
          onUnpaidCustomer={(customer) => pay(null, undefined, customer)}
          onCancel={() => {
            paying.finish(false);
            setPaying(null);
          }}
        />
      ) : null}

      {confirmingCancel ? (
        <CancelOrderDialog order={order} onConfirm={cancel} onCancel={() => setConfirmingCancel(false)} />
      ) : null}

      {!empty ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <View style={[styles.footerInner, { maxWidth: maxContent, paddingHorizontal: gutter }]}>
            {bills ? (
              <View style={styles.actions}>
                <AppButton
                  label="Add more"
                  variant="outline"
                  onPress={addMore}
                  height={isTablet ? 58 : 52}
                  left={<Icon name="plus" size={20} color={colors.red} strokeWidth={2.4} />}
                  style={styles.flex}
                />
                {kitchenOn ? (
                  <AppButton
                    label={kitchenNew ? `Send to kitchen · ${kitchenNew}` : 'Kitchen has all'}
                    variant={kitchenNew ? 'solid' : 'light'}
                    disabled={!kitchenNew}
                    onPress={() => void sendToKitchen(order)}
                    height={isTablet ? 58 : 52}
                    fontSize={15}
                    left={<Icon name="receipt" size={20} color={kitchenNew ? '#FFFFFF' : colors.muted} />}
                    style={styles.flex}
                  />
                ) : null}
              </View>
            ) : null}
            {order.charges.map((c) => (
              <View key={c.label} style={styles.totalRow}>
                <Txt size={13} color={colors.muted}>
                  {c.label}
                </Txt>
                <Txt size={15} weight="semibold" tabular>
                  {formatRupees(c.amount)}
                </Txt>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Txt size={13} color={colors.muted}>
                Total · {plural(count, 'item')}
              </Txt>
              <Txt size={isTablet ? 30 : 26} weight="bold" tabular>
                {formatRupees(order.total)}
              </Txt>
            </View>
            {bills && (canShare ? (
              <AppButton
                label={`Share table · add Order ${onTable.length + 1}`}
                variant="light"
                onPress={share}
                height={isTablet ? 56 : 50}
                fontSize={15}
                left={<Icon name="people" size={20} color={colors.red} />}
              />
            ) : (
              <Txt size={13} color={colors.muted} align="center" style={styles.full}>
                Table {table} is full: {MAX_ORDERS_PER_TABLE} orders share it.
              </Txt>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  barWrap: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 14,
    gap: 6,
  },
  hint: {
    paddingHorizontal: 4,
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 16,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    ...shadow,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 6,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyBtn: {
    minWidth: 220,
    marginTop: 6,
  },
  footer: {
    backgroundColor: colors.surface,
    paddingTop: 12,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    ...shadowLifted,
  },
  footerInner: {
    width: '100%',
    alignSelf: 'center',
    gap: 10,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  full: {
    paddingVertical: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
}));
