import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { Screen, Header, Empty } from '../pos/ui';
import {
  closedTodayOrders,
  formatClock,
  isOrderPaid,
  money,
  orderItemCount,
  orderNoOf,
  orderStatusOf,
  orderTableNo,
  orderTypeKey,
} from '../pos/helpers';
import { useShallow } from 'zustand/react/shallow';

export default function ClosedOrdersScreen() {
  const C = usePosTheme();
  const { data, openOrderPopup } = usePos(useShallow((st) => ({ data: st.data, openOrderPopup: st.openOrderPopup })));

  const rows = closedTodayOrders(data);
  const completed = rows.filter((o) => orderStatusOf(o) === 'closed');
  const cancelled = rows.filter((o) => orderStatusOf(o) === 'cancelled');
  const totalSales = completed.reduce((s, o) => s + Number(o.total || 0), 0);
  const dayStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });

  return (
    <Screen>
      <Header
        title="Closed orders"
        subtitle={`${dayStr} · ${completed.length} orders · ${money(totalSales)}${cancelled.length ? ` · ${cancelled.length} cancelled` : ''}`}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>Closed one by mistake? Tap it and press Resume.</Text>
        {rows.length ? (
          rows.map((o) => {
            const no = orderNoOf(o);
            const isCanc = orderStatusOf(o) === 'cancelled';
            const tk = orderTypeKey(o);
            const cnt = orderItemCount(o.items);
            const title =
              tk === 'dinein'
                ? `Dine In · Table ${orderTableNo(o)}`
                : tk === 'delivery'
                ? `Delivery${o.customer ? ' · ' + o.customer : ''}`
                : 'Takeaway';
            return (
              <TouchableOpacity
                key={`${no}-${o.createdAt}`}
                activeOpacity={0.9}
                onPress={() => openOrderPopup(no)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: C.border,
                  backgroundColor: C.card,
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  opacity: isCanc ? 0.72 : 1,
                }}
              >
                <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink }}>#{no}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 13.5, color: C.ink }} numberOfLines={1}>{title}</Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 2 }} numberOfLines={1}>
                    {cnt} {cnt === 1 ? 'item' : 'items'} · {isCanc ? 'cancelled' : 'closed'} {formatClock(o.closedAt || o.createdAt)}
                  </Text>
                </View>
                <View
                  style={{
                    minWidth: 72,
                    paddingVertical: 7,
                    paddingHorizontal: 10,
                    borderRadius: 10,
                    alignItems: 'center',
                    backgroundColor: isCanc ? (C.isDark ? 'rgba(255,255,255,0.08)' : '#e7e5e4') : C.redSoft,
                  }}
                >
                  {isCanc ? (
                    <>
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: C.muted }}>CANCELLED</Text>
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: C.muted, textDecorationLine: 'line-through' }}>{money(o.total)}</Text>
                    </>
                  ) : (
                    <>
                      {!isOrderPaid(o) ? <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: C.red }}>NOT PAID</Text> : null}
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.isDark ? C.ink : C.red }}>{money(o.total)}</Text>
                    </>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View>
            <Empty title="No closed or cancelled orders today yet." />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
