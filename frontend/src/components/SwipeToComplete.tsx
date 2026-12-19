import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { Platform, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { colors, radius, shadow, themedStyles } from '../theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const HANDLE_W = 62;
/** Pointed left edge of the handle, like the sketch. */
const TIP = 14;
/** Let go past this share of the track (momentum included) and it completes. */
const COMMIT_AT = 0.55;
/**
 * A finger that stopped this long before lifting has no fling left. The gesture's reported velocity
 * can still hold the speed from before the pause, which used to complete a slow half-drag.
 */
const STILL_MS = 80;

/** Where a flick would come to rest. A firm flick completes, a lazy one springs back. */
function project(velocity: number) {
  'worklet';
  const rate = 0.995;
  return ((velocity / 1000) * rate) / (1 - rate);
}

/** Dragging the wrong way resists instead of stopping dead. */
function rubberband(overshoot: number, dimension: number) {
  'worklet';
  const c = 0.55;
  return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
}

const buzz = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

interface Props {
  /** Row content, left of the handle. */
  children: ReactNode;
  /** Revealed on the red fill as the handle moves, e.g. "Complete order". */
  label: string;
  /** Runs once the handle reaches the end. Return false (or resolve false) to send it back. */
  onCommit: () => boolean | void | Promise<boolean | void>;
  disabled?: boolean;
  height?: number;
  accessibilityLabel: string;
}

/**
 * A row with a cart handle on the right that is dragged left to finish something.
 * Runs on the UI thread: the handle follows the finger 1:1, a flick is enough,
 * and letting go short of the end springs it home with the finger's velocity.
 */
export function SwipeToComplete({ children, label, onCommit, disabled = false, height = 72, accessibilityLabel }: Props) {
  const x = useSharedValue(0); // handle offset: 0 at rest, -travel at the end
  const start = useSharedValue(0);
  const travel = useSharedValue(0);
  // Where and when the finger last really moved (1 px or more), to tell a flick from a pause.
  const lastX = useSharedValue(0);
  const lastMoveAt = useSharedValue(0);
  const reduced = useReducedMotion();

  const onCommitRef = useRef(onCommit);
  useEffect(() => {
    onCommitRef.current = onCommit;
  });

  const commit = useCallback(async () => {
    let ok: boolean | void = true;
    try {
      ok = await onCommitRef.current();
    } catch {
      ok = false;
    }
    if (ok === false) x.set(withSpring(0, { duration: 400, dampingRatio: 1 }));
  }, [x]);

  const pan = usePanGesture({
    enabled: !disabled,
    // Declare the axis so the handle never steals a vertical scroll.
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: () => {
      'worklet';
      // Grabbed mid-spring: continue from where it is, not from 0.
      cancelAnimation(x);
      start.set(x.get());
      lastX.set(x.get());
      lastMoveAt.set(performance.now());
    },
    onUpdate: (e) => {
      'worklet';
      const raw = start.get() + e.translationX;
      const next = raw > 0 ? rubberband(raw, HANDLE_W) : Math.max(-travel.get(), raw);
      // Sub-pixel jitter from a resting finger doesn't count as moving.
      if (Math.abs(next - lastX.get()) >= 1) {
        lastX.set(next);
        lastMoveAt.set(performance.now());
      }
      x.set(next);
    },
    onDeactivate: (e) => {
      'worklet';
      const max = travel.get();
      // Held still before letting go: distance alone decides, and nothing is flung back either.
      const velocity = performance.now() - lastMoveAt.get() > STILL_MS ? 0 : e.velocityX;
      const projected = x.get() + project(velocity);
      if (!e.canceled && max > 0 && projected < -max * COMMIT_AT) {
        scheduleOnRN(buzz);
        x.set(
          withTiming(-max, { duration: 160, easing: EASE_OUT }, () => {
            scheduleOnRN(commit);
          }),
        );
      } else {
        x.set(withSpring(0, { duration: 400, dampingRatio: reduced ? 1 : 0.8, velocity }));
      }
    },
  });

  // A plain tap on the handle nudges it left once, to show that it moves.
  const tap = useTapGesture({
    enabled: !disabled,
    onActivate: () => {
      'worklet';
      if (reduced) return;
      x.set(
        withSequence(
          withTiming(-22, { duration: 140, easing: EASE_OUT }),
          withSpring(0, { duration: 450, dampingRatio: 0.55 }),
        ),
      );
    },
  });

  const gesture = useExclusiveGestures(pan, tap);

  const handleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  // The fill starts under the middle of the handle and grows left with it.
  const fillStyle = useAnimatedStyle(() => {
    const t = travel.get();
    return { opacity: t > 0 ? 1 : 0, transform: [{ translateX: t + x.get() + HANDLE_W / 2 }] };
  });
  // Counter-move the label so it stays put and the fill uncovers it, like a mask.
  const labelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -(travel.get() + x.get() + HANDLE_W / 2) }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    travel.set(Math.max(0, e.nativeEvent.layout.width - HANDLE_W));
  };

  return (
    <View style={[styles.shadow, { height }]}>
      <View style={styles.track} onLayout={onLayout}>
        <View style={[styles.content, { paddingRight: HANDLE_W + 8 }]}>{children}</View>

        <Animated.View pointerEvents="none" style={[styles.fill, fillStyle]}>
          <Animated.View style={[styles.labelWrap, { paddingRight: HANDLE_W }, labelStyle]}>
            <Icon name="check" size={20} color="#FFFFFF" strokeWidth={2.6} />
            <Txt size={15} weight="semibold" color="#FFFFFF" numberOfLines={1}>
              {label}
            </Txt>
          </Animated.View>
        </Animated.View>

        <GestureDetector gesture={gesture}>
          <Animated.View
            style={[styles.handle, handleStyle]}
            accessible
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityHint="Drag left to complete"
            accessibilityState={{ disabled }}
            accessibilityActions={[{ name: 'activate', label: accessibilityLabel }]}
            onAccessibilityAction={() => {
              if (!disabled) commit();
            }}
          >
            <Svg width={HANDLE_W} height={height} style={styles.handleSvg}>
              <Path
                d={`M${TIP} 0 H${HANDLE_W} V${height} H${TIP} L2 ${height / 2 + 6} Q0 ${height / 2} 2 ${height / 2 - 6} Z`}
                fill={disabled ? colors.disabled : colors.red}
              />
            </Svg>
            <View style={styles.handleIcon}>
              <Icon name="cart" size={24} color="#FFFFFF" strokeWidth={2.2} />
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

const styles = themedStyles(() => ({
  shadow: {
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    ...shadow,
  },
  track: {
    flex: 1,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.red,
    overflow: 'hidden',
  },
  labelWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  handle: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: HANDLE_W,
  },
  handleSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  handleIcon: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: TIP - 2,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
