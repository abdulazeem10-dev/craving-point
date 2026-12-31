import { View } from 'react-native';
import Svg, { Rect, Text } from 'react-native-svg';
import type { BillLayout } from '../../../frontend/src/print/billFormat';

export function BillPreview({ layout, width }: { layout: BillLayout; width: number }) {
  return (
    <View accessible accessibilityLabel="Bill preview" style={{ width, backgroundColor: '#fff', borderRadius: 6, padding: 12, alignSelf: 'center' }}>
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
