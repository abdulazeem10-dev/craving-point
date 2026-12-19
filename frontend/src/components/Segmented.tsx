import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, themedStyles } from '../theme';
import { Txt } from './Txt';

export interface SegmentOption<K extends string> {
  key: K;
  label: string;
  /** Drawn left of the label. Gets told whether this segment is selected. */
  left?: (selected: boolean) => ReactNode;
  /** Drawn right of the label, e.g. a count. */
  right?: (selected: boolean) => ReactNode;
}

interface Props<K extends string> {
  options: SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
  height?: number;
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Row of equal buttons where exactly one is selected (red). */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  height = 48,
  fontSize = 15,
  style,
  accessibilityLabel,
}: Props<K>) {
  return (
    <View style={[styles.track, style]} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((opt) => {
        const selected = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={opt.label}
            onPress={() => onChange(opt.key)}
            style={({ pressed }) => [
              styles.segment,
              { height: height - 8 },
              selected
                ? { backgroundColor: pressed ? colors.redPressed : colors.red }
                : pressed && { backgroundColor: colors.redTint },
            ]}
          >
            {opt.left?.(selected)}
            <Txt
              size={fontSize}
              weight={selected ? 'semibold' : 'medium'}
              color={selected ? '#FFFFFF' : colors.ink}
              numberOfLines={1}
            >
              {opt.label}
            </Txt>
            {opt.right?.(selected)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themedStyles(() => ({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 9,
    paddingHorizontal: 8,
  },
}));
