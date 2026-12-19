import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { Screen, Header, Empty } from '../pos/ui';
import { finishWaitingOrder } from '../pos/orderActions';
import { formatElapsed, isOrderPaid, money, orderItemCount, orderLinesSummary, orderNoOf, orderTypeKey, waitingOrders } from '../pos/helpers';

// Takeaway / delivery orders the customer has not received yet, paid or not. Done closes the order; tap a row for its dishes.
export default function WaitingScreen() {
  const C = usePosTheme();
  const data = usePos((st) => st.data);
  const [, setTick] = useState(0);
  const rows = waitingOrders(data);

  // keeps "12 min" labels fresh
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  return (
    <Screen>
      <Header title="Waiting list" subtitle={`${rows.length} ${rows.length === 1 ? 'order' : 'orders'} · parcel not given yet`} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>Press Done when the customer receives the parcel. Tap a row to see the order.</Text>
        {rows.length ? (
          rows.map((o) => {
            const no = orderNoOf(o);
            const paid = isOrderPaid(o);
            const cnt = orderItemCount(o.items);
            return (
              <View key={`${no}-${o.createdAt}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingVertical: 12, paddingHorizontal: 14 }}>
                <TouchableOpacity activeOpacity={0.9} onPress={() => usePos.getState().openOrderPopup(no)} style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink }}>#{no}</Text>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 13.5, color: C.ink, flexShrink: 1 }} numberOfLines={1}>
                      {orderTypeKey(o) === 'delivery' ? 'Delivery' : 'Takeaway'}{o.customer ? ` · ${o.customer}` : ''}
                    </Text>
                    <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: paid ? C.greenSoft : C.redSoft }}>
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 9.5, color: paid ? C.green : C.red, letterSpacing: 0.4 }}>{paid ? 'PAID' : 'NOT PAID'}</Text>
                    </View>
                  </View>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.ink, marginTop: 2 }} numberOfLines={2}>{orderLinesSummary(o)}</Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 2 }} numberOfLines={1}>
                    {cnt} {cnt === 1 ? 'item' : 'items'} · {money(o.total)} · {formatElapsed(o.createdAt)}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.9} onPress={() => finishWaitingOrder(no)} accessibilityRole="button" accessibilityLabel={`Order ${no} done`}
                  style={{ minHeight: 48, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: '#fff' }}>Done</Text>
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <Empty title="No one is waiting." hint="Takeaway and delivery orders show up here." />
        )}
      </ScrollView>
    </Screen>
  );
}
