import { View } from 'react-native';

import { MAX_ORDERS_PER_TABLE, type TableDef } from '../data/tables';
import { countLines, type Order } from '../store/orderStore';
import { colors, radius, themedStyles } from '../theme';
import { formatRupees, formatSince, plural } from '../utils/format';
import { PressScale } from './AppButton';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** About 1.5 cm across on a phone or tablet (1 cm ≈ 63 dp). */
export const BADGE_SIZE = 94;

/** Number of orders sharing a table over the people icon. Sits over the card's top-right corner. */
export function SeatBadge({ count }: { count: number }) {
  return (
    <View style={styles.badge} pointerEvents="none">
      <Txt size={32} weight="bold" color="#FFFFFF" tabular style={styles.badgeText}>
        {count}
      </Txt>
      <Icon name="people" size={30} color="#FFFFFF" />
    </View>
  );
}

interface Props {
  table: TableDef;
  /** Active orders on this table. */
  orders: Order[];
  now: number;
  width: number;
  big: boolean;
  onPress: () => void;
}

export function TableCard({ table, orders, now, width, big, onPress }: Props) {
  const busy = orders.length > 0;
  const total = orders.reduce((s, o) => s + o.total, 0);
  const items = orders.reduce((n, o) => n + countLines(o.lines), 0);
  const since = busy ? Math.min(...orders.map((o) => o.createdAt)) : 0;
  const full = orders.length >= MAX_ORDERS_PER_TABLE;

  const a11y = busy
    ? `Table ${table.no}, ${plural(orders.length, 'order')}, ${formatRupees(total)}`
    : `Table ${table.no}, free`;

  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      outerStyle={{ width }}
      style={(pressed) => [
        styles.card,
        { height: big ? 172 : 156 },
        busy ? styles.busy : styles.free,
        pressed && (busy ? styles.busyPressed : styles.freePressed),
      ]}
    >
      <View>
        <Txt size={11} weight="semibold" color={busy ? colors.red : colors.faint} style={styles.kicker}>
          TABLE
        </Txt>
        <Txt size={big ? 34 : 30} weight="bold" color={busy ? colors.ink : colors.muted} style={styles.no}>
          {table.no}
        </Txt>
      </View>
      {busy ? (
        <View>
          <Txt size={big ? 17 : 15} weight="semibold" tabular>
            {formatRupees(total)}
          </Txt>
          <Txt size={12} color={colors.muted} numberOfLines={1}>
            {plural(items, 'item')} · {formatSince(since, now)}
          </Txt>
          {full ? (
            <Txt size={11} weight="semibold" color={colors.red} style={styles.kicker}>
              FULL · {MAX_ORDERS_PER_TABLE} ORDERS
            </Txt>
          ) : null}
        </View>
      ) : (
        <View style={styles.freeRow}>
          <Icon name="plus" size={16} color={colors.faint} strokeWidth={2.4} />
          <Txt size={13} weight="medium" color={colors.faint}>
            Free
          </Txt>
        </View>
      )}
      {busy ? <SeatBadge count={orders.length} /> : null}
    </PressScale>
  );
}

const styles = themedStyles(() => ({
  card: {
    borderRadius: radius.card,
    padding: 14,
    justifyContent: 'space-between',
  },
  free: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderStyle: 'dashed',
  },
  freePressed: {
    backgroundColor: colors.pressed,
  },
  busy: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.red,
  },
  busyPressed: {
    backgroundColor: colors.redTint,
  },
  kicker: {
    letterSpacing: 1.2,
  },
  no: {
    marginTop: -4,
  },
  freeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badge: {
    position: 'absolute',
    top: -16,
    right: -10,
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.red,
    // A ring in the page colour lifts the badge off the card's border.
    borderWidth: 4,
    borderColor: colors.bg,
  },
  badgeText: {
    lineHeight: 34,
    marginTop: 4,
    marginBottom: -4,
  },
}));
