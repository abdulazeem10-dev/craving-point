import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Linking, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Fonts } from '../theme';
import { usePos } from './store';
import { usePosTheme } from './theme';
import { Sheet, PrimaryButton, SecondaryButton, FoodMark } from './ui';
import { MAX_ORDERS_PER_TABLE, formatPhone, phoneKey } from './data';
import {
  type Order,
  clearPayFlags,
  findOrderByNo,
  formatClock,
  freeSeat,
  isOrderPaid,
  lineDisplayName,
  lineQty,
  lineTotal,
  money,
  orderItemCount,
  orderNoOf,
  orderStatusOf,
  orderTableNo,
  orderTypeKey,
  orderTypeLabel,
  tableOrders,
} from './helpers';
import { PrintSheet } from './PrintSheet';
import { useShallow } from 'zustand/react/shallow';

// Same wording as the website's confirmCancelOrder().
export function cancelConfirmBody(o: Order) {
  const st = orderStatusOf(o);
  const tk = orderTypeKey(o);
  let body = "It won't count in today's total.";
  if (st === 'active' && tk === 'dinein') {
    body = `Its place on Table ${orderTableNo(o)} is freed and it is not billed. It won't count in today's total.`;
  } else if (st === 'active') {
    body = `It leaves the active orders and is not ${tk === 'delivery' ? 'delivered' : 'handed over'}. It won't count in today's total.`;
  } else if (st === 'closed') {
    body = "It stays in Closed orders marked Cancelled and won't count in today's total.";
  }
  if (isOrderPaid(o) && Number(o.total) > 0) body += ` Return ${money(o.total)} to the customer.`;
  return body;
}

// Resume: put a closed/cancelled order back into the active orders. A closed order is paid, so the
// payment is cleared (kept in reopenedFrom for the record); it is settled again when it closes.
function reopenOrder(x: any) {
  if (x.paid || x.payment === 'Paid' || Number(x.amountPaid) > 0) {
    x.reopenedFrom = { payment: x.payment, paymentMethod: x.paymentMethod, amountPaid: x.amountPaid, paymentParts: x.paymentParts, closedAt: x.closedAt, at: new Date().toISOString() };
  }
  x.paid = false;
  x.payment = 'Pending';
  x.amountPaid = 0;
  x.paymentParts = [];
  x.change = 0;
  x.posStatus = 'active';
  x.status = 'Received';
  x.closedAt = null;
  clearPayFlags(x);
}

// The print dialog lives in PrintSheet.tsx; re-exported here for existing imports.
export { PrintSheet };

