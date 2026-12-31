import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, FadeOut, LinearTransition } from 'react-native-reanimated';

import { useLayout } from '../hooks/useLayout';
import { useNow } from '../hooks/useNow';
import { can, useProfile } from '../store/access';
import { countLines, dueOf, useOrderStore, type Order } from '../store/orderStore';
import { showToast } from '../store/toastStore';
import { colors, themedStyles } from '../theme';
import { formatRupees, formatSince, formatTime, plural } from '../utils/format';
import { formatPhone } from '../utils/phone';
import { Icon, orderTypeIcon } from './Icon';
import { PaidChip, PaidToggle } from './PaidToggle';
import { PaySheet } from './PaySheet';
import { SwipeToComplete } from './SwipeToComplete';
import { Txt } from './Txt';

// Module scope: builders made during render would be rebuilt on every render.
const ROW_EXIT = FadeOut.duration(160);
const ROW_CLOSE_GAP = LinearTransition.duration(220).easing(Easing.bezier(0.23, 1, 0.32, 1));

/** Taking the money of one order: on its own (P / NP), or while the order is handed over. */
interface Ask {
  order: Order;
  /** Set when the cart was dragged: tells the handle whether to finish or go back. */
  handOver?: (done: boolean) => void;
}

/**
 * Takeaway and delivery orders still with the restaurant. Drag the cart to hand one over, tap P / NP for the
 * payment, tap the row to see the dishes.
 */
export function ParcelList({ orders, showType = false }: { orders: Order[]; showType?: boolean }) {
  const { isTablet } = useLayout();
  const profile = useProfile();
  const collects = can(profile, 'billing') || can(profile, 'payments');
  const setPayment = useOrderStore((s) => s.setPayment);
  const completeOrder = useOrderStore((s) => s.completeOrder);
  const now = useNow();
  const [ask, setAsk] = useState<Ask | null>(null);

  const complete = (order: Order) => {
    if (order.paid || !collects) {
      completeOrder(order.no);
      return true;
    }
    // Not paid: ask before closing. The handle waits at the end until answered.
    return new Promise<boolean>((resolve) => setAsk({ order, handOver: resolve }));
  };

  return (
    <>
      {orders.map((o) => {
        // Delivery rows carry a third line (the address), so they are a little taller.
        const delivery = o.type === 'delivery';
        const label = delivery ? 'Delivered' : 'Complete order';
        return (
          <Animated.View key={o.no} exiting={ROW_EXIT} layout={ROW_CLOSE_GAP} style={styles.rowWrap}>
            <SwipeToComplete
              label={label}
              accessibilityLabel={`${label}, order ${o.no}`}
              height={delivery ? (isTablet ? 92 : 88) : isTablet ? 80 : 74}
              onCommit={() => complete(o)}
            >
              <Pressable
                onPress={() => router.push({ pathname: '/order/[no]', params: { no: String(o.no) } })}
                accessibilityRole="button"
                accessibilityLabel={`Order ${o.no}, ${plural(countLines(o.lines), 'item')}, ${formatRupees(o.total)}. Show dishes`}
                style={({ pressed }) => [styles.main, pressed && styles.mainPressed]}
              >
                <View style={styles.no}>
                  <Txt size={isTablet ? 22 : 20} weight="bold" tabular>
                    #{o.no}
                  </Txt>
                  {showType ? <Icon name={orderTypeIcon(o.type)} size={17} color={colors.red} /> : null}
                </View>
                <View style={styles.flex}>
                  <Txt size={15} weight="semibold" numberOfLines={1}>
                    {plural(countLines(o.lines), 'item')} · {formatRupees(o.total)}
                  </Txt>
                  {delivery ? (
                    <>
                      <Txt size={12} color={o.customer ? colors.ink : colors.red} numberOfLines={1} tabular>
                        {o.customer
                          ? `${o.customer.name ? `${o.customer.name} · ` : ''}${formatPhone(o.customer.phone)}`
                          : 'No customer details'}
                      </Txt>
                      {o.customer ? (
                        <Txt size={12} color={colors.muted} numberOfLines={1}>
                          {o.customer.address}
                        </Txt>
                      ) : null}
                    </>
                  ) : (
                    <Txt size={12} color={colors.muted} numberOfLines={1} tabular>
                      {formatTime(o.createdAt)} · {formatSince(o.createdAt, now)}
                    </Txt>
                  )}
                </View>
              </Pressable>
              {collects ? <PaidToggle
                paid={o.paid}
                onToggle={() => (o.paid ? setPayment(o.no, null) : setAsk({ order: o }))}
                size={isTablet ? 56 : 50}
              /> : <PaidChip paid={o.paid} />}
            </SwipeToComplete>
          </Animated.View>
        );
      })}

      {ask ? (
        <PaySheet
          title={`Order #${ask.order.no} is not paid`}
          amount={dueOf(ask.order)}
          reference={`BILL-${ask.order.no}`}
          confirmLabel={ask.handOver ? 'Paid, close the order' : 'Payment received'}
          onPaid={(method, split) => {
            if (ask.handOver) completeOrder(ask.order.no, method, split);
            else setPayment(ask.order.no, method, split);
            ask.handOver?.(true);
            setAsk(null);
          }}
          notPaid={
            ask.handOver
              ? {
                  label: 'Hand over, not paid yet',
                  onPress: () => {
                    completeOrder(ask.order.no);
                    showToast(`Order #${ask.order.no} is in Not paid`);
                    ask.handOver?.(true);
                    setAsk(null);
                  },
                }
              : undefined
          }
          onCancel={() => {
            ask.handOver?.(false);
            setAsk(null);
          }}
        />
      ) : null}
    </>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  rowWrap: {
    marginBottom: 12,
  },
  main: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 10,
    marginLeft: -8,
    paddingLeft: 8,
  },
  mainPressed: {
    backgroundColor: colors.redTint,
  },
  no: {
    minWidth: 50,
    gap: 2,
  },
}));
