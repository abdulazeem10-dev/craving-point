import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';

import { useReducedMotion } from '../hooks/useReducedMotion';
import { duration, ease, nativeDriver } from '../motion';
import { colors, radius, shadow, themedStyles } from '../theme';
import { formatRupees, plural } from '../utils/format';
import { PressScale } from './AppButton';
import { Icon } from './Icon';
import { Txt } from './Txt';

interface Props {
  count: number;
  total: number;
  onPress: () => void;
  bottomInset: number;
}

/** Red bar at the bottom of the menu once the order has items. */
export function CartBar({ count, total, onPress, bottomInset }: Props) {
  const visible = count > 0;
  const reduceMotion = useReducedMotion();
  /** 1 = on screen, 0 = hidden below the edge. */
  const [shown] = useState(() => new Animated.Value(visible ? 1 : 0));
  /** Slide by the bar's own height so it always clears the screen edge. */
  const [height, setHeight] = useState(120);

  useEffect(() => {
    Animated.timing(shown, {
      toValue: visible ? 1 : 0,
      duration: visible ? duration.barIn : duration.barOut,
      easing: ease.out,
      useNativeDriver: nativeDriver,
    }).start();
  }, [visible, shown]);

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={[
        styles.wrap,
        { paddingBottom: bottomInset + 10 },
        reduceMotion
          ? // Reduced motion: fade in place, no sliding.
            { opacity: shown }
          : {
              opacity: shown.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }),
              transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
            },
      ]}
    >
      <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={`View order, ${plural(count, 'item')}, ${formatRupees(total)}`} style={(pressed) => [styles.bar, pressed && { backgroundColor: colors.redPressed }]}>
        <View style={styles.countBox}>
          <Txt size={15} weight="bold" color={colors.red} tabular>
            {count}
          </Txt>
        </View>
        <View style={styles.mid}>
          <Txt size={12} color="#FFFFFF" style={{ opacity: 0.85 }}>
            {count === 1 ? '1 item' : `${count} items`}
          </Txt>
          <Txt size={17} weight="semibold" color="#FFFFFF" tabular>
            {formatRupees(total)}
          </Txt>
        </View>
        <Txt size={15} weight="semibold" color="#FFFFFF">
          View order
        </Txt>
        <Icon name="chevron-right" size={20} color="#FFFFFF" strokeWidth={2.4} />
      </PressScale>
    </Animated.View>
  );
}

const styles = themedStyles(() => ({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.red,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    height: 62,
    ...shadow,
  },
  countBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mid: {
    flex: 1,
  },
}));
