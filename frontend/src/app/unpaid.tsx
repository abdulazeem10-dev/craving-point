import { withManagementLock } from '../components/ManagementLock';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { Icon, orderTypeIcon } from '../components/Icon';
import { EmptyText, ManageScreen, Panel } from '../components/manage/ManageScreen';
import { PaySheet } from '../components/PaySheet';
import { Txt } from '../components/Txt';
import { dueOf, orderPlace, unpaidOrders, useOrderStore, type Order } from '../store/orderStore';
import { showToast } from '../store/toastStore';
import { colors, radius, shadow, themedStyles } from '../theme';
import { formatDate, formatRupees, formatTime, plural } from '../utils/format';
import { formatPhone } from '../utils/phone';

const nameOf = (o: Order) => (o.customer ? o.customer.name || formatPhone(o.customer.phone) : '');

/** Money still to collect: bills closed without payment, and parcels that are not paid yet. Any day. */
function UnpaidScreen() {
  const orders = useOrderStore((s) => s.orders);
  const setPayment = useOrderStore((s) => s.setPayment);
  const list = useMemo(() => unpaidOrders(orders), [orders]);
  const [paying, setPaying] = useState<Order | null>(null);
  const due = list.reduce((s, o) => s + dueOf(o), 0);

  return (
    <ManageScreen title="Not paid" subtitle={`${plural(list.length, 'order')} · ${formatRupees(due)} to collect`}>
      {list.length === 0 ? (
        <Panel title="Everything is paid">
          <EmptyText>Choose “Not paid” at checkout and the order waits here until the money comes.</EmptyText>
        </Panel>
      ) : (
        list.map((o) => (
          <View key={o.no} style={styles.row}>
            <Pressable
              onPress={() => router.push({ pathname: '/order/[no]', params: { no: String(o.no) } })}
              accessibilityRole="button"
              accessibilityLabel={`Order ${o.no}, ${orderPlace(o)}, ${formatRupees(dueOf(o))} due. Show dishes`}
              style={({ pressed }) => [styles.main, pressed && { backgroundColor: colors.redTint }]}
            >
              <View style={styles.titleRow}>
                <Txt size={18} weight="bold" tabular>
                  #{o.no}
                </Txt>
                <Icon name={orderTypeIcon(o.type)} size={15} color={colors.red} />
                <Txt size={14} weight="semibold" numberOfLines={1} style={styles.flex}>
                  {[orderPlace(o), nameOf(o)].filter(Boolean).join(' · ')}
                </Txt>
              </View>
              <Txt size={12} color={colors.muted} tabular>
                {formatDate(o.createdAt)}, {formatTime(o.createdAt)} · {o.status === 'active' ? 'still waiting' : 'handed over'}
                {o.amountPaid > 0 ? ` · ${formatRupees(o.amountPaid)} paid` : ''}
              </Txt>
            </Pressable>
            <AppButton
              label={formatRupees(dueOf(o))}
              accessibilityLabel={`Take ${formatRupees(dueOf(o))} for order ${o.no}`}
              variant="light"
              height={46}
              fontSize={15}
              onPress={() => setPaying(o)}
            />
          </View>
        ))
      )}
      {list.length > 0 ? (
        <Txt size={13} color={colors.muted}>
          Tap the amount when the customer pays.
        </Txt>
      ) : null}

      {paying ? (
        <PaySheet
          title={`Order #${paying.no}`}
          amount={dueOf(paying)}
          reference={`BILL-${paying.no}`}
          onPaid={(method) => {
            setPayment(paying.no, method);
            showToast(`Order #${paying.no} paid · ${method}`);
            setPaying(null);
          }}
          onCancel={() => setPaying(null)}
        />
      ) : null}
    </ManageScreen>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    ...shadow,
  },
  main: {
    flex: 1,
    gap: 2,
    padding: 4,
    borderRadius: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
}));

export default withManagementLock(UnpaidScreen);
