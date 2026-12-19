import { useCallback, useEffect, type ReactNode } from 'react';
import { BackHandler, Modal, Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, shadow, themedStyles } from '../theme';
import { AppButton } from './AppButton';
import { Txt } from './Txt';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Animates the card out, then runs `after`. */
export type CloseFn = (after?: () => void) => void;

interface Props {
  children: (close: CloseFn) => ReactNode;
  /** Runs after the card has left, when closed by the backdrop or the back button. */
  onDismiss: () => void;
  maxWidth?: number;
  /** Draw above the whole screen in a Modal (for dialogs opened from inside a screen). */
  modal?: boolean;
  /** Shorter timings for something opened many times a day. */
  quick?: boolean;
  /** Drawn under the card's bottom edge (e.g. a Cancel tab). Moves and fades with the card. */
  below?: (close: CloseFn) => ReactNode;
}

/**
 * Centred card over a dimmed backdrop. Not tied to an edge, so it keeps its centre
 * origin: fades in from 96% (never from nothing), and leaves faster than it came.
 * Reduced motion: fade only.
 */
export function PopCard({ children, onDismiss, maxWidth = 460, modal = false, quick = false, below }: Props) {
  const insets = useSafeAreaInsets();
  const p = useSharedValue(0);
  const reduced = useReducedMotion();
  /** Guards against a second close (double tap) while the first is running. */
  const closing = useSharedValue(false);

  useEffect(() => {
    p.set(withTiming(1, { duration: quick ? 160 : 220, easing: EASE_OUT }));
  }, [p, quick]);

  const close = useCallback<CloseFn>(
    (after) => {
      if (closing.get()) return;
      closing.set(true);
      const done = () => after?.();
      p.set(
        withTiming(0, { duration: quick ? 120 : 160, easing: EASE_OUT }, () => {
          scheduleOnRN(done);
        }),
      );
    },
    [p, closing, quick],
  );

  const dismiss = useCallback(() => close(onDismiss), [close, onDismiss]);

  useEffect(() => {
    if (modal) return; // a Modal gets the back button through onRequestClose
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  }, [dismiss, modal]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: p.get() }));
  const cardStyle = useAnimatedStyle(() =>
    reduced ? { opacity: p.get() } : { opacity: p.get(), transform: [{ scale: 0.96 + 0.04 * p.get() }] },
  );

  const body = (
    <View style={styles.root}>
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable style={styles.fill} onPress={dismiss} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <View
        style={[styles.center, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.cardWrap, { maxWidth }, cardStyle]} accessibilityViewIsModal>
          <View style={styles.card}>{children(close)}</View>
          {below?.(close)}
        </Animated.View>
      </View>
    </View>
  );

  if (!modal) return body;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
      {body}
    </Modal>
  );
}

interface ConfirmProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Yes / no question in a pop-up card. The main action sits on top, full width. */
export function ConfirmDialog({ title, message, confirmLabel, cancelLabel = 'Cancel', onConfirm, onCancel }: ConfirmProps) {
  return (
    <PopCard modal onDismiss={onCancel} maxWidth={380}>
      {(close) => (
        <View style={styles.dialog}>
          <Txt size={18} weight="semibold">
            {title}
          </Txt>
          <Txt size={14} color={colors.muted} style={styles.message}>
            {message}
          </Txt>
          <AppButton label={confirmLabel} onPress={() => close(onConfirm)} height={52} fontSize={15} />
          <AppButton label={cancelLabel} variant="outline" onPress={() => close(onCancel)} height={50} fontSize={15} />
        </View>
      )}
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrim,
  },
  fill: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  cardWrap: {
    width: '100%',
    maxHeight: '100%',
  },
  card: {
    width: '100%',
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    ...shadow,
  },
  dialog: {
    padding: 20,
    gap: 10,
  },
  message: {
    marginBottom: 8,
  },
}));
