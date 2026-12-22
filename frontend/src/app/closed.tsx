import { withManagementLock } from '../components/ManagementLock';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '../components/AppButton';
import { Icon, orderTypeIcon } from '../components/Icon';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { useLayout } from '../hooks/useLayout';
import { useNow } from '../hooks/useNow';
import { ORDER_TYPE_LABEL, countLines, dueOf, orderPlace, useOrderStore, type Order } from '../store/orderStore';
import { colors, radius, shadow, themedStyles } from '../theme';
import { formatDayHeading, formatRupees, formatTime, isSameDay, plural } from '../utils/format';
import { formatPhone } from '../utils/phone';

/** Today's closed orders, newest first. Tap one to see it or resume it. */
function ClosedOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { gutter, maxContent, isTablet } = useLayout();
  const orders = useOrderStore((s) => s.orders);
  const now = useNow();

  const list = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'active' && isSameDay(o.closedAt ?? o.createdAt, now))
        .sort((a, b) => (b.closedAt ?? b.createdAt) - (a.closedAt ?? a.createdAt)),
    [orders, now],
  );
  // Cancelled orders stay listed as a record but are not part of the day's money.
  const done = list.filter((o) => o.status === 'closed');
  const cancelled = list.length - done.length;
  const sum = done.reduce((s, o) => s + o.total, 0);
  const due = done.reduce((s, o) => s + dueOf(o), 0);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Closed orders"
        subtitle={`${formatDayHeading(now)} · ${plural(done.length, 'order')} · ${formatRupees(sum)}${
          due ? ` · ${formatRupees(due)} not paid` : ''
        }${cancelled ? ` · ${cancelled} cancelled` : ''}`}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/orders'))}
      />
      <FlatList
        data={list}
        keyExtractor={(o) => String(o.no)}
        contentContainerStyle={[
          styles.list,
          { paddingHorizontal: gutter, paddingBottom: insets.bottom + 24, maxWidth: maxContent },
        ]}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          list.length ? (
            <Txt size={13} color={colors.muted} style={styles.hint}>
              Closed one by mistake? Tap it and press Resume.
            </Txt>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="archive" size={34} color={colors.faint} />
            <Txt size={15} color={colors.muted} align="center">
              No closed orders yet today.
            </Txt>
          </View>
        }
        renderItem={({ item }) => <ClosedRow order={item} big={isTablet} />}
      />
    </View>
  );
}

function ClosedRow({ order, big }: { order: Order; big: boolean }) {
  const who = order.customer ? order.customer.name || formatPhone(order.customer.phone) : '';
  const place =
    order.type === 'dinein'
      ? `${ORDER_TYPE_LABEL.dinein} · ${orderPlace(order)}`
      : `${ORDER_TYPE_LABEL[order.type]}${who ? ` · ${who}` : ''}`;
  const cancelled = order.status === 'cancelled';
  return (
    <PressScale
      onPress={() => router.push({ pathname: '/order/[no]', params: { no: String(order.no) } })}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.no}, ${place}, ${formatRupees(order.total)}${cancelled ? ', cancelled' : order.paid ? '' : ', not paid'}`}
      style={(pressed) => [styles.row, { minHeight: big ? 80 : 72 }, pressed && { backgroundColor: colors.redTint }]}
    >
      <Txt size={big ? 20 : 18} weight="bold" tabular color={cancelled ? colors.faint : colors.ink} style={styles.no}>
        #{order.no}
      </Txt>
      <View style={styles.rowText}>
        <View style={styles.typeRow}>
          <Icon name={orderTypeIcon(order.type)} size={15} color={colors.red} />
          <Txt size={14} weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {place}
          </Txt>
        </View>
        <Txt size={12} color={colors.muted} tabular numberOfLines={1}>
          {plural(countLines(order.lines), 'item')} · {cancelled ? 'cancelled' : 'closed'}{' '}
          {formatTime(order.closedAt ?? order.createdAt)}
        </Txt>
      </View>
      {/* The bill, highlighted. A cancelled order's amount is struck out: it was not taken. */}
      {cancelled ? (
        <View style={[styles.amount, styles.amountCancelled]}>
          <Txt size={11} weight="semibold" color={colors.muted} style={styles.cancelledTag}>
            CANCELLED
          </Txt>
          <Txt size={13} weight="semibold" color={colors.faint} tabular style={styles.struck}>
            {formatRupees(order.total)}
          </Txt>
        </View>
      ) : (
        <View style={styles.amount}>
          <Txt size={big ? 17 : 15} weight="bold" color={colors.red} tabular>
            {formatRupees(order.total)}
          </Txt>
          {order.paid ? null : (
            <Txt size={11} weight="semibold" color={colors.red} style={styles.cancelledTag}>
              NOT PAID
            </Txt>
          )}
        </View>
      )}
    </PressScale>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 14,
  },
  hint: {
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 10,
    ...shadow,
  },
  no: {
    minWidth: 48,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amount: {
    minWidth: 80,
    height: 46,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountCancelled: {
    backgroundColor: colors.trackSoft,
  },
  cancelledTag: {
    letterSpacing: 0.8,
    lineHeight: 14,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  empty: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 48,
  },
}));

export default withManagementLock(ClosedOrdersScreen);
