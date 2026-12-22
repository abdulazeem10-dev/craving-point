import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartBar } from '../components/CartBar';
import { CategoryRail } from '../components/CategoryRail';
import { Icon, orderTypeIcon } from '../components/Icon';
import { ItemCard } from '../components/ItemCard';
import { TextField } from '../components/manage/TextField';
import { Txt } from '../components/Txt';
import { categoriesOf, matchesSearch, type CategoryId, type MenuItem } from '../data/menu';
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
  const scrollRef = useRef<ScrollViewInstance>(null);
  /** Measured heights. Positions are summed from these because web layout events do not report moves. */
  const bodyH = useRef<Partial<Record<CategoryId, number>>>({});
  const lockUntil = useRef(0);
  const headerH = useRef(44);
  const [viewportH, setViewportH] = useState(0);
  const [lastSectionH, setLastSectionH] = useState(0);

  const columns = isTablet ? 2 : 1;
  const sections = useMemo(
    () =>
      categories.map((c) => {
        const items = menu.filter((m) => m.category === c.id);
        return { category: c, rows: chunk(items, columns), count: items.length };
      }),
    [columns, menu, categories],
  );

  const inCartByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) map[l.itemId] = (map[l.itemId] ?? 0) + l.qty;
    return map;
  }, [lines]);

  const topOf = (id: CategoryId) => {
    let y = 0;
    for (const c of categories) {
      if (c.id === id) break;
      y += headerH.current + (bodyH.current[c.id] ?? 0);
    }
    return y;
  };

  const setActiveCat = (id: CategoryId) => {
    if (activeRef.current === id) return;
    activeRef.current = id;
    setActive(id);
  };

  // Straight to the section, no scrolling past everything in between:
  // the rail is used many times per order, so the jump should feel instant.
  const jumpTo = (id: CategoryId) => {
    setActiveCat(id);
    lockUntil.current = Date.now() + 250;
    scrollRef.current?.scrollTo({ y: topOf(id), animated: false });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Date.now() < lockUntil.current || categories.length === 0) return;
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const y = contentOffset.y;
    let current: CategoryId = categories[0].id;
    for (const c of categories) {
      if (topOf(c.id) <= y + 12) current = c.id;
    }
    if (y + layoutMeasurement.height >= contentSize.height - 2 && y > 0) {
      current = categories[categories.length - 1].id;
    }
    setActiveCat(current);
  };

  const closeSearch = () => {
    setSearching(false);
    setSearch('');
  };

  const openItem = useCallback((item: MenuItem) => {
    router.push({ pathname: '/item/[id]', params: { id: item.id, ...targetParams(target) } });
  }, [target]);

  const cartBarSpace = cartCount > 0 ? 84 + insets.bottom : 16 + insets.bottom;
  // Extra room at the end so the last category can scroll up to the top.
  const tailSpacer = Math.max(cartBarSpace, viewportH - lastSectionH - 44);

  const children: React.ReactNode[] = [];
  sections.forEach((s, i) => {
    children.push(
      <View
        key={`h-${s.category.id}`}
        style={styles.sectionHeader}
        onLayout={(e: LayoutChangeEvent) => {
          headerH.current = e.nativeEvent.layout.height;
        }}
      >
        <Txt size={isTablet ? 17 : 15} weight="semibold">
          {s.category.label}
        </Txt>
        <Txt size={12} color={colors.muted}>
          {plural(s.count, 'item')}
        </Txt>
      </View>,
    );
    children.push(
      <View
        key={`s-${s.category.id}`}
        style={styles.sectionBody}
        onLayout={(e: LayoutChangeEvent) => {
          const { height } = e.nativeEvent.layout;
          bodyH.current[s.category.id] = height;
          if (i === sections.length - 1) setLastSectionH(height);
        }}
      >
        {s.rows.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                layout={isTablet ? 'tile' : 'row'}
                inCart={inCartByItem[item.id]}
                list={list}
                soldOut={item.soldOut}
                onPress={openItem}
              />
            ))}
            {row.length < columns ? <View style={{ flex: 1 }} /> : null}
          </View>
        ))}
      </View>,
    );
  });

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
        <Pressable
          onPress={() => (searching ? closeSearch() : setSearching(true))}
          accessibilityRole="button"
          accessibilityLabel={searching ? 'Close search' : 'Search the menu'}
          hitSlop={6}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.redTint }]}
        >
          <Icon name={searching ? 'close' : 'search'} size={22} />
        </Pressable>
      </View>

      {searching ? (
        <TextField
          label="Search the menu"
          hideLabel
          icon="search"
          value={search}
          onChangeText={(t) => {
            setSearch(t);
            scrollRef.current?.scrollTo({ y: 0, animated: false });
          }}
          placeholder="Dish name or quick code"
          autoCorrect={false}
          autoFocus
          style={styles.search}
        />
      ) : null}

      <View style={styles.body}>
        <CategoryRail categories={categories} active={active} onSelect={jumpTo} width={railWidth} isTablet={isTablet} />
        <ScrollView
          ref={scrollRef}
          style={styles.list}
          onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}
          onScroll={onScroll}
          scrollEventThrottle={32}
          stickyHeaderIndices={children.map((_, i) => i).filter((i) => i % 2 === 0)}
          contentContainerStyle={{ paddingHorizontal: isTablet ? 16 : 10 }}
        >
          {children}
          {categories.length === 0 ? (
            <Txt size={14} color={colors.muted} align="center" style={styles.none}>
              {search ? 'No dish matches.' : 'The menu is empty. Add dishes in Menu & prices.'}
            </Txt>
          ) : null}
          <View style={{ height: tailSpacer }} />
        </ScrollView>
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
