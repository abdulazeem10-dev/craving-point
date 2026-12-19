import { View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '../store/toastStore';
import { radius, shadow, themedStyles } from '../theme';
import { Txt } from './Txt';

/** The last short message (`showToast`), over any screen. It never catches a tap. */
export function Toast() {
  const insets = useSafeAreaInsets();
  const text = useToastStore((s) => s.text);
  const id = useToastStore((s) => s.id);
  if (!text) return null;
  return (
    <View style={[styles.holder, { bottom: insets.bottom + 88 }]}>
      <Animated.View key={id} entering={FadeInDown.duration(160)} exiting={FadeOut.duration(120)} style={styles.toast} accessibilityRole="alert">
        <Txt size={14} weight="medium" color="#FFFFFF" align="center">
          {text}
        </Txt>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() => ({
  holder: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  toast: {
    maxWidth: 420,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.card,
    // Dark in both looks, so it stands out from the white cards too.
    backgroundColor: '#333333',
    ...shadow,
  },
}));
