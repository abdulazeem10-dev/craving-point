import { withManagementLock } from '../../components/ManagementLock';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { EmptyText, KeyRow, ManageScreen, Notice, Panel, StatTile, TileRow } from '../../components/manage/ManageScreen';
import { PeriodPicker, usePeriod } from '../../components/manage/PeriodPicker';
import { PaidChip } from '../../components/PaidToggle';
import { Txt } from '../../components/Txt';
import { ORDER_TYPE_LABEL, orderPlace, type Order, type OrderType } from '../../store/orderStore';
import { useReport } from '../../hooks/useReport';
import { useRestaurant } from '../../store/settingsStore';
import { colors, radius, shadow, themedStyles } from '../../theme';
import { toCsv, type Cell } from '../../utils/csv';
import { toISODay, type DayRange } from '../../utils/dates';
import { saveTextFile } from '../../utils/files';
import { formatDate, formatRupees, formatTime, plural } from '../../utils/format';
import { orderDay, type Report } from '../../utils/report';

const TYPES: OrderType[] = ['dinein', 'takeaway', 'delivery'];
const TOP_DISHES = 10;
const BILLS_PER_PAGE = 30;

/** Sales for any days: totals, order types, best sellers, day by day and every bill. Exports to a spreadsheet. */
function ReportsScreen() {
  const restaurant = useRestaurant();
  const period = usePeriod();
  const { from, to } = period.range;
  const report = useReport(from, to);
  const [error, setError] = useState<string | null>(null);

  const exportCsv = async () => {
    setError(null);
    const days = from === to ? toISODay(from) : `${toISODay(from)}_to_${toISODay(to)}`;
    try {
      await saveTextFile(`sales-${days}.csv`, reportCsv(report, restaurant.name, { from, to }), 'text/csv');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the report.');
    }
  };

  return (
    <ManageScreen title="Reports" subtitle={period.label}>
      <PeriodPicker period={period} />

      <View style={styles.hero}>
        <Txt size={13} weight="medium" color="#FFFFFF">
          Total sales
        </Txt>
        <Txt size={36} weight="bold" color="#FFFFFF" tabular numberOfLines={1} adjustsFontSizeToFit>
          {formatRupees(report.total.amount)}
        </Txt>
        <Txt size={13} color="#FFFFFF">
          {plural(report.total.orders, 'order')}
          {report.total.orders ? ` · average ${formatRupees(report.total.amount / report.total.orders)}` : ''}
        </Txt>
      </View>

      <TileRow>
        <StatTile label="Paid" value={formatRupees(report.paid.amount)} color={colors.paid} />
        <StatTile
          label="Not paid yet"
          value={formatRupees(report.unpaid.amount)}
          color={report.unpaid.amount > 0 ? colors.red : colors.ink}
        />
        <StatTile label="Cancelled" value={String(report.cancelled.orders)} />
      </TileRow>
      <TileRow>
        <StatTile label="Received in cash" value={formatRupees(report.received.cash)} />
        <StatTile label="Received by UPI" value={formatRupees(report.received.upi)} />
        {report.received.other > 0 ? <StatTile label="Other" value={formatRupees(report.received.other)} /> : null}
      </TileRow>

      <AppButton
        label="Export to Excel (CSV)"
        variant="outline"
        onPress={exportCsv}
        disabled={report.total.orders === 0}
        left={<Icon name="download" size={20} color={colors.red} />}
      />
      {error ? <Notice bad text={error} /> : null}

      <Panel title="By order type">
        <View>
          {TYPES.map((t, i) => (
            <KeyRow
              key={t}
              first={i === 0}
              label={ORDER_TYPE_LABEL[t]}
              detail={plural(report.byType[t].orders, 'order')}
              value={formatRupees(report.byType[t].amount)}
            />
          ))}
        </View>
      </Panel>

      {report.hasStored ? (
        <Txt size={13} color={colors.muted}>
          Older days are kept as totals. Their dishes and bills are in the backups, not in the lists below.
        </Txt>
      ) : null}

      <Panel
        title="Best sellers"
        note={report.dishes.length > TOP_DISHES ? `Top ${TOP_DISHES} of ${report.dishes.length} dishes sold` : undefined}
      >
        {report.dishes.length ? (
          <View>
            {report.dishes.slice(0, TOP_DISHES).map((d, i) => (
              <KeyRow
                key={d.name}
                first={i === 0}
                label={`${i + 1}. ${d.name}`}
                detail={formatRupees(d.amount)}
                value={`${d.qty} sold`}
              />
            ))}
          </View>
        ) : (
          <EmptyText>Nothing sold on these days.</EmptyText>
        )}
      </Panel>

      {from !== to ? (
        <Panel title="Day by day">
          {report.days.length ? (
            <View>
              {report.days.map((d, i) => (
                <KeyRow
                  key={d.day}
                  first={i === 0}
                  label={formatDate(d.day)}
                  detail={plural(d.orders, 'order')}
                  value={formatRupees(d.amount)}
                />
              ))}
            </View>
          ) : (
            <EmptyText>No orders on these days.</EmptyText>
          )}
        </Panel>
      ) : null}

      <Bills key={`${from}-${to}`} orders={report.orders} withDate={from !== to} />
    </ManageScreen>
  );
}

