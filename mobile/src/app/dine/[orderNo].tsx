import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import {
  findOrderByNo, formatClock, formatElapsed, freeSeat, lineDisplayName, lineQty, lineSubLabel, lineTotal, money,
  orderItemCount, orderNoOf, orderSubtotal, orderTableNo, orderTypeKey, orderTypeLabel, recalcOrderTotals, tableAreaLabel, tableAreaOf, tableOrders,
} from '../../pos/helpers';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, FoodMark } from '../../pos/ui';
import { SwipeHandle } from '../../pos/SwipeHandle';
import { confirmCancelOrder, goHome } from '../../pos/orderActions';
import { PosIcon } from '../../pos/icons';
import { useShallow } from 'zustand/react/shallow';

export default function DineOrder() {
  const router = useRouter();
  const { orderNo } = useLocalSearchParams<{ orderNo: string }>();
  const C = usePosTheme();
  const { data } = usePos(useShallow((st) => ({ data: st.data })));
  const [, setTick] = useState(0);
  const o = findOrderByNo(data, orderNo);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  // order was removed (cancelled / emptied): same fallback as the website
  useEffect(() => {
    if (!o) router.replace('/orders?tab=dinein' as any);
  }, [!!o]);

  if (!o) return <Screen><View /></Screen>;

  const no = orderNoOf(o);
  const tk = orderTypeKey(o); // takeaway / delivery orders open here too, from Resume
  const dine = tk === 'dinein';
  const tNo = orderTableNo(o);
  const seat = Number(o.seat) || 1;
  const shared = dine ? tableOrders(data, tNo) : [];
  const nextSeat = dine ? freeSeat(data, tNo) : null;
  const lines: any[] = o.items || [];
  const total = orderSubtotal(lines);
  const count = orderItemCount(lines);
  const areaKey = tableAreaOf(data, tNo);
  const go = (p: string) => router.push(p as any);

  const toHub = () => router.dismissTo({ pathname: '/orders', params: { tab: tk } });
  const back = () =>
    !dine ? toHub() : router.canGoBack() ? router.back() : router.replace(`/orders?tab=dinein&area=${areaKey}` as any);

  const changeQty = (idx: number, delta: number) =>
    usePos.getState().commit((d) => {
      const cur = findOrderByNo(d, no);
      const line = cur?.items?.[idx];
      if (!cur || !line) return;
      const next = Math.min(99, lineQty(line) + delta);
      if (next <= 0) cur.items.splice(idx, 1);
      else {
        line.quantity = next;
        line.qty = next;
      }
      recalcOrderTotals(cur);
    });

  const cancel = () =>
    confirmCancelOrder(no, () => {
      if (!dine) return toHub();
      const rem = tableOrders(usePos.getState().data, tNo);
      if (rem.length >= 2) router.replace(`/table/${tNo}` as any);
      else if (rem.length === 1) router.replace(`/dine/${orderNoOf(rem[0])}` as any);
      else router.replace(`/orders?tab=dinein&area=${areaKey}` as any);
    });

  const stepBtn = (kind: 'bin' | 'plus' | 'minus') => ({
    backgroundColor: kind === 'plus' ? C.red : kind === 'bin' ? C.redSoft : C.card,
    borderColor: kind === 'plus' ? C.red : kind === 'bin' ? '#f5b8b8' : C.border,
  });

  return (
    <Screen>
      <Header
        title={orderTypeLabel(o)}
        subtitle={`${dine ? `${tableAreaLabel(data, tNo)} · ` : ''}${formatElapsed(o.createdAt)} · ${formatClock(o.createdAt)}`}
        onBack={back}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {shared.length >= 2 ? (
              <TouchableOpacity onPress={() => go(`/table/${tNo}`)} style={[s.pill, { backgroundColor: C.redSoft }]}>
                <Text style={[s.pillText, { color: C.red }]}>All orders</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity onPress={() => goHome(router)} style={[s.homeBtn, { backgroundColor: C.card, borderColor: C.border }]} accessibilityLabel="Home">
              <Text style={{ fontSize: 20, color: C.ink }}>⌂</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {lines.length ? (
          <View>
            <Card style={{ padding: 16 }}>
              <View style={[s.orderHead, { borderBottomColor: C.border }]}>
                <View>
                  <Text style={[s.tableTitle, { color: C.ink }]}>{dine ? `Table ${tNo}` : `Order #${no}`}</Text>
                  <Text style={[s.tableSub, { color: C.muted }]}>{dine ? `Order ${seat} · #${no}` : o.customer || orderTypeLabel(o)}</Text>
                </View>
                <SwipeHandle
                  variant="bar"
                  label={`Check out · ${money(total)}`}
                  onCommit={() => {
                    go(`/bill/${no}`);
                    return true;
                  }}
                />
              </View>
              <Text style={[s.swipeHint, { color: C.muted }]}>Swipe the cart icon to the left to check out.</Text>
              {lines.map((l, idx) => {
                const q = lineQty(l);
                const mark = l.diet === 'Veg' ? 'Veg' : l.diet === 'Egg' ? 'Egg' : 'Non-Veg';
                return (
                  <View key={idx} style={[s.line, idx < lines.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.border }]}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={s.lineTitleRow}>
                        <FoodMark diet={mark} />
                        <Text style={[s.lineTitle, { color: C.ink }]} numberOfLines={2}>{lineDisplayName(l)}</Text>
                      </View>
                      <Text style={[s.lineSub, { color: C.muted }]} numberOfLines={1}>{lineSubLabel(l)}</Text>
                    </View>
                    <View style={s.stepper}>
                      <TouchableOpacity onPress={() => changeQty(idx, -1)} style={[s.stepBtn, stepBtn(q === 1 ? 'bin' : 'minus')]} accessibilityRole="button" accessibilityLabel={q === 1 ? 'Remove item' : 'Decrease quantity'}>
                        {q === 1 ? <PosIcon name="trash" color={C.red} size={16} /> : <Text style={{ fontSize: 18, color: C.ink, fontFamily: Fonts.bold }}>−</Text>}
                      </TouchableOpacity>
                      <Text style={[s.stepVal, { color: C.ink }]}>{q}</Text>
                      <TouchableOpacity onPress={() => changeQty(idx, 1)} style={[s.stepBtn, stepBtn('plus')]} accessibilityRole="button" accessibilityLabel="Increase quantity">
                        <Text style={{ fontSize: 18, color: '#fff', fontFamily: Fonts.bold }}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[s.lineAmt, { color: C.ink }]}>{money(lineTotal(l))}</Text>
                  </View>
                );
              })}
            </Card>
            <View style={{ marginHorizontal: 24, marginTop: -6 }}>
              <TouchableOpacity onPress={cancel} activeOpacity={0.9} style={[s.hangingCancel, { backgroundColor: C.red }]}>
                <Text style={s.hangingCancelText}>Cancel order</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink, marginBottom: 4 }}>No dishes on this order</Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, marginBottom: 16, textAlign: 'center' }}>
              Add dishes, or cancel the order{dine ? ' to free this seat' : ''}.
            </Text>
            <View style={{ alignSelf: 'stretch', gap: 8 }}>
              <PrimaryButton label="Add dishes" onPress={() => go(`/menu?kind=order&orderNo=${no}`)} />
              <SecondaryButton label="Cancel order" onPress={cancel} />
            </View>
          </Card>
        )}
      </ScrollView>

      <View style={[s.footer, { backgroundColor: C.card, borderTopColor: C.border }]}>
        {lines.length ? <SecondaryButton label="+ Add more" onPress={() => go(`/menu?kind=order&orderNo=${no}`)} /> : null}
        <View style={s.totalRow}>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted }}>
            Total · {count} {count === 1 ? 'item' : 'items'}
          </Text>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 22, color: C.ink }}>{money(total)}</Text>
        </View>
        {nextSeat ? (
          <SecondaryButton label={`Share table · add Order ${nextSeat}`} danger onPress={() => go(`/menu?kind=table&tableNo=${tNo}`)} />
        ) : null}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  homeBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 36, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: '#f5b8b8', alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: Fonts.bold, fontSize: 12 },
  orderHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 10, borderBottomWidth: 1 },
  tableTitle: { fontFamily: Fonts.bold, fontSize: 20 },
  tableSub: { fontFamily: Fonts.regular, fontSize: 12 },
  swipeHint: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 8, marginBottom: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  lineTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lineTitle: { fontFamily: Fonts.semiBold, fontSize: 14, flexShrink: 1 },
  lineSub: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepVal: { minWidth: 22, textAlign: 'center', fontFamily: Fonts.bold, fontSize: 15 },
  lineAmt: { minWidth: 54, textAlign: 'right', fontFamily: Fonts.bold, fontSize: 14 },
  hangingCancel: { minHeight: 46, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  hangingCancelText: { color: '#fff', fontFamily: Fonts.bold, fontSize: 14 },
  footer: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
