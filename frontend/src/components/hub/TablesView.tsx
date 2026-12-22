import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AREAS, AREA_LABEL, type Area, type TableDef } from '../../data/tables';
import { useLayout } from '../../hooks/useLayout';
import { useNow } from '../../hooks/useNow';
import { can, useProfile } from '../../store/access';
import { busyTables, tableOrders, useOrderStore } from '../../store/orderStore';
import { useTables } from '../../store/settingsStore';
import { colors, shadowLifted, themedStyles } from '../../theme';
import { plural } from '../../utils/format';
import { Segmented } from '../Segmented';
import { TableCard } from '../TableCard';
import { Txt } from '../Txt';

/** Screens 6 / 12: the tables of one room, with a Non-AC | AC switch at the bottom. */
export function TablesView() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isTablet, gutter, maxContent } = useLayout();
  const bills = can(useProfile(), 'billing');
  const orders = useOrderStore((s) => s.orders);
  const savedArea = useOrderStore((s) => s.tableArea);
  const allTables = useTables();
  // A room without tables is not offered.
  const areas = AREAS.filter((a) => allTables.some((t) => t.area === a.id));
  const area = areas.some((a) => a.id === savedArea) ? savedArea : (areas[0]?.id ?? savedArea);
  const setTableArea = useOrderStore((s) => s.setTableArea);
  const now = useNow();

  const busy = useMemo(() => busyTables(orders), [orders]);
  const busyIn = (a: Area) => allTables.filter((t) => t.area === a && busy.has(t.no)).length;
  const tables = allTables.filter((t) => t.area === area);

  // Phone: 2 per row (AC is 2 × 3). Tablet: 3 per row (AC is 3 × 2).
  const cols = isTablet ? 3 : 2;
  const gap = isTablet ? 20 : 16;
  // Size cards from the grid's real width. The window width is only a first guess: a scrollbar
  // (web) or anything else narrowing the list would otherwise push the second card onto its own row.
  const [gridW, setGridW] = useState(0);
  const contentW = gridW || Math.min(width, maxContent) - gutter * 2;
  const cardW = Math.floor((contentW - gap * (cols - 1)) / cols);

  const open = (t: TableDef) => {
    const list = tableOrders(orders, t.no);
    if (list.length === 0 && bills) router.push({ pathname: '/menu', params: { table: String(t.no) } });
    else if (list.length === 1) router.push({ pathname: '/dine/[no]', params: { no: String(list[0].no) } });
    else router.push({ pathname: '/table/[no]', params: { no: String(t.no) } });
  };

  const options = areas.map((a) => ({
    key: a.id,
    label: a.label,
    right: (selected: boolean) => <CountPill n={busyIn(a.id)} selected={selected} />,
  }));

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: gutter, maxWidth: maxContent, paddingBottom: 24 },
        ]}
      >
        <View style={styles.heading}>
          <Txt size={isTablet ? 18 : 16} weight="semibold">
            {AREA_LABEL[area]}
          </Txt>
          <Txt size={13} color={colors.muted}>
            {plural(tables.length, 'table')} · {busyIn(area)} busy
          </Txt>
        </View>
        <View
          style={[styles.grid, { columnGap: gap, rowGap: gap + 16 }]}
          onLayout={(e) => setGridW(Math.floor(e.nativeEvent.layout.width))}
        >
          {tables.map((t) => (
            <TableCard
              key={t.no}
              table={t}
              orders={tableOrders(orders, t.no)}
              now={now}
              width={cardW}
              big={isTablet}
              onPress={() => open(t)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>
        <Segmented
          options={options}
          value={area}
          onChange={setTableArea}
          height={isTablet ? 60 : 56}
          fontSize={isTablet ? 17 : 16}
          style={[styles.switch, { maxWidth: maxContent - gutter * 2 }]}
          accessibilityLabel="Room"
        />
      </View>
    </View>
  );
}

/** How many tables are busy in a room, shown inside the room switch. */
function CountPill({ n, selected }: { n: number; selected: boolean }) {
  return (
    <View style={[styles.pill, selected ? styles.pillOn : n > 0 ? styles.pillBusy : styles.pillIdle]}>
      <Txt size={13} weight="bold" color={selected ? colors.red : n > 0 ? colors.red : colors.faint} tabular>
        {n}
      </Txt>
    </View>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 16,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    // Room for the badges that overhang the first row.
    marginBottom: 26,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  footer: {
    backgroundColor: colors.surface,
    paddingTop: 12,
    alignItems: 'center',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    ...shadowLifted,
  },
  switch: {
    width: '100%',
  },
  pill: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: 7,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillOn: {
    backgroundColor: '#FFFFFF',
  },
  pillBusy: {
    backgroundColor: colors.redTint,
  },
  pillIdle: {
    backgroundColor: colors.trackSoft,
  },
}));
