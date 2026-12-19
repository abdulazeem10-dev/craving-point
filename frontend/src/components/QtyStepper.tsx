import { Pressable, View } from 'react-native';

import { colors, themedStyles } from '../theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

interface Props {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  /** Size of each square button. */
  size?: number;
  /** Swap − for a bin icon at qty 1 (cart lines). */
  trashAtOne?: boolean;
  /** Disable − at this value (item popup keeps at least 1). */
  min?: number;
  max?: number;
  label?: string;
}

/** − qty + control. */
export function QtyStepper({
  value,
  onDecrement,
  onIncrement,
  size = 40,
  trashAtOne,
  min = 0,
  max = 99,
  label = 'quantity',
}: Props) {
  const showTrash = trashAtOne && value <= 1;
  const decDisabled = !showTrash && value <= min;
  const incDisabled = value >= max;
  const iconSize = Math.round(size * 0.5);

  return (
    <View style={[styles.wrap, { height: size, borderRadius: size * 0.28 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={showTrash ? `Remove ${label}` : `Decrease ${label}`}
        disabled={decDisabled}
        onPress={onDecrement}
        hitSlop={6}
        style={({ pressed }) => [
          styles.btn,
          { width: size, height: size },
          pressed && styles.pressed,
          decDisabled && styles.disabled,
        ]}
      >
        <Icon name={showTrash ? 'trash' : 'minus'} size={iconSize} color={colors.red} strokeWidth={2.4} />
      </Pressable>
      <View style={[styles.value, { minWidth: size * 0.95 }]}>
        <Txt size={Math.round(size * 0.42)} weight="semibold" tabular accessibilityLabel={`${label} ${value}`}>
          {value}
        </Txt>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Increase ${label}`}
        disabled={incDisabled}
        onPress={onIncrement}
        hitSlop={6}
        style={({ pressed }) => [
          styles.btn,
          styles.plus,
          { width: size, height: size },
          pressed && { backgroundColor: colors.redPressed },
          incDisabled && styles.disabled,
        ]}
      >
        <Icon name="plus" size={iconSize} color="#FFFFFF" strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = themedStyles(() => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    backgroundColor: colors.red,
  },
  pressed: {
    backgroundColor: colors.redTint,
  },
  disabled: {
    opacity: 0.35,
  },
  value: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
}));
