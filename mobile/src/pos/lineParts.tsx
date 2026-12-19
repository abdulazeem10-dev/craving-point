import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Fonts } from '../theme';
import { usePosTheme } from './theme';
import { FoodMark } from './ui';
import { lineDisplayName, lineQty, lineSubLabel, lineTotal, money, type Line } from './helpers';
import { PosIcon } from './icons';
import { SwipeHandle } from './SwipeHandle';

// − / qty / + stepper (website .pos-stepper). `bin` shows a trash glyph when qty is 1.
export function Stepper({ qty, onMinus, onPlus, bin, minusDisabled }: { qty: number; onMinus: () => void; onPlus: () => void; bin?: boolean; minusDisabled?: boolean }) {
  const C = usePosTheme();
  const btn = { width: 32, height: 32, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TouchableOpacity onPress={onMinus} disabled={minusDisabled} accessibilityRole="button" accessibilityLabel={bin ? 'Remove item' : 'Decrease quantity'} style={[btn, { backgroundColor: bin ? C.redSoft : C.bg, borderWidth: 1, borderColor: bin ? C.red : C.border, opacity: minusDisabled ? 0.4 : 1 }]}>
        {bin ? <PosIcon name="trash" color={C.red} size={16} /> : <Text style={{ color: C.ink, fontSize: 18, fontFamily: Fonts.bold, marginTop: -2 }}>−</Text>}
      </TouchableOpacity>
      <Text style={{ minWidth: 20, textAlign: 'center', fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{qty}</Text>
      <TouchableOpacity onPress={onPlus} style={[btn, { backgroundColor: C.red }]} accessibilityRole="button" accessibilityLabel="Increase quantity">
        <Text style={{ color: '#fff', fontSize: 18, fontFamily: Fonts.bold, marginTop: -2 }}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

// One order/cart line: mark + name + sub label, stepper, amount (website .pos-dish-line).
export function LineRow({ line, onDelta }: { line: Line; onDelta: (delta: number) => void }) {
  const C = usePosTheme();
  const q = lineQty(line);
  const mark = line.diet === 'Veg' ? 'Veg' : line.diet === 'Egg' ? 'Egg' : 'Non-Veg';
  return (
    <View style={[s.line, { borderBottomColor: C.border }]}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <FoodMark diet={mark} />
          <Text style={{ flexShrink: 1, fontFamily: Fonts.semiBold, fontSize: 14, color: C.ink }}>{lineDisplayName(line)}</Text>
        </View>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 2 }}>{lineSubLabel(line)}</Text>
      </View>
      <Stepper qty={q} bin={q === 1} onMinus={() => onDelta(-1)} onPlus={() => onDelta(1)} />
      <Text style={{ width: 66, textAlign: 'right', fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{money(lineTotal(line))}</Text>
    </View>
  );
}

// Drag the cart handle right-to-left to commit (website .pos-swipe-track). Tapping the handle also commits.
// onCommit returns false to snap back (e.g. validation failed).
export function SwipeToCommit({ label, onCommit }: { label: string; onCommit: () => Promise<boolean> | boolean }) {
  return <SwipeHandle variant="bar" tapToCommit label={label} onCommit={onCommit} />;
}

const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
