import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { MAX_ORDERS_PER_TABLE, formatPhone } from '../pos/data';
import {
  activeOrdersOfType, busyTablesCount, tablesOf, clearPayFlags, findOrderByNo, formatClock, formatElapsed, isOrderPaid, money,
  orderItemCount, orderNoOf, tableOrders, type Area, type TypeKey,
} from '../pos/helpers';
import { Screen, PrimaryButton, SecondaryButton } from '../pos/ui';
import { SwipeHandle } from '../pos/SwipeHandle';
import { goHome } from '../pos/orderActions';
import { choiceDialog } from '../pos/AppDialog';
import { useShallow } from 'zustand/react/shallow';

const TABS: { key: TypeKey; label: string }[] = [
  { key: 'dinein', label: 'Dine In' },
  { key: 'takeaway', label: 'Take Away' },
  { key: 'delivery', label: 'Delivery' },
];

export default function OrdersHub() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; area?: string }>();
  const C = usePosTheme();
  const { data, showToast } = usePos(useShallow((st) => ({ data: st.data, showToast: st.showToast })));
  const [tab, setTab] = useState<TypeKey>((params.tab as TypeKey) || 'dinein');
  const [area, setArea] = useState<Area>(params.area === 'ac' ? 'ac' : 'non-ac');
  const [, setTick] = useState(0);

  useEffect(() => {
    if (params.tab === 'dinein' || params.tab === 'takeaway' || params.tab === 'delivery') setTab(params.tab);
    if (params.area === 'ac' || params.area === 'non-ac') setArea(params.area);
  }, [params.tab, params.area]);

  // keeps "12 min" labels fresh, like the website's 60s timer
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const go = (p: string) => router.push(p as any);
  const counts = {
    dinein: busyTablesCount(data),
    takeaway: activeOrdersOfType(data, 'takeaway').length,
    delivery: activeOrdersOfType(data, 'delivery').length,
  };
  const tabBg = C.isDark ? '#262626' : '#f5f4f2';

  const startNewOrder = () => {
    const pos = usePos.getState();
    pos.clearCart();
    pos.setCartType(tab === 'delivery' ? 'delivery' : 'takeaway');
    go('/menu?kind=cart');
  };

  const tapTable = (no: number) => {
    const orders = tableOrders(data, no);
    if (!orders.length) go(`/menu?kind=table&tableNo=${no}`);
    else if (orders.length === 1) go(`/dine/${orderNoOf(orders[0])}`);
    else go(`/table/${no}`);
  };

  // P / NP chip: only records the payment. The order stays here until it is swiped away.
  const togglePaid = (no: number) =>
    usePos.getState().commit((d) => {
      const o = findOrderByNo(d, no);
      if (!o) return;
      const next = !isOrderPaid(o);
      o.paid = next;
      o.payment = next ? 'Paid' : 'Pending';
      o.amountPaid = next ? Number(o.total || 0) : 0;
      if (next) {
        o.paidOpen = true;
        delete o.payLater; // paid now, so it leaves the Not paid list
      } else delete o.paidOpen;
    });

  const completeOrder = async (no: number): Promise<boolean> => {
    const isDeliv = tab === 'delivery';
    const o = findOrderByNo(usePos.getState().data, no);
    if (!o) return false;
    const close = (paidNow: boolean) =>
      usePos.getState().commit((d) => {
        const cur = findOrderByNo(d, no);
        if (!cur) return;
        if (paidNow) {
          cur.paid = true;
          cur.payment = 'Paid';
          cur.amountPaid = Number(cur.total || 0);
        }
        const unpaid = !isOrderPaid(cur);
        clearPayFlags(cur);
        if (unpaid) cur.unpaidClosed = true; // shows under Not paid on Home until collected
        cur.posStatus = 'closed';
        cur.status = isDeliv ? 'Delivered' : 'Served';
        cur.closedAt = new Date().toISOString();
      });
    if (!isOrderPaid(o)) {
      const choice = await choiceDialog({
        title: `Order #${no} is not paid`,
        body: `${money(o.total)} is still due. Take the payment now, or close it as not paid and collect it later from Not paid on the Home screen.`,
        confirmLabel: `Paid · close order`,
        altLabel: 'Close as not paid',
        cancelLabel: 'Not yet',
      });
      if (choice === 'cancel') return false;
      await close(choice === 'confirm');
      showToast(choice === 'confirm' ? `Order #${no} paid and closed` : `Order #${no} moved to Not paid`);
      return true;
    }
    await close(false);
    showToast(`Order #${no} ${isDeliv ? 'delivered' : 'handed over'}`);
    return true;
  };

  const tabsBar = (
    <View style={[s.tabs, { backgroundColor: C.card, borderBottomColor: C.border }]}>
      <TouchableOpacity onPress={() => goHome(router)} style={[s.homeBtn, { backgroundColor: C.isDark ? '#262626' : '#fff', borderColor: C.border }]} accessibilityLabel="Home">
        <Text style={{ fontSize: 20, color: C.ink }}>⌂</Text>
      </TouchableOpacity>
      {TABS.map((t) => {
        const active = tab === t.key;
        return (
          <TouchableOpacity key={t.key} onPress={() => setTab(t.key)} activeOpacity={0.9}
            style={[s.tab, { backgroundColor: active ? C.red : tabBg }]}>
            <Text style={[s.tabTitle, { color: active ? '#fff' : C.ink }]}>{t.label}</Text>
            <Text style={[s.tabSub, { color: active ? 'rgba(255,255,255,0.88)' : C.muted }]}>{counts[t.key]} active</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  if (tab === 'dinein') {
    const areaTables = tablesOf(data).filter((t) => t.area === area);
    const areaBusy = busyTablesCount(data, area);
    return (
      <Screen>
        {tabsBar}
        <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
          <View style={s.areaHeader}>
            <Text style={[s.areaTitle, { color: C.ink }]}>{area === 'non-ac' ? 'Non-AC' : 'AC'}</Text>
            <Text style={[s.areaSub, { color: C.muted }]}>{areaTables.length} tables · {areaBusy} busy</Text>
          </View>
          <View style={s.grid}>
            {areaTables.map((t) => {
              const orders = tableOrders(data, t.no);
              if (!orders.length) {
                return (
                  <TouchableOpacity key={t.no} activeOpacity={0.9} onPress={() => tapTable(t.no)}
                    style={[s.table, { borderStyle: 'dashed', borderWidth: 1.5, borderColor: C.isDark ? '#3a3a3a' : '#d6d3d1', backgroundColor: C.isDark ? '#141414' : '#fafaf9' }]}>
                    <View>
                      <Text style={[s.kicker, { color: C.muted }]}>TABLE</Text>
                      <Text style={[s.tableNo, { color: C.isDark ? '#d6d3d1' : '#57534e' }]}>{t.no}</Text>
                    </View>
                    <Text style={[s.freeLabel, { color: C.muted }]}>+ Free</Text>
                  </TouchableOpacity>
                );
              }
              const total = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
              const items = orders.reduce((sum, o) => sum + orderItemCount(o.items), 0);
              const oldest = orders.reduce((m, o) => Math.min(m, new Date(o.createdAt || Date.now()).getTime()), Infinity);
              return (
                <TouchableOpacity key={t.no} activeOpacity={0.9} onPress={() => tapTable(t.no)}
                  style={[s.table, { borderWidth: 2, borderColor: C.red, backgroundColor: C.card }]}>
                  <View style={s.tableTop}>
                    <View>
                      <Text style={[s.kicker, { color: C.muted }]}>TABLE</Text>
                      <Text style={[s.tableNo, { color: C.ink }]}>{t.no}</Text>
                    </View>
                    <View style={[s.badge, { backgroundColor: C.red }]}>
                      <Text style={s.badgeNum}>{orders.length}</Text>
                      <Text style={s.badgeLabel}>{orders.length >= MAX_ORDERS_PER_TABLE ? 'FULL' : 'ORDERS'}</Text>
                    </View>
                  </View>
                  <View>
                    <Text style={[s.meta1, { color: C.ink }]}>{money(total)}</Text>
                    <Text style={[s.meta2, { color: C.muted }]}>{items} {items === 1 ? 'item' : 'items'} · {formatElapsed(oldest)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
        <View style={s.areaSwitchWrap}>
          <View style={[s.areaSwitch, { backgroundColor: C.card, borderColor: C.border }]}>
            {(['non-ac', 'ac'] as Area[]).map((a) => {
              const active = area === a;
              return (
                <TouchableOpacity key={a} onPress={() => setArea(a)} activeOpacity={0.9}
                  style={[s.areaBtn, { backgroundColor: active ? C.red : 'transparent' }]}>
                  <Text style={[s.areaBtnText, { color: active ? '#fff' : C.ink }]}>{a === 'non-ac' ? 'Non-AC' : 'AC'}</Text>
                  <View style={[s.areaPill, { backgroundColor: active ? '#fff' : C.isDark ? '#2d2d2d' : '#f3f1ee' }]}>
                    <Text style={[s.areaPillText, { color: active ? C.red : C.ink }]}>{busyTablesCount(data, a)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Screen>
    );
  }

  const isDeliv = tab === 'delivery';
  const list = activeOrdersOfType(data, tab);
  return (
    <Screen>
      {tabsBar}
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <Text style={[s.hint, { color: C.muted }]}>
          Tap an order to see its dishes. Drag the cart left when it is {isDeliv ? 'delivered' : 'handed over'}.
        </Text>
        {list.length ? (
          list.map((o) => {
            const no = orderNoOf(o);
            const count = orderItemCount(o.items);
            const paid = isOrderPaid(o);
            const hasCustomer = Boolean(o.customerPhone || o.customer || o.address);
            return (
              <View key={no} style={[s.row, { backgroundColor: C.card, borderColor: C.border }]}>
                <TouchableOpacity style={{ flex: 1, minWidth: 0 }} activeOpacity={0.9} onPress={() => usePos.getState().openOrderPopup(no)}>
                  <View style={s.rowTop}>
                    <Text style={[s.rowNo, { color: C.ink }]}>#{no}</Text>
                    <Text style={[s.rowSummary, { color: C.ink }]} numberOfLines={1}>{count} {count === 1 ? 'item' : 'items'} · {money(o.total)}</Text>
                  </View>
                  {isDeliv ? (
                    hasCustomer ? (
                      <>
                        <Text style={[s.rowMeta, { color: C.muted }]} numberOfLines={1}>
                          {o.customer || 'Customer'}{o.customerPhone ? ' · ' + formatPhone(o.customerPhone) : ''}
                        </Text>
                        {o.address ? <Text style={[s.rowMeta, { color: C.muted }]} numberOfLines={1}>{o.address}</Text> : null}
                      </>
                    ) : (
                      <Text style={[s.rowMeta, { color: C.red }]}>Missing customer details</Text>
                    )
                  ) : null}
                  <Text style={[s.rowMeta, { color: C.muted }]} numberOfLines={1}>{formatClock(o.createdAt)} · {formatElapsed(o.createdAt)}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => togglePaid(no)} activeOpacity={0.9}
                  style={[s.chip, paid ? { backgroundColor: C.green } : { backgroundColor: C.isDark ? '#262626' : '#fff', borderWidth: 1.5, borderColor: '#f5b8b8' }]}>
                  <Text style={[s.chipText, { color: paid ? '#fff' : C.red }]}>{paid ? 'P' : 'NP'}</Text>
                </TouchableOpacity>
                <SwipeHandle label={isDeliv ? 'Delivered' : 'Complete order'} onCommit={() => completeOrder(no)} />
              </View>
            );
          })
        ) : (
          <View style={{ alignItems: 'center', padding: 28 }}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>No {isDeliv ? 'deliveries' : 'takeaway orders'} waiting</Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted, marginTop: 2 }}>Tap + New order below to start one.</Text>
          </View>
        )}
      </ScrollView>
      <View style={[s.footer, { backgroundColor: C.card, borderTopColor: C.border }]}>
        <SecondaryButton label="Closed orders" onPress={() => go('/closed')} style={{ flex: 1 }} />
        <PrimaryButton label="+ New order" onPress={startNewOrder} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  homeBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, minHeight: 44, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  tabTitle: { fontFamily: Fonts.bold, fontSize: 12.5, lineHeight: 16 },
  tabSub: { fontFamily: Fonts.regular, fontSize: 10.5, lineHeight: 14 },
  areaHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  areaTitle: { fontFamily: Fonts.bold, fontSize: 15 },
  areaSub: { fontFamily: Fonts.regular, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingTop: 6 },
  table: { width: '47.8%', minHeight: 154, borderRadius: 18, padding: 14, justifyContent: 'space-between' },
  tableTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  kicker: { fontFamily: Fonts.bold, fontSize: 10, letterSpacing: 0.8 },
  tableNo: { fontFamily: Fonts.bold, fontSize: 28, lineHeight: 32, marginTop: 2 },
  badge: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center' },
  badgeNum: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 26, color: '#fff' },
  badgeLabel: { fontFamily: Fonts.bold, fontSize: 8.5, letterSpacing: 0.5, color: '#fff', marginTop: 1 },
  meta1: { fontFamily: Fonts.bold, fontSize: 16 },
  meta2: { fontFamily: Fonts.regular, fontSize: 11.5 },
  freeLabel: { fontFamily: Fonts.semiBold, fontSize: 13 },
  areaSwitchWrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  areaSwitch: { flexDirection: 'row', borderWidth: 1, borderRadius: 20, padding: 6, gap: 6 },
  areaBtn: { flex: 1, minHeight: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  areaBtnText: { fontFamily: Fonts.bold, fontSize: 14 },
  areaPill: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center' },
  areaPillText: { fontFamily: Fonts.bold, fontSize: 12 },
  hint: { fontFamily: Fonts.regular, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowNo: { fontFamily: Fonts.bold, fontSize: 16 },
  rowSummary: { fontFamily: Fonts.bold, fontSize: 13.5, flexShrink: 1 },
  rowMeta: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 2 },
  chip: { minWidth: 48, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: Fonts.bold, fontSize: 13 },
  footer: { flexDirection: 'row', gap: 10, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
});
