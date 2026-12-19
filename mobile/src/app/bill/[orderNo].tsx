import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header } from '../../pos/ui';
import { formatPhone } from '../../pos/data';
import { useBillSettings } from '../../pos/billSettings';
import {
  findOrderByNo,
  isOrderPaid,
  orderStatusOf,
  lineDisplayName,
  lineQty,
  lineTotal,
  money,
  orderTableNo,
  orderTypeKey,
  orderTypeLabel,
  tableOrders,
} from '../../pos/helpers';
import { receiptDateString } from '../../pos/print';
import { PrintSheet } from '../../pos/OrderPopup';
import { billTotals, useBillDiscount } from '../../pos/SettlementModal';
import { leaveBill } from '../../pos/orderActions';
import { PosIcon } from '../../pos/icons';
import { useShallow } from 'zustand/react/shallow';

export default function BillScreen() {
  const C = usePosTheme();
  const bill = useBillSettings().settings;
  const router = useRouter();
  const { orderNo } = useLocalSearchParams<{ orderNo: string; fresh?: string }>();
  const no = Number(orderNo);
  const { data, loaded, openSettlement } = usePos(useShallow((st) => ({ data: st.data, loaded: st.loaded, openSettlement: st.openSettlement })));
  const [printing, setPrinting] = useState(false);

  const o = findOrderByNo(data, no);

  // the bill has no discount any more: make sure an old one is never applied at payment
  useEffect(() => {
    useBillDiscount.getState().clear();
  }, [no]);

  useEffect(() => {
    if (loaded && !o) router.replace('/');
  }, [loaded, o]);

  if (!o) return <Screen><Header title="Bill" /></Screen>;

  const tk = orderTypeKey(o);
  const tNo = orderTableNo(o);
  const paid = isOrderPaid(o);
  const remOnTable = tk === 'dinein' ? tableOrders(data, tNo).length : 0;
  const statusText =
    tk === 'dinein'
      ? remOnTable === 0
        ? 'Table is free now'
        : `${remOnTable} ${remOnTable === 1 ? 'order' : 'orders'} left on Table ${tNo}`
      : tk === 'delivery'
      ? 'Added to active delivery orders'
      : 'Added to active takeaway orders';

  const extras: { label: string; amount: number }[] = Array.isArray(o.extraCharges) ? o.extraCharges : [];
  const { subtotal, extrasTotal, base } = billTotals(o, 0, 'amount');

  const finishBill = () => leaveBill(router, o);
  // an order still being billed: Resume + Confirm. A finished one (opened from Reports) keeps Print.
  const billing = !paid && orderStatusOf(o) === 'active';
  const resume = () => router.dismissTo({ pathname: '/dine/[orderNo]', params: { orderNo: String(no) } });

  const dash = { borderTopWidth: 1, borderStyle: 'dashed' as const, borderColor: C.isDark ? C.border : '#d6d3d1' };
  const sectionLabel = { fontFamily: Fonts.bold, fontSize: 9.5, color: C.muted, letterSpacing: 0.8, marginBottom: 6 };
  return (
    <Screen>
      <Header
        title={tk === 'dinein' ? `Bill · Table ${tNo}` : 'Order placed'}
        subtitle={`Bill #${no} · ${orderTypeLabel(o)}`}
        onBack={finishBill}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: C.isDark ? 'rgba(46,204,113,0.1)' : C.card, borderColor: C.isDark ? 'rgba(46,204,113,0.3)' : C.border }}>
          <Text style={{ color: C.green, fontFamily: Fonts.bold }}>✓</Text>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink }}>{statusText}</Text>
        </View>

        <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingVertical: 20, paddingHorizontal: 18 }}>
          <View style={{ alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: C.isDark ? C.border : '#d6d3d1' }}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 19, color: C.ink, letterSpacing: 0.8, textAlign: 'center' }}>{bill.shopName}</Text>
            {bill.shopSub ? <Text style={{ fontFamily: Fonts.regular, fontSize: 10.5, color: C.muted, letterSpacing: 1.5, marginTop: 2, textAlign: 'center' }}>{bill.shopSub}</Text> : null}
            {bill.billTitle ? <Text style={{ fontFamily: Fonts.bold, fontSize: 10.5, color: C.red, letterSpacing: 1, marginTop: 6 }}>{bill.billTitle}</Text> : null}
            {bill.billSubtitle ? <Text style={{ fontFamily: Fonts.regular, fontSize: 10.5, color: C.muted, marginTop: 2 }}>GST No: {bill.billSubtitle}</Text> : null}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: C.isDark ? C.border : '#d6d3d1' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>Order #{no}</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: C.muted }}>{receiptDateString(o)}</Text>
            </View>
            <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 8, backgroundColor: C.redSoft }}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: C.red, letterSpacing: 0.4 }}>
                {tk === 'dinein' ? `DINE IN · TABLE ${tNo}` : tk.toUpperCase()}
              </Text>
            </View>
          </View>

          {tk === 'delivery' && (o.customer || o.customerPhone || o.address) ? (
            <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: C.isDark ? C.border : '#d6d3d1' }}>
              <Text style={sectionLabel}>DELIVER TO</Text>
              {o.customer ? <Text style={{ fontFamily: Fonts.bold, fontSize: 12.5, color: C.ink }}>{o.customer}</Text> : null}
              {o.customerPhone ? <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.ink }}>Ph: {formatPhone(o.customerPhone)}</Text> : null}
              {o.address ? <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted }}>{o.address}</Text> : null}
            </View>
          ) : null}

          <View style={{ marginVertical: 10 }}>
            <View style={{ flexDirection: 'row', paddingBottom: 6 }}>
              <Text style={{ width: 34, fontFamily: Fonts.bold, fontSize: 10, color: C.muted }}>QTY</Text>
              <Text style={{ flex: 1, fontFamily: Fonts.bold, fontSize: 10, color: C.muted }}>ITEM</Text>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: C.muted }}>AMT</Text>
            </View>
            {(o.items || []).map((l: any, i: number) => {
              const qty = lineQty(l);
              return (
                <View key={i} style={{ flexDirection: 'row', paddingVertical: 5 }}>
                  <Text style={{ width: 34, fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>{qty}</Text>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>
                      {lineDisplayName(l)}
                      {l.sizeLabel ? ` (${l.sizeLabel})` : ''}
                    </Text>
                    {qty > 1 ? <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: C.muted }}>@ {Number(l.price)}</Text> : null}
                  </View>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>{Number(lineTotal(l))}</Text>
                </View>
              );
            })}
          </View>

          {extrasTotal > 0 ? (
            <View>
              <View style={[dash, { paddingTop: 8, paddingBottom: 4 }]}>
                <Text style={sectionLabel}>EXTRAS</Text>
                {extras.map((c, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 3 }}>
                    <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink, flex: 1 }}>{c.label}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>₹{Number(c.amount)}</Text>
                    </View>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4, paddingBottom: 8, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: C.isDark ? C.border : '#d6d3d1' }}>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted }}>Subtotal</Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted }}>₹{subtotal}</Text>
              </View>
            </View>
          ) : null}

          <View style={[dash, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: C.isDark ? C.border : '#d6d3d1' }]}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.muted }}>TOTAL</Text>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 22, color: C.red }}>{money(paid ? Number(o.total || 0) : base)}</Text>
          </View>

          {paid && o.paymentMethod ? (
            <View style={[dash, { alignItems: 'center', paddingVertical: 6, marginTop: 4 }]}>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>
                Paid via <Text style={{ fontFamily: Fonts.bold }}>{o.paymentMethod}</Text>
              </Text>
            </View>
          ) : null}

          <Text style={{ textAlign: 'center', color: C.muted, fontFamily: Fonts.regular, fontSize: 12, marginTop: 12 }}>{bill.footer}</Text>
        </View>
      </ScrollView>

      <View style={{ backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            onPress={billing ? resume : () => setPrinting(true)}
            style={{ flex: 1, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, backgroundColor: C.card }}
          >
            {billing ? null : <PosIcon name="print" color={C.ink} size={18} />}
            <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{billing ? 'Resume' : 'Print'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={paid ? finishBill : () => openSettlement(no)}
            style={{ flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center', backgroundColor: C.red }}
          >
            <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: '#fff' }}>
              {paid ? '✓ Done' : 'Confirm'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <PrintSheet order={printing ? o : null} onClose={() => setPrinting(false)} />
    </Screen>
  );
}
