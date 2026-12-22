import { withManagementLock } from '../../components/ManagementLock';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { CancelOrderDialog, CancelOrderTab } from '../../components/CancelOrder';
import { CustomerCard } from '../../components/CustomerCard';
import { Icon } from '../../components/Icon';
import { OrderLineSummary } from '../../components/OrderLineRow';
import { CancelledChip, PaidChip } from '../../components/PaidToggle';
import { PaySheet } from '../../components/PaySheet';
import { PopCard, type CloseFn } from '../../components/PopCard';
import { usePrintBill } from '../../components/PrintBill';
import { Txt } from '../../components/Txt';
import { useLayout } from '../../hooks/useLayout';
import { paymentText } from '../../print/receiptText';
import { can, useProfile } from '../../store/access';
import { ORDER_TYPE_LABEL, countLines, dueOf, orderPlace, useOrderStore } from '../../store/orderStore';
import { showToast } from '../../store/toastStore';
import { colors, themedStyles } from '../../theme';
import { formatRupees, formatTime, plural } from '../../utils/format';

/** Screen 14: what is in an order. Closed or cancelled orders get Resume; any order can be cancelled. */
function OrderDetailsScreen() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const profile = useProfile();
  const serves = can(profile, 'billing') || can(profile, 'orders');
  const collects = can(profile, 'billing') || can(profile, 'payments');
  const { height, isTablet } = useLayout();
  const order = useOrderStore((s) => s.orders.find((o) => o.no === Number(no)));
  const resumeOrder = useOrderStore((s) => s.resumeOrder);
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const setHub = useOrderStore((s) => s.setHub);
  // Decided once, so the buttons don't change while the card fades out after Resume or Cancel.
  const [view] = useState(order?.status ?? 'active');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setPayment = useOrderStore((s) => s.setPayment);
  const [paying, setPaying] = useState(false);
  const { print, sheet } = usePrintBill();

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const resume = (close: CloseFn) => {
    if (!order) return;
    const result = resumeOrder(order.no);
    if (result === 'table-full') {
      setError(`Table ${order.table} already has 4 orders. Close one of them first.`);
      return;
    }
    if (result === 'table-removed') {
      setError(`There is no Table ${order.table} any more. Add it back in Settings first.`);
      return;
    }
    if (result !== 'ok') return;
    close(() => {
      setHub(order.type);
      router.dismissTo('/orders');
      if (order.type === 'dinein') router.push({ pathname: '/dine/[no]', params: { no: String(order.no) } });
    });
  };

  const cancel = (close: CloseFn) => {
    setConfirming(false);
    if (!order) return;
    cancelOrder(order.no);
    // Back to where the order was opened from: its row leaves the active list, or shows Cancelled.
    close(goBack);
  };

  // An open table pays at checkout; anything else that is not paid can be paid from here.
  const canPay = collects && order != null && view !== 'cancelled' && !order.paid && order.total > 0 && !(view === 'active' && order.type === 'dinein');
  const canCancel = serves && order != null && view !== 'cancelled';

  return (
    <PopCard
      onDismiss={goBack}
      maxWidth={isTablet ? 520 : 460}
      below={
        canCancel ? () => <CancelOrderTab orderNo={order.no} onPress={() => setConfirming(true)} /> : undefined
      }
    >
      {(close) =>
        !order ? (
          <View style={styles.missing}>
            <Txt size={16} color={colors.muted}>
              Order #{no} was not found.
            </Txt>
            <AppButton label="Close" variant="outline" onPress={() => close(goBack)} />
          </View>
        ) : (
          <View style={{ maxHeight: height - 64 - (canCancel ? 52 : 0) }}>
            <View style={styles.head}>
              <Pressable
                onPress={() => close(goBack)}
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={8}
                style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.redTint }]}
              >
                <Icon name="back" size={24} />
              </Pressable>
              <View style={styles.headText}>
                <Txt size={24} weight="bold" tabular>
                  #{order.no}
                </Txt>
                <Txt size={13} color={colors.muted} numberOfLines={1}>
                  {order.type === 'dinein' ? `${ORDER_TYPE_LABEL.dinein} · ${orderPlace(order)}` : ORDER_TYPE_LABEL[order.type]}
                </Txt>
              </View>
              {view === 'cancelled' ? <CancelledChip /> : <PaidChip paid={order.paid} />}
            </View>

            <Txt size={12} color={colors.muted} style={styles.meta} tabular>
              Placed {formatTime(order.createdAt)}
              {view !== 'active' && order.closedAt
                ? ` · ${view === 'cancelled' ? 'cancelled' : 'closed'} ${formatTime(order.closedAt)}`
                : ''}{' '}
              · {plural(countLines(order.lines), 'item')}
              {order.paid && view !== 'cancelled' ? ` · ${paymentText(order)}` : ''}
            </Txt>

            {order.type === 'delivery' ? (
              <CustomerCard
                customer={order.customer}
                variant="plain"
                canCall
                // Details can be corrected while the order is still out, not after.
                onEdit={
                  serves && view === 'active'
                    ? () =>
                        close(() => {
                          router.back();
                          router.push({ pathname: '/customer', params: { order: String(order.no) } });
                        })
                    : undefined
                }
                style={styles.customer}
              />
            ) : null}

            <ScrollView style={styles.lines} contentContainerStyle={styles.linesContent}>
              {order.lines.map((l, i) => (
                <OrderLineSummary key={l.key} line={l} first={i === 0} />
              ))}
            </ScrollView>

            {[...order.charges, ...(order.discount > 0 ? [{ label: 'Discount', amount: -order.discount }] : [])].map((c) => (
              <View key={c.label} style={styles.chargeRow}>
                <Txt size={14} color={colors.muted}>
                  {c.label}
                </Txt>
                <Txt size={14} weight="medium" tabular>
                  {formatRupees(c.amount)}
                </Txt>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Txt size={15} weight="semibold" style={styles.totalLabel}>
                TOTAL
              </Txt>
              <Txt
                size={26}
                weight="bold"
                tabular
                color={view === 'cancelled' ? colors.faint : colors.ink}
                style={view === 'cancelled' && styles.struck}
              >
                {formatRupees(order.total)}
              </Txt>
            </View>

            {error ? (
              <Txt size={13} weight="medium" color={colors.red} style={styles.error}>
                {error}
              </Txt>
            ) : null}

            {canPay ? (
              <AppButton
                label={`Take payment · ${formatRupees(dueOf(order))}`}
                onPress={() => setPaying(true)}
                height={52}
                left={<Icon name="cash" size={20} color="#FFFFFF" />}
                style={styles.pay}
              />
            ) : null}

            <View style={styles.actions}>
              {view !== 'cancelled' ? (
                <AppButton
                  label="Print bill"
                  variant="outline"
                  onPress={() => print(order)}
                  height={52}
                  left={<Icon name="printer" size={20} color={colors.red} />}
                  style={styles.flex}
                />
              ) : null}
              {serves && view !== 'active' ? (
                <AppButton
                  label="Resume"
                  variant={canPay ? 'outline' : 'solid'}
                  onPress={() => resume(close)}
                  height={52}
                  left={<Icon name="resume" size={20} color={canPay ? colors.red : '#FFFFFF'} strokeWidth={2.2} />}
                  style={styles.flex}
                />
              ) : null}
            </View>

            {sheet}
            {paying ? (
              <PaySheet
                title={`Order #${order.no}`}
                amount={dueOf(order)}
                reference={`BILL-${order.no}`}
                onPaid={(method) => {
                  setPayment(order.no, method);
                  setPaying(false);
                  showToast(`Order #${order.no} paid · ${method}`);
                }}
                onCancel={() => setPaying(false)}
              />
            ) : null}
            {confirming ? (
              <CancelOrderDialog order={order} onConfirm={() => cancel(close)} onCancel={() => setConfirming(false)} />
            ) : null}
          </View>
        )
      }
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  missing: {
    padding: 24,
    gap: 16,
    alignItems: 'center',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 12,
    paddingHorizontal: 10,
    paddingRight: 16,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: {
    flex: 1,
  },
  meta: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
  },
  customer: {
    marginHorizontal: 20,
    marginBottom: 12,
  },
  lines: {
    flexGrow: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.track,
  },
  linesContent: {
    paddingHorizontal: 20,
  },
  chargeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  pay: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  totalLabel: {
    letterSpacing: 1.5,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  error: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingTop: 14,
  },
  flex: {
    flex: 1,
  },
}));

const ProtectedOrderDetails = withManagementLock(OrderDetailsScreen);
export default function OrderRoute() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const status = useOrderStore(s => s.orders.find(o => o.no === Number(no))?.status);
  return status && status !== 'active' ? <ProtectedOrderDetails /> : <OrderDetailsScreen />;
}
