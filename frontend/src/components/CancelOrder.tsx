import { Pressable } from 'react-native';

import type { Order } from '../store/orderStore';
import { colors, shadow, themedStyles } from '../theme';
import { formatRupees } from '../utils/format';
import { ConfirmDialog } from './PopCard';
import { Txt } from './Txt';

/** What happens to an order when it is cancelled, said in the confirm dialog. */
function cancelMessage(o: Order): string {
  const what =
    o.status !== 'active'
      ? 'It stays in Closed orders, marked Cancelled.'
      : o.type === 'dinein'
        ? `Its place on Table ${o.table} is freed and it is not billed.`
        : o.type === 'delivery'
          ? 'It leaves the active orders and is not delivered.'
          : 'It leaves the active orders and is not handed over.';
  const money = o.paid ? ` If the customer paid, return ${formatRupees(o.total)}.` : '';
  return `${what} It won't count in today's total.${money}`;
}

/**
 * Red tab hanging from the bottom edge of the card above it: flat top, rounded bottom.
 * It is attached to the card, so pressing darkens it instead of scaling it away from the edge.
 * Always asks before cancelling.
 */
export function CancelOrderTab({ orderNo, onPress, big = false }: { orderNo: number; onPress: () => void; big?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Cancel order ${orderNo}`}
      style={({ pressed }) => [
        styles.tab,
        { height: big ? 56 : 52 },
        pressed && { backgroundColor: colors.redPressed },
      ]}
    >
      <Txt size={big ? 17 : 16} weight="semibold" color="#FFFFFF">
        Cancel order
      </Txt>
    </Pressable>
  );
}

/** "Cancel order #9?" with what it means for this order. */
export function CancelOrderDialog({
  order,
  onConfirm,
  onCancel,
}: {
  order: Order;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      title={`Cancel order #${order.no}?`}
      message={cancelMessage(order)}
      confirmLabel="Cancel order"
      cancelLabel="Keep order"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

const styles = themedStyles(() => ({
  tab: {
    alignSelf: 'center',
    width: '62%',
    minWidth: 200,
    maxWidth: 340,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.red,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    ...shadow,
  },
}));
