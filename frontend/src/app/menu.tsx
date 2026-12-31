import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartBar } from '../components/CartBar';
import { CategoryRail } from '../components/CategoryRail';
import { Icon, orderTypeIcon } from '../components/Icon';
import { ItemCard } from '../components/ItemCard';
import { Segmented } from '../components/Segmented';
import { TextField } from '../components/manage/TextField';
import { Txt } from '../components/Txt';
import { categoriesOf, matchesSearch, type Category, type CategoryId, type MenuItem } from '../data/menu';
import { AREA_LABEL } from '../data/tables';
import { useLayout } from '../hooks/useLayout';
import { targetParams, useOrderTarget } from '../hooks/useOrderTarget';
import { usePriceList } from '../hooks/usePriceList';
import { useMenuItems } from '../store/menuStore';
import {
  ORDER_TYPE_LABEL,
  countLines,
  freeSeat,
  sumLines,
  tableOrders,
  useOrderStore,
  type CartLine,
} from '../store/orderStore';
import { areaOf } from '../store/settingsStore';
import { colors, themedStyles } from '../theme';
import { plural } from '../utils/format';
import { formatPhone } from '../utils/phone';

const NO_LINES: CartLine[] = [];
type MenuRow = { kind: 'header'; category: Category; count: number } | { kind: 'items'; items: MenuItem[] };

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Screens 2 / 7: category rail on the left, all items on the right. Adds to the counter cart or a table's order. */
export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet, railWidth } = useLayout();
  const target = useOrderTarget();
  const list = usePriceList(target);
  const cart = useOrderStore((s) => s.cart);
  const cartType = useOrderStore((s) => s.cartType);
  const cartCustomer = useOrderStore((s) => s.cartCustomer);
  const orders = useOrderStore((s) => s.orders);
  const nextOrderNo = useOrderStore((s) => s.nextOrderNo);
  const allItems = useMenuItems();
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const tableOrder = target.kind === 'order' ? orders.find((o) => o.no === target.no) : undefined;
  const lines = target.kind === 'cart' ? cart : (tableOrder?.lines ?? NO_LINES);
  const cartCount = countLines(lines);
  const cartTotal = sumLines(lines);

  // Title: "Takeaway · New order #18", "Delivery · New order #18", "Table 3 · Order 2 · #21" or "Table 3 · New order".
  let title = ORDER_TYPE_LABEL[cartType];
  let subtitle = `New order #${nextOrderNo}`;
  if (target.kind === 'order' && tableOrder?.table != null) {
    const shared = tableOrders(orders, tableOrder.table).length > 1 || (tableOrder.seat ?? 1) > 1;
    title = `Table ${tableOrder.table}`;
    subtitle = `${AREA_LABEL[areaOf(tableOrder.table)]} · ${shared ? `Order ${tableOrder.seat ?? 1} · ` : ''}#${tableOrder.no}`;
  } else if (target.kind === 'table') {
    const seat = freeSeat(orders, target.table) ?? 1;
    title = `Table ${target.table}`;
    subtitle = `${AREA_LABEL[areaOf(target.table)]} · ${seat > 1 ? `New order ${seat} (shared table)` : 'New order'}`;
  }

  const viewOrder = () => {
    if (target.kind === 'order') router.dismissTo({ pathname: '/dine/[no]', params: { no: String(target.no) } });
    else router.push('/cart');
  };

  // Only dishes sold for this kind of order, starred ones first in their section.
  const kind = target.kind === 'cart' ? cartType : 'dinein';
  const menu = useMemo(
    () =>
      allItems
        .filter((m) => (!m.soldFor || m.soldFor.includes(kind)) && matchesSearch(m, search))
        .sort((a, b) => Number(b.favorite ?? false) - Number(a.favorite ?? false)),
    [allItems, kind, search],
  );
  const categories = useMemo(() => categoriesOf(menu), [menu]);

  const [active, setActive] = useState<CategoryId>('combos');
  const activeRef = useRef(active);
  const listRef = useRef<FlatList<MenuRow>>(null);
  const lockUntil = useRef(0);
  const { fontScale, width } = useWindowDimensions();
  const desktop = (Platform.OS === 'web' && width >= 900) || (isTablet && width >= 1000);
  const tileView = (Platform.OS === 'web' && width >= 900 && view === 'grid') || (isTablet && (!desktop || view === 'grid'));
  const headerHeight = Math.ceil(44 * Math.max(1, fontScale));
  const columns = tileView ? (width >= 1500 ? 4 : width >= 1200 ? 3 : 2) : 1;
  const cardWidth = (width - railWidth - 32 - (columns - 1) * 12) / columns;
  const rowHeight = Math.ceil((tileView ? cardWidth + 108 : 120) * Math.max(1, fontScale));
  const { rows, offsets, headers, categoryOffsets } = useMemo(() => {
    const rows: MenuRow[] = [];
    const offsets: number[] = [];
    const headers: number[] = [];
    const categoryOffsets: Record<string, number> = {};
    const byCategory = new Map<string, MenuItem[]>();
    for (const item of menu) {
      const group = byCategory.get(item.category) ?? [];
      group.push(item);
      byCategory.set(item.category, group);
    }
    let offset = 0;
    for (const category of categories) {
      const items = byCategory.get(category.id) ?? [];
      categoryOffsets[category.id] = offset;
      headers.push(rows.length);
      offsets.push(offset);
      rows.push({ kind: 'header', category, count: items.length });
      offset += headerHeight;
      for (const group of chunk(items, columns)) {
        offsets.push(offset);
        rows.push({ kind: 'items', items: group });
        offset += rowHeight;
      }
    }
    return { rows, offsets, headers, categoryOffsets };
  }, [menu, categories, columns, headerHeight, rowHeight]);

  const inCartByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) map[l.itemId] = (map[l.itemId] ?? 0) + l.qty;
    return map;
  }, [lines]);

  const setActiveCat = (id: CategoryId) => {
    if (activeRef.current === id) return;
    activeRef.current = id;
    setActive(id);
  };
  const jumpTo = (id: CategoryId) => {
    setActiveCat(id);
    lockUntil.current = Date.now() + 250;
    listRef.current?.scrollToOffset({ offset: categoryOffsets[id] ?? 0, animated: false });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Date.now() < lockUntil.current || !headers.length) return;
    const y = e.nativeEvent.contentOffset.y;
    let current = headers[0];
    for (const index of headers) {
      if (offsets[index] <= y + 12) current = index;
      else break;
    }
    const row = rows[current];
    if (row.kind === 'header') setActiveCat(row.category.id);
  };

  const closeSearch = () => {
    setSearching(false);
    setSearch('');
  };

  const openItem = useCallback((item: MenuItem) => {
    router.push({ pathname: '/item/[id]', params: { id: item.id, ...targetParams(target) } });
  }, [target]);

  const cartBarSpace = cartCount > 0 ? 84 + insets.bottom : 16 + insets.bottom;
  // Allow the last category to reach the top of the viewport.
  const [viewportH, setViewportH] = useState(0);
  const lastCategory = categories[categories.length - 1];
  const lastStart = lastCategory ? categoryOffsets[lastCategory.id] ?? 0 : 0;
  const totalHeight = rows.length ? offsets[rows.length - 1] + (rows[rows.length - 1].kind === 'header' ? headerHeight : rowHeight) : 0;
  const tailSpacer = Math.max(cartBarSpace, viewportH - (totalHeight - lastStart));

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={6}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.redTint }]}
        >
          <Icon name="back" size={24} />
        </Pressable>
        <View style={styles.typeIcon}>
          <Icon
            name={target.kind === 'cart' ? orderTypeIcon(cartType) : 'dine-in'}
            size={isTablet ? 22 : 20}
            color={colors.red}
          />
        </View>
        <View style={styles.titles}>
          <Txt size={isTablet ? 19 : 17} weight="semibold" numberOfLines={1}>
            {title}
          </Txt>
          <Txt size={13} color={colors.muted} numberOfLines={1} tabular>
            {subtitle}
          </Txt>
        </View>
        {target.kind === 'cart' && cartType === 'delivery' ? (
          // Phone orders often start with "who and where": the details can be taken before any dish.
          <Pressable
            onPress={() => router.push('/customer')}
            accessibilityRole="button"
            accessibilityLabel={cartCustomer ? 'Edit customer details' : 'Add customer details'}
            style={({ pressed }) => [
              styles.customerPill,
              cartCustomer ? styles.customerPillSet : null,
              pressed && { backgroundColor: cartCustomer ? colors.redTintPressed : colors.redTint },
            ]}
          >
            <Icon name="person" size={16} color={colors.red} strokeWidth={2.2} />
            <Txt size={13} weight="semibold" color={colors.red} numberOfLines={1} style={styles.customerPillText}>
              {cartCustomer ? cartCustomer.name || formatPhone(cartCustomer.phone) : 'Customer'}
            </Txt>
          </Pressable>
        ) : null}
        {!desktop ? <Pressable
          onPress={() => (searching ? closeSearch() : setSearching(true))}
          accessibilityRole="button"
          accessibilityLabel={searching ? 'Close search' : 'Search the menu'}
          hitSlop={6}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.redTint }]}
        >
          <Icon name={searching ? 'close' : 'search'} size={22} />
        </Pressable> : null}
      </View>

      {desktop ? (
        <View style={styles.desktopTools}>
          <TextField label="Search the menu" hideLabel icon="search" value={search} autoCorrect={false}
            placeholder="Search dish name or quick code" style={styles.desktopSearch}
            onChangeText={(t) => { setSearch(t); listRef.current?.scrollToOffset({ offset: 0, animated: false }); }} />
          {search ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" style={styles.back}
            onPress={() => { setSearch(''); listRef.current?.scrollToOffset({ offset: 0, animated: false }); }}>
            <Icon name="close" size={22} />
          </Pressable> : null}
          <Segmented accessibilityLabel="Menu layout" value={view} options={[{ key: 'grid', label: 'Grid' }, { key: 'list', label: 'List' }]}
            style={styles.viewSwitch} onChange={(next) => { setView(next); listRef.current?.scrollToOffset({ offset: 0, animated: false }); }} />
        </View>
      ) : searching ? (
        <TextField
          label="Search the menu"
          hideLabel
          icon="search"
          value={search}
          onChangeText={(t) => {
            setSearch(t);
            listRef.current?.scrollToOffset({ offset: 0, animated: false });
          }}
          placeholder="Dish name or quick code"
          autoCorrect={false}
          autoFocus
          style={styles.search}
        />
      ) : null}

      <View style={styles.body}>
        <CategoryRail categories={categories} active={categories.some(c => c.id === active) ? active : categories[0]?.id ?? active} onSelect={jumpTo} width={railWidth} isTablet={isTablet} />
        <FlatList
          ref={listRef}
          data={rows}
          keyExtractor={(row) => row.kind === 'header' ? 'h-' + row.category.id : 'i-' + row.items[0].id}
          style={styles.list}
          onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}
          onScroll={onScroll}
          scrollEventThrottle={32}
          stickyHeaderIndices={headers}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          getItemLayout={(_, index) => ({ length: rows[index].kind === 'header' ? headerHeight : rowHeight, offset: offsets[index], index })}
          contentContainerStyle={{ paddingHorizontal: isTablet ? 16 : 10 }}
          renderItem={({ item: row }) => row.kind === 'header' ? (
            <View style={[styles.sectionHeader, { height: headerHeight }]}>
              <Txt size={isTablet ? 17 : 15} weight="semibold">{row.category.label}</Txt>
              <Txt size={12} color={colors.muted}>{plural(row.count, 'item')}</Txt>
            </View>
          ) : (
            <View style={{ height: rowHeight, paddingBottom: 10 }}>
              <View style={[styles.row, { flex: 1 }]}>
                {row.items.map((item) => (
                  <ItemCard key={item.id} item={item} layout={tileView ? 'tile' : 'row'}
                    inCart={inCartByItem[item.id]} list={list} soldOut={item.soldOut} onPress={openItem} />
                ))}
                {Array.from({ length: columns - row.items.length }, (_, i) => <View key={`empty-${i}`} style={{ flex: 1 }} />)}
              </View>
            </View>
          )}
          ListEmptyComponent={<Txt size={14} color={colors.muted} align="center" style={styles.none}>
            {search ? 'No dish matches.' : 'The menu is empty. Add dishes in Menu & prices.'}
          </Txt>}
          ListFooterComponent={<View style={{ height: tailSpacer }} />}
        />
      </View>

      <CartBar count={cartCount} total={cartTotal} onPress={viewOrder} bottomInset={insets.bottom} />
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingBottom: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
    paddingLeft: 4,
  },
  customerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    maxWidth: 150,
    paddingHorizontal: 12,
    marginRight: 4,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.red,
    backgroundColor: colors.surface,
  },
  customerPillSet: {
    borderColor: colors.redTint,
    backgroundColor: colors.redTint,
  },
  customerPillText: {
    flexShrink: 1,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  desktopTools: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  desktopSearch: { flex: 1, maxWidth: 560 },
  viewSwitch: { width: 180, marginLeft: 'auto' },
  none: {
    paddingVertical: 48,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
  },
  list: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    backgroundColor: colors.bg,
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 2,
  },
  sectionBody: {
    gap: 10,
    paddingBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
}));
