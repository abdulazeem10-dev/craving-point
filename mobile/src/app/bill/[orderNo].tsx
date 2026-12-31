import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header } from '../../pos/ui';
import { layoutBill } from '../../../../frontend/src/print/billFormat';
import { BillPreview } from '../../pos/BillPreview';
import { usePrinterPrefs } from '../../pos/btPrinter';
import { toBillShop, useBillFormat, useBillSettings } from '../../pos/billSettings';
import {
  findOrderByNo,
  isOrderPaid,
  orderStatusOf,
  orderTableNo,
  orderTypeKey,
  orderTypeLabel,
  tableOrders,
} from '../../pos/helpers';
import { toBillOrder } from '../../pos/print';
import { PrintSheet } from '../../pos/OrderPopup';
import { billTotals, useBillDiscount } from '../../pos/SettlementModal';
import { leaveBill } from '../../pos/orderActions';
import { PosIcon } from '../../pos/icons';
import { useShallow } from 'zustand/react/shallow';

export default function BillScreen() {
  const C = usePosTheme();
  const bill = toBillShop(useBillSettings().settings);
  const format = useBillFormat();
  const paper = usePrinterPrefs((s) => s.paper);
  const { width } = useWindowDimensions();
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
  }, [loaded, o, router]);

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

  const { base } = billTotals(o, 0, 'amount');

  const finishBill = () => leaveBill(router, o);
  // an order still being billed: Resume + Confirm. A finished one (opened from Reports) keeps Print.
  const billing = !paid && orderStatusOf(o) === 'active';
  const resume = () => router.dismissTo({ pathname: '/dine/[orderNo]', params: { orderNo: String(no) } });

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

        <BillPreview layout={layoutBill(toBillOrder(o, paid ? Number(o.total || 0) : base), bill, format, paper)} width={Math.min(420, width - 32)} />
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
