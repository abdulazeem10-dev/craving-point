import { View } from 'react-native';
import Svg, { Rect, Text } from 'react-native-svg';

import type { RestaurantDetails } from '../data/menu';
import { billOrder, billShop } from '../print/billData';
import { layoutBill, type BillLayout } from '../print/billFormat';
import { usePrinterStore } from '../print/printerStore';
import type { Order } from '../store/orderStore';
import { useSettingsStore } from '../store/settingsStore';

export function BillPreview({ layout, width, label = 'Bill preview' }: { layout: BillLayout; width: number; label?: string }) {
  return (
    <View accessible accessibilityLabel={label} style={{ width, backgroundColor: '#fff', borderRadius: 6, padding: 12 }}>
      <Svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={width - 24} height={(width - 24) * layout.height / layout.width}>
        {layout.marks.map((mark, index) => 'text' in mark ? (
          <Text key={index} x={mark.x} y={mark.y} fontFamily="Arial, sans-serif" fontSize={mark.size}
            fontWeight={String(mark.weight)} textAnchor={mark.anchor} opacity={mark.opacity ?? 1}>
            {mark.text}
          </Text>
        ) : <Rect key={index} {...mark} />)}
      </Svg>
    </View>
  );
}

export function Receipt({ order, width, details }: { order: Order; width: number; details?: RestaurantDetails }) {
  const shop = useSettingsStore((s) => s.restaurant);
  const format = useSettingsStore((s) => s.billFormat);
  const paper = usePrinterStore((s) => s.paper);
  const layout = layoutBill(billOrder(order), billShop(details ?? shop), format, paper);
  return <BillPreview layout={layout} width={width} label={`Bill for order ${order.no}`} />;
}
