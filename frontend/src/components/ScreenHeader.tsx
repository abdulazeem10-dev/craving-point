import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, themedStyles } from '../theme';
import { ClockLine } from './ClockLine';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backIcon?: IconName;
  right?: ReactNode;
  /** Shows a Home button in the top-right corner. */
  onHome?: () => void;
}

/** White top bar with a back button, title, optional right-side content and an optional Home button. */
export function ScreenHeader({ title, subtitle, onBack, backIcon = 'back', right, onHome }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.redTint }]}
        >
          <Icon name={backIcon} size={24} color={colors.ink} />
        </Pressable>
      ) : null}
      <View style={styles.titles}>
        <Txt size={18} weight="semibold" numberOfLines={1}>
          {title}
        </Txt>
        <ClockLine />
        {subtitle ? (
          <Txt size={13} color={colors.muted} numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
      {onHome ? (
        <Pressable
          onPress={onHome}
          accessibilityRole="button"
          accessibilityLabel="Home"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.redTint }]}
        >
          <Icon name="home" size={24} color={colors.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
    paddingHorizontal: 4,
  },
}));
