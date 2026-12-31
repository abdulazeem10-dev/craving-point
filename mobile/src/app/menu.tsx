import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';
import { Fonts } from '../theme';
import { usePos, type MenuTarget } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { CATEGORY_ORDER } from '../pos/data';
import { Screen, Header, FoodMark } from '../pos/ui';
import { CategoryIcon, PlateArt, PosIcon } from '../pos/icons';
import { areaOfTarget } from '../pos/DishModal';
import {
  type Area, findOrderByNo, freeSeat, getMenu, lineQty, money, nextOrderNumber, orderItemCount, orderNoOf, orderSubtotal, orderTableNo, orderTypeKey, orderTypeLabel, tableAreaLabel, variantPrices,
} from '../pos/helpers';

type Theme = ReturnType<typeof usePosTheme>;

function parseTarget(p: { kind?: string; tableNo?: string; orderNo?: string }): MenuTarget {
  if (p.kind === 'order' && p.orderNo) return { kind: 'order', orderNo: Number(p.orderNo) };
  if (p.kind === 'table' && p.tableNo) return { kind: 'table', tableNo: Number(p.tableNo) };
  return { kind: 'cart' };
}

// One dish row, styled like the website's .pos-item-card. Memoized so scrolling or
// tapping a category never re-renders the dishes.
const DishCard = memo(function DishCard({ m, qty, area, C, onOpen, layout = 'row', width }: { m: any; qty: number; area: Area; C: Theme; onOpen: (id: string) => void; layout?: 'row' | 'tile'; width?: number }) {
  const variants = Array.isArray(m.variants) && m.variants.length ? m.variants : [];
  const diets: string[] = variants.length ? [...new Set<string>(variants.map((v: any) => v.diet))] : [m.diet || 'Veg'];
  const allPrices = (variants.length
    ? variants.flatMap((v: any) => { const p = variantPrices(v, area); return [p.half, p.full, p.price]; })
    : [m.prices?.half, m.prices?.full, m.price]
  ).filter((p: any) => p != null).map(Number);
  const minPrice = allPrices.length ? Math.min(...allPrices) : 0;
  const hasMultiple =
    variants.length > 1 ||
    (variants[0] && variants[0].half != null && variants[0].full != null) ||
    (m.prices && m.prices.half != null && m.prices.full != null);

  if (layout === 'tile') {
    return (
      <TouchableOpacity activeOpacity={0.92} onPress={() => onOpen(m.id)} style={[s.tile, { width, backgroundColor: C.card, borderColor: C.border }]}>
        <View style={[s.tileArt, { backgroundColor: C.isDark ? 'rgba(255,255,255,0.06)' : '#f6f6f6' }]}>
          {m.image
            ? <Image source={{ uri: m.image }} style={s.artImg} contentFit="cover" cachePolicy="memory-disk" transition={0} recyclingKey={m.id} />
            : <PlateArt category={m.category} width={(width || 200) * 0.68} height={100} />}
          {qty > 0 && <View style={s.badge}><Text style={{ color: '#fff', fontFamily: Fonts.bold, fontSize: 11 }}>{qty}</Text></View>}
        </View>
        <View style={s.tileBody}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 19, color: C.ink }} numberOfLines={2}>{m.name}</Text>
          <View style={s.marks}>{diets.map((d) => <FoodMark key={d} diet={d} size={15} />)}</View>
          <View style={s.tileFooter}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.red }} numberOfLines={1}>
              {hasMultiple ? <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: C.muted }}>from </Text> : null}{money(minPrice)}
            </Text>
            <View style={[s.add, s.tileAdd, { backgroundColor: C.red, shadowColor: C.red }]}>
              <Text style={{ color: '#fff', fontSize: 22, fontFamily: Fonts.semiBold, lineHeight: 26 }}>+</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity activeOpacity={0.92} onPress={() => onOpen(m.id)} style={[s.card, { backgroundColor: C.card, borderColor: C.border }]}>
      <View style={[s.art, { backgroundColor: C.isDark ? 'rgba(255,255,255,0.06)' : '#faf9f7' }]}>
        {m.image
          ? <Image source={{ uri: m.image }} style={s.artImg} contentFit="cover" cachePolicy="memory-disk" transition={0} recyclingKey={m.id} />
          : <PlateArt category={m.category} width={68} height={50} />}
        {qty > 0 && (
          <View style={s.badge}>
            <Text style={{ color: '#fff', fontFamily: Fonts.bold, fontSize: 11 }}>{qty}</Text>
          </View>
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 17.5, color: C.ink }} numberOfLines={2}>{m.name}</Text>
        <View style={s.marks}>{diets.map((d) => <FoodMark key={d} diet={d} size={15} />)}</View>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: C.isDark ? C.ink : '#44403c' }}>
          {hasMultiple ? <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: C.muted }}>from </Text> : null}{money(minPrice)}
        </Text>
      </View>
      <View style={[s.add, { backgroundColor: C.red, shadowColor: C.red }]}>
        <Text style={{ color: '#fff', fontSize: 22, fontFamily: Fonts.semiBold, lineHeight: 26 }}>+</Text>
      </View>
    </TouchableOpacity>
  );
});

