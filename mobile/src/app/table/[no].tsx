import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { MAX_ORDERS_PER_TABLE } from '../../pos/data';
import {
  formatElapsed, freeSeat, money, orderItemCount, orderLinesSummary, orderNoOf, tableAreaLabel, tableOrders,
} from '../../pos/helpers';
import { Screen, Header, SecondaryButton } from '../../pos/ui';
import { goHome } from '../../pos/orderActions';
import { useShallow } from 'zustand/react/shallow';

export default function SharedTable() {
  const router = useRouter();
  const { no } = useLocalSearchParams<{ no: string }>();
  const tNo = Number(no);
  const C = usePosTheme();
  const { data } = usePos(useShallow((st) => ({ data: st.data })));
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const orders = tableOrders(data, tNo);
  const total = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const nextSeat = freeSeat(data, tNo);
  const area = tableAreaLabel(data, tNo);

  const back = () =>
    router.canGoBack() ? router.back() : router.replace(`/orders?tab=dinein&area=${area === 'AC' ? 'ac' : 'non-ac'}` as any);

  return (
    <Screen>
      <Header
        title={`Table ${tNo}`}
        subtitle={`${area} · ${orders.length} orders · ${money(total)}`}
        onBack={back}
        right={
          <TouchableOpacity onPress={() => goHome(router)} style={[s.homeBtn, { backgroundColor: C.card, borderColor: C.border }]} accessibilityLabel="Home">
            <Text style={{ fontSize: 20, color: C.ink }}>⌂</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {orders.map((o) => {
          const orderNo = orderNoOf(o);
          const seat = Number(o.seat) || 1;
          const cnt = orderItemCount(o.items);
          return (
            <TouchableOpacity key={orderNo} activeOpacity={0.9} onPress={() => router.push(`/dine/${orderNo}` as any)}
              style={[s.row, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={[s.seat, { backgroundColor: C.redSoft }]}>
                <Text style={[s.seatKicker, { color: C.red }]}>ORDER</Text>
                <Text style={[s.seatNo, { color: C.red }]}>{seat}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[s.summary, { color: C.ink }]} numberOfLines={1}>{orderLinesSummary(o)}</Text>
                <Text style={[s.meta, { color: C.muted }]} numberOfLines={1}>
                  #{orderNo} · {cnt} {cnt === 1 ? 'item' : 'items'} · {formatElapsed(o.createdAt)}
                </Text>
              </View>
              <Text style={[s.amt, { color: C.ink }]}>{money(o.total)} <Text style={{ color: C.muted }}>›</Text></Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <View style={[s.footer, { backgroundColor: C.card, borderTopColor: C.border }]}>
        {nextSeat ? (
          <SecondaryButton
            label={`Share table · add Order ${nextSeat}`}
            danger
            onPress={() => router.push(`/menu?kind=table&tableNo=${tNo}` as any)}
          />
        ) : (
          <Text style={{ textAlign: 'center', fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>
            Table is full ({MAX_ORDERS_PER_TABLE} orders sharing).
          </Text>
        )}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  homeBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 },
  seat: { minWidth: 54, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center' },
  seatKicker: { fontFamily: Fonts.bold, fontSize: 9, letterSpacing: 0.5 },
  seatNo: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 20 },
  summary: { fontFamily: Fonts.bold, fontSize: 14 },
  meta: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 2 },
  amt: { fontFamily: Fonts.bold, fontSize: 16 },
  footer: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
});