export default function OrderPopup() {
  const C = usePosTheme();
  const router = useRouter();
  const { data, popupOrderNo, openOrderPopup, openSettlement, commit, showToast } = usePos(useShallow((st) => ({ data: st.data, popupOrderNo: st.popupOrderNo, openOrderPopup: st.openOrderPopup, openSettlement: st.openSettlement, commit: st.commit, showToast: st.showToast })));
  const [confirming, setConfirming] = useState(false);
  const [printing, setPrinting] = useState<Order | null>(null);

  const o = popupOrderNo ? findOrderByNo(data, popupOrderNo) : null;
  const visible = Boolean(o);

  useEffect(() => {
    if (!popupOrderNo) setConfirming(false);
  }, [popupOrderNo]);

  const close = () => {
    setConfirming(false);
    openOrderPopup(null);
  };

  const body = (() => {
    if (!o) return null;
    const no = orderNoOf(o);
    const st = orderStatusOf(o);
    const tk = orderTypeKey(o);
    const paid = isOrderPaid(o);
    const count = orderItemCount(o.items);

    const doCancel = async () => {
      await commit((d) => {
        const x = findOrderByNo(d, no);
        if (!x) return;
        x.posStatus = 'cancelled';
        x.status = 'Cancelled';
        x.closedAt = new Date().toISOString();
      });
      close();
    };

    const startCancel = async () => {
      if (st === 'active' && (o.items || []).length === 0) {
        await commit((d) => {
          d.orders = (d.orders || []).filter((x: Order) => orderNoOf(x) !== no);
        });
        close();
        return;
      }
      setConfirming(true);
    };

    // opens the same order again, to add dishes or check out
    const resume = async () => {
      if (st === 'active') {
        close();
        router.push(`/dine/${no}`);
        return;
      }
      let tableNo = 0;
      if (tk === 'dinein') {
        tableNo = orderTableNo(o);
        const oldSeat = Number(o.seat) || 1;
        const seatBusy = tableOrders(data, tableNo).some((x) => (Number(x.seat) || 1) === oldSeat);
        const targetSeat = seatBusy ? freeSeat(data, tableNo) : oldSeat;
        if (!targetSeat) {
          showToast(`Table ${tableNo} is full (${MAX_ORDERS_PER_TABLE} active orders).`);
          return;
        }
        await commit((d) => {
          const x = findOrderByNo(d, no);
          if (!x) return;
          x.seat = targetSeat;
          reopenOrder(x);
        });
      } else {
        await commit((d) => {
          const x = findOrderByNo(d, no);
          if (!x) return;
          reopenOrder(x);
        });
      }
      close();
      router.push(`/dine/${no}`);
    };

    if (confirming) {
      return (
        <View>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: C.ink, marginBottom: 6 }}>Cancel order #{no}?</Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted, lineHeight: 19, marginBottom: 16 }}>{cancelConfirmBody(o)}</Text>
          <PrimaryButton label="Cancel order" onPress={doCancel} style={{ marginBottom: 8 }} />
          <SecondaryButton label="Keep order" onPress={() => setConfirming(false)} />
        </View>
      );
    }

    const pillStyle =
      st === 'cancelled'
        ? { backgroundColor: C.isDark ? 'rgba(255,255,255,0.08)' : '#e7e5e4', color: C.isDark ? C.muted : '#57534e', borderColor: C.isDark ? C.border : '#d6d3d1' }
        : paid
        ? { backgroundColor: C.greenSoft, color: C.green, borderColor: C.green }
        : { backgroundColor: C.redSoft, color: C.red, borderColor: C.isDark ? C.border : '#f5b8b8' };

    return (
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <TouchableOpacity onPress={close} style={{ width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Close">
              <Text style={{ color: C.ink, fontSize: 20, marginTop: -2 }}>‹</Text>
            </TouchableOpacity>
            <View>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 19, color: C.ink }}>#{no}</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted }}>
                {orderTypeLabel(o)}
                {tk === 'dinein' ? ` · Table ${orderTableNo(o)}` : ''}
              </Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: 12, minHeight: 32, borderRadius: 999, borderWidth: 1, justifyContent: 'center', backgroundColor: pillStyle.backgroundColor, borderColor: pillStyle.borderColor }}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: pillStyle.color }}>{st === 'cancelled' ? 'Cancelled' : paid ? 'Paid' : 'Not paid'}</Text>
          </View>
        </View>

        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 10 }}>
          Placed {formatClock(o.createdAt)} · {count} {count === 1 ? 'item' : 'items'}
          {o.closedAt ? ` · ${st === 'cancelled' ? 'Cancelled' : 'Closed'} ${formatClock(o.closedAt)}` : ''}
        </Text>

        {tk === 'delivery' && (o.customer || o.customerPhone || o.address) ? (
          <View style={{ borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: C.muted, letterSpacing: 0.8 }}>DELIVER TO</Text>
              {st === 'active' ? (
                <TouchableOpacity
                  onPress={() => {
                    close();
                    router.push({ pathname: '/customer', params: { orderNo: String(no) } });
                  }}
                >
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: C.red }}>Edit</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {o.customer ? <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{o.customer}</Text> : null}
            {o.customerPhone ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>{formatPhone(o.customerPhone)}</Text>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${phoneKey(o.customerPhone)}`)}
                  accessibilityLabel={`Call ${formatPhone(o.customerPhone)}`}
                  style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: C.isDark ? C.border : '#f5b8b8', backgroundColor: C.redSoft, justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: C.red }}>Call</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {o.address ? <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 4 }}>{o.address}</Text> : null}
          </View>
        ) : null}

        <ScrollView style={{ maxHeight: 280, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.border }}>
          {(o.items || []).map((l: any, i: number) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 11, borderBottomWidth: i === (o.items || []).length - 1 ? 0 : 1, borderBottomColor: C.border }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FoodMark diet={l.diet === 'Veg' ? 'Veg' : l.diet === 'Egg' ? 'Egg' : 'Non-Veg'} />
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: C.ink, flexShrink: 1 }}>{lineDisplayName(l)}</Text>
                </View>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 2 }}>
                  {lineQty(l)} × {money(l.price)}
                  {l.sizeLabel ? ` · ${l.sizeLabel}` : ''}{Array.isArray(l.addOns) && l.addOns.length ? ` Â· ${l.addOns.map((x: any) => x.name).join(', ')}` : ''}
                </Text>
              </View>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{money(lineTotal(l))}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: C.muted, letterSpacing: 0.8 }}>TOTAL</Text>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 22, color: C.ink }}>{money(o.total)}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SecondaryButton icon="print" label="Print bill" onPress={() => setPrinting(o)} style={{ flex: 1 }} />
          {st !== 'active' || !paid ? <PrimaryButton label="Resume" onPress={resume} style={{ flex: 1 }} /> : null}
        </View>

        {st === 'closed' && !paid ? (
          // handed over without payment: collect it now (opens the payment sheet)
          <PrimaryButton
            label={`Collect payment · ${money(o.total)}`}
            onPress={() => {
              close();
              openSettlement(no);
            }}
            style={{ marginTop: 10, backgroundColor: C.green }}
          />
        ) : null}

        {st !== 'cancelled' ? (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={startCancel}
            style={{ marginTop: 14, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.isDark ? 'rgba(255,0,0,0.1)' : C.red }}
          >
            <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.isDark ? '#ff4444' : '#fff' }}>Cancel order</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  })();

  return (
    <>
      <Sheet visible={visible && !printing} onClose={close}>
        {body}
      </Sheet>
      <PrintSheet order={printing} onClose={() => setPrinting(null)} />
    </>
  );
}
