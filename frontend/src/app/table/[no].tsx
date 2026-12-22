import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, PressScale } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import { AREA_LABEL, MAX_ORDERS_PER_TABLE } from '../../data/tables';
import { useLayout } from '../../hooks/useLayout';
import { useNow } from '../../hooks/useNow';
import { can, useProfile } from '../../store/access';
import { countLines, tableOrders, useOrderStore, type Order } from '../../store/orderStore';
import { areaOf } from '../../store/settingsStore';
import { colors, radius, shadow, shadowLifted, themedStyles } from '../../theme';
import { formatRupees, formatSince, plural } from '../../utils/format';

/** Screen 11: a shared table. Each group keeps its own order: Order 1, Order 2… */
export default function TableOrdersScreen() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const table = Number(no);
  const insets = useSafeAreaInsets();
  const { isTablet, gutter, maxContent } = useLayout();
  const bills = can(useProfile(), 'billing');
  const orders = useOrderStore((s) => s.orders);
  const now = useNow();

  const list = tableOrders(orders, table);
  const total = list.reduce((s, o) => s + o.total, 0);
  const canShare = list.length < MAX_ORDERS_PER_TABLE;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/orders'));
  const startOrder = () => router.push({ pathname: '/menu', params: { table: String(table) } });

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={`Table ${table}`}
        subtitle={`${AREA_LABEL[areaOf(table)]} · ${plural(list.length, 'order')} · ${formatRupees(total)}`}
        onBack={back}
        onHome={() => router.dismissTo('/')}
      />

      {list.length === 0 ? (
        <View style={styles.empty}>
          <Txt size={18} weight="semibold">
            Table {table} is free
          </Txt>
          {bills ? <AppButton label="Start an order" onPress={startOrder} style={{ minWidth: 220, marginTop: 8 }} /> : null}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.list,
            { paddingHorizontal: gutter, maxWidth: maxContent, gap: isTablet ? 14 : 12 },
          ]}
        >
          {list.map((o) => (
            <OrderCard key={o.no} order={o} now={now} big={isTablet} />
          ))}
        </ScrollView>
      )}

      {list.length > 0 && bills ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>
          {canShare ? (
            <AppButton
              label={`Share table · add Order ${list.length + 1}`}
              variant="light"
              onPress={startOrder}
              height={isTablet ? 58 : 52}
              left={<Icon name="people" size={20} color={colors.red} />}
              style={[styles.footerBtn, { maxWidth: maxContent - gutter * 2 }]}
            />
          ) : (
            <Txt size={13} color={colors.muted} align="center">
              Table {table} is full: {MAX_ORDERS_PER_TABLE} orders share it.
            </Txt>
          )}
        </View>
      ) : null}
    </View>
  );
}

function OrderCard({ order, now, big }: { order: Order; now: number; big: boolean }) {
  const items = countLines(order.lines);
  return (
    <PressScale
      onPress={() => router.push({ pathname: '/dine/[no]', params: { no: String(order.no) } })}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.seat ?? 1}, ${plural(items, 'item')}, ${formatRupees(order.total)}`}
      style={(pressed) => [styles.card, { minHeight: big ? 104 : 92 }, pressed && { backgroundColor: colors.redTint }]}
    >
      <View style={[styles.seat, big && styles.seatBig]}>
        <Txt size={11} weight="semibold" color={colors.red} style={styles.seatKicker}>
          ORDER
        </Txt>
        <Txt size={big ? 26 : 22} weight="bold" color={colors.red} style={styles.seatNo}>
          {order.seat ?? 1}
        </Txt>
      </View>
      <View style={styles.cardText}>
        <Txt size={big ? 17 : 15} weight="semibold" numberOfLines={1}>
          {order.lines.length ? order.lines.map((l) => l.name).join(', ') : 'No dishes yet'}
        </Txt>
        <Txt size={12} color={colors.muted} tabular numberOfLines={1}>
          #{order.no} · {plural(items, 'item')} · {formatSince(order.createdAt, now)}
        </Txt>
      </View>
      <Txt size={big ? 18 : 16} weight="semibold" tabular>
        {formatRupees(order.total)}
      </Txt>
      <Icon name="chevron-right" size={18} color={colors.faint} />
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
    paddingVertical: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 12,
    ...shadow,
  },
  seat: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatBig: {
    width: 70,
    height: 70,
  },
  seatKicker: {
    letterSpacing: 1,
  },
  seatNo: {
    marginTop: -6,
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 6,
  },
  footer: {
    backgroundColor: colors.surface,
    paddingTop: 12,
    alignItems: 'center',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    ...shadowLifted,
  },
  footerBtn: {
    width: '100%',
  },
}));