function Bills({ orders, withDate }: { orders: Order[]; withDate: boolean }) {
  const [shown, setShown] = useState(BILLS_PER_PAGE);
  return (
    <Panel title="Bills" note={orders.length ? 'Tap a bill to see it or print it again.' : undefined}>
      {orders.length === 0 ? <EmptyText>No bills on these days.</EmptyText> : null}
      <View>
        {orders.slice(0, shown).map((o, i) => (
          <Pressable
            key={o.no}
            onPress={() => router.push({ pathname: '/order/[no]', params: { no: String(o.no) } })}
            accessibilityRole="button"
            accessibilityLabel={`Order ${o.no}, ${orderPlace(o)}, ${formatRupees(o.total)}, ${o.paid ? 'paid' : 'not paid'}`}
            style={({ pressed }) => [styles.bill, i > 0 && styles.divider, pressed && { backgroundColor: colors.redTint }]}
          >
            <View style={styles.flex}>
              <Txt size={14} weight="semibold" numberOfLines={1} tabular>
                #{o.no} · {orderPlace(o)}
              </Txt>
              <Txt size={12} color={colors.muted} tabular>
                {withDate ? `${formatDate(orderDay(o))} · ` : ''}
                {formatTime(orderDay(o))}
                {o.status === 'active' ? ' · still open' : ''}
              </Txt>
            </View>
            {o.paid ? null : <PaidChip paid={false} />}
            <Txt size={15} weight="semibold" tabular>
              {formatRupees(o.total)}
            </Txt>
            <Icon name="chevron-right" size={18} color={colors.faint} />
          </Pressable>
        ))}
      </View>
      {orders.length > shown ? (
        <AppButton
          label={`Show more (${orders.length - shown} left)`}
          variant="light"
          height={46}
          fontSize={14}
          onPress={() => setShown((n) => n + BILLS_PER_PAGE)}
        />
      ) : null}
    </Panel>
  );
}

function reportCsv(r: Report, name: string, range: DayRange): string {
  const rows: Cell[][] = [
    ['Sales report', name],
    ['From', toISODay(range.from)],
    ['To', toISODay(range.to)],
    [],
    ['Orders', r.total.orders],
    ['Total sales (INR)', r.total.amount],
    ['Paid (INR)', r.paid.amount],
    ['Received in cash (INR)', r.received.cash],
    ['Received by UPI (INR)', r.received.upi],
    ['Received in other ways (INR)', r.received.other],
    ['Not paid yet (INR)', r.unpaid.amount],
    ['Cancelled orders', r.cancelled.orders],
    [],
    ['Order type', 'Orders', 'Sales (INR)'],
    ...TYPES.map((t): Cell[] => [ORDER_TYPE_LABEL[t], r.byType[t].orders, r.byType[t].amount]),
    [],
    ['Day', 'Orders', 'Sales (INR)'],
    ...r.days.map((d): Cell[] => [toISODay(d.day), d.orders, d.amount]),
    [],
    ['Dish', 'Sold', 'Sales (INR)'],
    ...r.dishes.map((d): Cell[] => [d.name, d.qty, d.amount]),
    [],
    ['Order no', 'Date', 'Time', 'Type', 'Table', 'Customer', 'Phone', 'Items', 'Total (INR)', 'Payment', 'Status'],
    ...r.orders.map((o): Cell[] => [
      o.no,
      toISODay(orderDay(o)),
      formatTime(orderDay(o)),
      ORDER_TYPE_LABEL[o.type],
      o.table ?? '',
      o.customer?.name ?? '',
      o.customer?.phone ?? '',
      o.lines
        .map((l) => `${l.qty} x ${[l.billName, l.styleLabel, l.sizeLabel && `(${l.sizeLabel})`].filter(Boolean).join(' ')}`)
        .join('; '),
      o.total,
      o.paid ? `Paid (${o.method})` : o.amountPaid > 0 ? `Part paid (${o.amountPaid})` : 'Not paid',
      o.status === 'active' ? 'Open' : 'Closed',
    ]),
  ];
  return toCsv(rows);
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  hero: {
    backgroundColor: colors.red,
    borderRadius: radius.card,
    paddingHorizontal: 18,
    paddingVertical: 16,
    ...shadow,
  },
  bill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 58,
    paddingVertical: 8,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
}));

export default withManagementLock(ReportsScreen);