// All sections. Only re-renders when the menu, the quantities or the theme change.
const MenuSections = memo(function MenuSections({ cats, items, qtyById, area, C, onOpen, onSectionLayout, grid, cardWidth }: {
  cats: string[]; items: any[]; qtyById: Record<string, number>; area: Area; C: Theme;
  onOpen: (id: string) => void; onSectionLayout: (c: string, y: number) => void;
  grid: boolean; cardWidth: number;
}) {
  return (
    <>
      {cats.map((c) => {
        const sec = items.filter((m: any) => m.category === c);
        return (
          <View key={c} onLayout={(e) => onSectionLayout(c, e.nativeEvent.layout.y)}>
            <View style={s.secHead}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{c}</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted }}>{sec.length} {sec.length === 1 ? 'item' : 'items'}</Text>
            </View>
            <View style={grid ? s.gridRow : undefined}>
              {sec.map((m: any) => <DishCard key={m.id} m={m} qty={qtyById[m.id] || 0} area={area} C={C} onOpen={onOpen} layout={grid ? 'tile' : 'row'} width={grid ? cardWidth : undefined} />)}
            </View>
          </View>
        );
      })}
    </>
  );
});

// Left category rail, styled like the website's .pos-cat-rail / .pos-cat-btn.
const CategoryRail = memo(function CategoryRail({ cats, active, C, onPick, width }: { cats: string[]; active: string; C: Theme; onPick: (c: string) => void; width: number }) {
  return (
    <ScrollView style={[s.rail, { width, backgroundColor: C.card, borderRightColor: C.border }]} showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: 8, paddingBottom: 100, paddingHorizontal: 4 }}>
      {cats.map((c) => {
        const on = active === c;
        const color = on ? C.red : C.isDark ? C.muted : '#57534e';
        return (
          <TouchableOpacity key={c} onPress={() => onPick(c)} activeOpacity={0.9}
            style={[s.catBtn, { borderLeftColor: on ? C.red : 'transparent', backgroundColor: on ? (C.isDark ? 'rgba(230,57,70,0.15)' : C.redSoft) : 'transparent' }]}>
            <CategoryIcon category={c} color={color} size={width >= 100 ? 28 : 24} />
            <Text style={[s.catLabel, { color, fontSize: width >= 100 ? 13 : 11 }]} numberOfLines={2}>{c}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
});

export default function MenuScreen() {
  const C = usePosTheme();
  const { width: screenWidth } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string; tableNo?: string; orderNo?: string }>();
  const target = useMemo(() => parseTarget(params), [params.kind, params.tableNo, params.orderNo]);
  const { data, cart, cartType, openDish } = usePos(useShallow((st) => ({ data: st.data, cart: st.cart, cartType: st.cartType, openDish: st.openDish })));

  // memoized: getMenu() builds a new array, which would re-render every dish card on each scroll step
  const items = useMemo(() => getMenu(data), [data.menu]);
  const cats = useMemo(
    () => [...new Set([...CATEGORY_ORDER, ...items.map((m: any) => m.category).filter(Boolean)])].filter((c) => items.some((m: any) => m.category === c)),
    [items]
  );
  const grid = screenWidth >= 900;
  const columns = screenWidth >= 1500 ? 4 : screenWidth >= 1200 ? 3 : 2;
  const railWidth = grid ? 124 : 78;
  const cardWidth = Math.floor((Math.min(screenWidth, 820) - railWidth - 24 - (columns - 1) * 12) / columns);
  // Active category is local to this screen: changing it only re-renders the rail.
  const [activeState, setActive] = useState('');
  const active = cats.includes(activeState) ? activeState : cats[0];

  let title = 'Menu';
  let subtitle = '';
  let showCustomerBtn = false;
  let lines: any[] = [];
  if (target.kind === 'order') {
    const o = findOrderByNo(data, target.orderNo);
    const tNo = o ? orderTableNo(o) : 1;
    if (o && orderTypeKey(o) !== 'dinein') {
      title = orderTypeLabel(o);
      subtitle = `Order #${orderNoOf(o)}`;
    } else {
      title = `Table ${tNo}`;
      subtitle = `${tableAreaLabel(data, tNo)} · Order ${o?.seat || 1} · #${o ? orderNoOf(o) : target.orderNo}`;
    }
    lines = o?.items || [];
  } else if (target.kind === 'table') {
    const seat = freeSeat(data, target.tableNo) || 1;
    title = `Table ${target.tableNo}`;
    subtitle = `${tableAreaLabel(data, target.tableNo)} · New order${seat > 1 ? ` · Order ${seat}` : ''}`;
  } else {
    const no = nextOrderNumber(data);
    title = cartType === 'delivery' ? 'Delivery' : 'Takeaway';
    subtitle = `New order #${no}`;
    showCustomerBtn = cartType === 'delivery';
    lines = cart;
  }
  const cartCount = orderItemCount(lines);
  const cartTotal = orderSubtotal(lines);
  const area = areaOfTarget(data, target);

  const qtyKey = lines.map((l) => `${l.menuItemId}:${lineQty(l)}`).join('|');
  const qtyById = useMemo(() => {
    const q: Record<string, number> = {};
    for (const l of lines) q[l.menuItemId] = (q[l.menuItemId] || 0) + lineQty(l);
    return q;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qtyKey]);

  // Opens instantly: the first categories are drawn straight away, the rest once the screen has slid in.
  const navigation = useNavigation();
  const [full, setFull] = useState(false);
  useEffect(() => {
    const done = () => setFull(true);
    const unsub = navigation.addListener('transitionEnd' as any, done);
    const t = setTimeout(done, 450);
    return () => { unsub(); clearTimeout(t); };
  }, [navigation]);
  const shownCats = useMemo(() => (full ? cats : cats.slice(0, 2)), [full, cats]);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Record<string, number>>({});
  const jumping = useRef(false);
  const activeRef = useRef(active);
  const targetRef = useRef(target);
  // Keep the latest values for scroll/tap handlers without writing refs during render.
  useLayoutEffect(() => {
    activeRef.current = active;
    targetRef.current = target;
  }, [active, target]);
  const onOpen = useCallback((id: string) => openDish({ itemId: id, target: targetRef.current }), [openDish]);
  const onSectionLayout = useCallback((c: string, y: number) => { offsets.current[c] = y; }, []);

  const pickCat = useCallback((c: string) => {
    setActive(c);
    setFull(true);
    jumping.current = true;
    const go = () => scrollRef.current?.scrollTo({ y: offsets.current[c] ?? 0, animated: false });
    if (offsets.current[c] != null) go();
    else setTimeout(go, 60); // that category is still being drawn
    setTimeout(() => (jumping.current = false), 260);
  }, []);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (jumping.current) return;
    const y = e.nativeEvent.contentOffset.y + 40;
    let current = cats[0];
    for (const c of cats) if ((offsets.current[c] ?? 0) <= y) current = c;
    if (current && current !== activeRef.current) setActive(current);
  }, [cats]);

  const viewOrder = () => {
    if (target.kind === 'order') router.dismissTo({ pathname: '/dine/[orderNo]', params: { orderNo: String(target.orderNo) } });
    else router.push('/cart');
  };

  return (
    <Screen>
      <Header
        title={title}
        subtitle={subtitle}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {showCustomerBtn && (
              <TouchableOpacity activeOpacity={0.9} onPress={() => router.push('/customer')} style={[s.pill, { backgroundColor: C.redSoft, borderColor: C.red }]}>
                <PosIcon name="user" color={C.red} size={15} />
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12.5, color: C.red }}>Customer</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity activeOpacity={0.9} onPress={() => router.dismissTo('/')} style={[s.homeBtn, { backgroundColor: C.card, borderColor: C.border }]} accessibilityLabel="Home">
              <PosIcon name="home" color={C.ink} size={19} />
            </TouchableOpacity>
          </View>
        }
      />

      <View style={{ flex: 1, flexDirection: 'row' }}>
        <CategoryRail cats={cats} active={active} C={C} onPick={pickCat} width={railWidth} />

        <ScrollView ref={scrollRef} style={{ flex: 1 }} onScroll={onScroll} scrollEventThrottle={48}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: cartCount > 0 ? 100 : 24 }}>
          <MenuSections cats={shownCats} items={items} qtyById={qtyById} area={area} C={C} onOpen={onOpen} onSectionLayout={onSectionLayout} grid={grid} cardWidth={cardWidth} />
        </ScrollView>
      </View>

      {cartCount > 0 && (
        <View style={s.barWrap}>
          <TouchableOpacity activeOpacity={0.92} onPress={viewOrder} style={[s.bar, { backgroundColor: C.red }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={s.barCount}><PosIcon name="cart" color="#fff" size={17} /></View>
              <View>
                <Text style={{ color: 'rgba(255,255,255,0.85)', fontFamily: Fonts.regular, fontSize: 11 }}>{cartCount} {cartCount === 1 ? 'item' : 'items'}</Text>
                <Text style={{ color: '#fff', fontFamily: Fonts.bold, fontSize: 16 }}>{money(cartTotal)}</Text>
              </View>
            </View>
            <Text style={{ color: '#fff', fontFamily: Fonts.bold, fontSize: 14 }}>View order ›</Text>
          </TouchableOpacity>
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  homeBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rail: { width: 78, flexGrow: 0, borderRightWidth: 1 },
  catBtn: { minHeight: 76, marginHorizontal: 5, borderRadius: 14, borderLeftWidth: 3, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 4 },
  catLabel: { fontFamily: Fonts.semiBold, lineHeight: 15, textAlign: 'center' },
  secHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10 },
  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', marginBottom: 12 },
  tileArt: { width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tileBody: { minHeight: 96, padding: 11, gap: 5 },
  tileFooter: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tileAdd: { width: 36, height: 36, borderRadius: 18 },
  art: { width: 78, height: 62, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  artImg: { width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 4, left: 4, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: '#1c1917', alignItems: 'center', justifyContent: 'center' },
  marks: { flexDirection: 'row', alignItems: 'center', gap: 5, marginVertical: 4 },
  add: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  barWrap: { position: 'absolute', left: 12, right: 12, bottom: 14 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, elevation: 8 },
  barCount: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
});
