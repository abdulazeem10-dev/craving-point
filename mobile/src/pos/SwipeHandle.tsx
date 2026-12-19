import { useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, Extrapolation } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { Fonts } from '../theme';
import { usePosTheme } from './theme';
import { PosIcon } from './icons';

// Drag-left-to-confirm control (website .pos-swipe-track).
// The drag runs on the UI thread (gesture-handler + Reanimated), so the handle follows the finger without lag.
// The whole track is the touch area, a fast flick also commits, and the phone gives a tick when it commits.
// onCommit returns true when the action went through; false snaps the handle back.
//   variant "bar":     full-width pill with the label inside (cart checkout)
//   variant "compact": small square track next to an order row (takeaway / delivery hub)
type Props = {
  label: string;
  onCommit: () => Promise<boolean> | boolean;
  variant?: 'bar' | 'compact';
  tapToCommit?: boolean;
};

const SPRING = { damping: 20, stiffness: 260, mass: 0.6 };

export function SwipeHandle({ label, onCommit, variant = 'compact', tapToCommit = false }: Props) {
  const C = usePosTheme();
  const bar = variant === 'bar';
  const HANDLE = bar ? 48 : 56;
  const HEIGHT = bar ? 56 : 54;
  const INSET = bar ? 4 : 0;

  const x = useSharedValue(0); // handle offset, 0 … -max
  const max = useSharedValue(bar ? 200 : 48);
  const busy = useSharedValue(false);
  const commitRef = useRef(onCommit);
  useLayoutEffect(() => {
    commitRef.current = onCommit;
  });

  const onLayout = (e: LayoutChangeEvent) => {
    max.value = Math.max(40, e.nativeEvent.layout.width - HANDLE - INSET * 2);
  };

  // Runs on the JS thread once the handle has reached the end.
  const runCommit = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    let ok = false;
    try {
      ok = Boolean(await commitRef.current());
    } catch {
      ok = false;
    }
    // On success the row/screen usually goes away; snap back anyway in case it stays on screen.
    x.value = withTiming(0, { duration: ok ? 380 : 220 }, () => {
      busy.value = false;
    });
  };
  const nudge = () => {
    Haptics.selectionAsync().catch(() => {});
  };

  const finish = () => {
    'worklet';
    busy.value = true;
    x.value = withTiming(-max.value, { duration: 120 });
    scheduleOnRN(runCommit);
  };

  const pan = usePanGesture({
    activeOffsetX: [-6, 6], // starts as soon as the finger moves sideways…
    failOffsetY: [-16, 16], // …but a vertical move still scrolls the list
    onUpdate: (e) => {
      'worklet';
      if (busy.value) return;
      const t = e.translationX;
      x.value = t > 0 ? Math.min(10, t * 0.2) : Math.max(-max.value, t);
    },
    onDeactivate: (e) => {
      'worklet';
      if (busy.value) return;
      const progress = -x.value / max.value;
      if (progress >= 0.5 || (progress >= 0.2 && e.velocityX < -700)) finish();
      else x.value = withSpring(0, SPRING);
    },
  });

  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (busy.value || e.canceled) return;
      if (tapToCommit) {
        finish();
        return;
      }
      // a tap only hints which way to drag
      x.value = withSequence(withTiming(-Math.min(22, max.value * 0.3), { duration: 110 }), withSpring(0, SPRING));
      scheduleOnRN(nudge);
    },
  });

  const gesture = useExclusiveGestures(pan, tap);

  const handleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const fillStyle = useAnimatedStyle(() => ({ width: Math.max(0, -x.value) + HANDLE + INSET }));
  const fillTextStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-x.value, [0, max.value * 0.35, max.value], [0, 0.4, 1], Extrapolation.CLAMP),
  }));
  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-x.value, [0, max.value * 0.5], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        onLayout={onLayout}
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Drag left to confirm"
        accessibilityActions={[{ name: 'activate', label }]}
        onAccessibilityAction={() => {
          busy.value = true;
          runCommit();
        }}
        style={[
          s.track,
          { height: HEIGHT, backgroundColor: C.redSoft, borderRadius: bar ? HEIGHT / 2 : 16 },
          bar ? { flex: 1, borderWidth: 1.5, borderColor: C.red } : { width: 104 },
        ]}
      >
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.center, { paddingRight: HANDLE + INSET, paddingLeft: 12 }, hintStyle]}>
          {bar ? (
            <Text style={[s.barLabel, { color: C.red }]} numberOfLines={1}>‹ {label}</Text>
          ) : (
            <Text style={[s.chevrons, { color: C.red }]}>‹ ‹ ‹</Text>
          )}
        </Animated.View>

        <Animated.View pointerEvents="none" style={[s.fill, { backgroundColor: C.red, borderRadius: bar ? HEIGHT / 2 : 16 }, fillStyle]}>
          <Animated.Text style={[s.fillText, { paddingRight: HANDLE }, fillTextStyle]} numberOfLines={1}>{bar ? `✓ ${label}` : '✓'}</Animated.Text>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[
            s.handle,
            bar
              ? { right: INSET, top: (HEIGHT - 3 - HANDLE) / 2, width: HANDLE, height: HANDLE, borderRadius: HANDLE / 2 }
              : { right: 0, top: 0, width: HANDLE, height: HEIGHT, borderRadius: 16 },
            { backgroundColor: C.red },
            handleStyle,
          ]}
        >
          <PosIcon name="cart" color="#fff" size={24} />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  track: { overflow: 'hidden', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  barLabel: { fontFamily: Fonts.semiBold, fontSize: 13, textAlign: 'center' },
  chevrons: { opacity: 0.45, fontSize: 15, fontFamily: Fonts.bold, letterSpacing: 2 },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  fillText: { color: '#fff', fontFamily: Fonts.bold, fontSize: 13 },
  handle: { position: 'absolute', alignItems: 'center', justifyContent: 'center', elevation: 3 },
});
