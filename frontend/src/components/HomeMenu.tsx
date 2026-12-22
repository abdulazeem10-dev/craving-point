import { useCallback, useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, shadow, themedStyles } from '../theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const BUTTON = 48;

export interface HomeMenuItem {
  label: string;
  icon: IconName;
  onPress: () => void;
}

interface Props {
  /** Top of the menu button, so the list opens just under it. */
  top: number;
  /** Distance of the menu button from the right edge. */
  right: number;
  /** Rows to show, top to bottom. */
  items: HomeMenuItem[];
  onClose: () => void;
}

/**
 * Drop-down from the Home menu button (three lines, top right). It grows out of the button's
 * corner, not the screen centre, and leaves faster than it came. Reduced motion: fade only.
 */
export function HomeMenu({ top, right, items, onClose }: Props) {
  const p = useSharedValue(0);
  const closing = useSharedValue(false);
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();

  useEffect(() => {
    p.set(withTiming(1, { duration: 160, easing: EASE_OUT }));
  }, [p]);

  const close = useCallback(
    (after?: () => void) => {
      if (closing.get()) return;
      closing.set(true);
      if (after) {
        onClose();
        after();
        return;
      }
      const done = () => {
        onClose();
      };
      p.set(withTiming(0, { duration: 120, easing: EASE_OUT }, () => scheduleOnRN(done)));
    },
    [p, closing, onClose],
  );

  const cardStyle = useAnimatedStyle(() =>
    reduced ? { opacity: p.get() } : { opacity: p.get(), transform: [{ scale: 0.96 + 0.04 * p.get() }] },
  );

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => close()}>
      {/* Tap anywhere outside to close. No dimming: it is a small menu, not a dialog. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Close menu" />
      <Animated.View style={[styles.card, { top: top + BUTTON + 6, right, maxHeight: height - top - BUTTON - 22 }, cardStyle]} accessibilityViewIsModal>
        <Txt size={11} weight="semibold" color={colors.faint} style={styles.kicker}>
          MENU
        </Txt>
        <ScrollView showsVerticalScrollIndicator={false}>
          {items.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => close(item.onPress)}
              accessibilityRole="menuitem"
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.redTint }]}
            >
              <Icon name={item.icon} size={20} color={colors.red} />
              <Txt size={15} weight="medium" style={styles.flex} numberOfLines={1}>
                {item.label}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  card: {
    position: 'absolute',
    width: 270,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: colors.surface,
    // It opens over white cards: a hairline keeps its edge readable.
    borderWidth: 1,
    borderColor: colors.line,
    // Grows out of the menu button above its top-right corner.
    transformOrigin: 'top right',
    ...shadow,
  },
  kicker: {
    letterSpacing: 1.2,
    paddingHorizontal: 10,
    paddingTop: 2,
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
}));
