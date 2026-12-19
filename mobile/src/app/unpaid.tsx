import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { Screen, Header, Empty } from '../pos/ui';
import { formatPhone } from '../pos/data';
import { formatClock, formatElapsed, money, notPaidOrders, orderItemCount, orderNoOf, orderStatusOf, orderTableNo, orderTypeKey } from '../pos/helpers';
import { useShallow } from 'zustand/react/shallow';

// Orders handed over / delivered without payment. Collect opens the payment sheet; tap a row for its dishes.
export default function NotPaidScreen() {
  const C = usePosTheme();
  const { data, openOrderPopup, openSettlement } = usePos(useShallow((st) => ({ data: st.data, openOrderPopup: st.openOrderPopup, openSettlement: st.openSettlement })));

  const rows = notPaidOrders(data);
  const due = rows.reduce((s, o) => s + Number(o.total || 0), 0);

  return (
    <Screen>
      <Header title="Not paid" subtitle={`${rows.length} ${rows.length === 1 ? 'order' : 'orders'} · ${money(due)} to collect`} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>Orders marked Not paid. Tap Collect when the customer pays.</Text>
        {rows.length ? (
          rows.map((o) => {
            const no = orderNoOf(o);
            const tk = orderTypeKey(o);
            const cnt = orderItemCount(o.items);
            const waiting = orderStatusOf(o) === 'active'; // marked Not paid, not handed over yet
            const title =
              tk === 'dinein' ? `Dine In · Table ${orderTableNo(o)}` : tk === 'delivery' ? `Delivery${o.customer ? ' · ' + o.customer : ''}` : `Takeaway${o.customer ? ' · ' + o.customer : ''}`;
            return (
              <View key={`${no}-${o.createdAt}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingVertical: 12, paddingHorizontal: 14 }}>
                <TouchableOpacity activeOpacity={0.9} onPress={() => openOrderPopup(no)} style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink }}>#{no}</Text>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 13.5, color: C.ink, flexShrink: 1 }} numberOfLines={1}>{title}</Text>
                    {waiting ? (
                      <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: C.redSoft }}>
                        <Text style={{ fontFamily: Fonts.bold, fontSize: 9.5, color: C.red, letterSpacing: 0.4 }}>WAITING</Text>
                      </View>
                    ) : null}
                  </View>
                  {o.customerPhone ? <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 2 }} numberOfLines={1}>{formatPhone(o.customerPhone)}</Text> : null}
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 2 }} numberOfLines={1}>
                    {cnt} {cnt === 1 ? 'item' : 'items'} · {waiting ? `ordered ${formatClock(o.createdAt)} · not handed over yet` : `closed ${formatClock(o.closedAt || o.createdAt)} · ${formatElapsed(o.closedAt || o.createdAt)}`}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.9} onPress={() => openSettlement(no)} accessibilityLabel={`Collect ${money(o.total)} for order ${no}`}
                  style={{ minWidth: 86, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.red }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: 'rgba(255,255,255,0.85)', letterSpacing: 0.5 }}>COLLECT</Text>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: '#fff' }}>{money(o.total)}</Text>
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <Empty title="Nothing to collect." hint="Orders closed without payment show up here." />
        )}
      </ScrollView>
    </Screen>
  );
}
