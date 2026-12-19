import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Hub } from '../store/orderStore';
import { colors, themedStyles } from '../theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

const TABS: { key: Hub; label: string; icon: IconName }[] = [
  { key: 'dinein', label: 'Dine In', icon: 'dine-in' },
  { key: 'takeaway', label: 'Take Away', icon: 'takeaway' },
  { key: 'delivery', label: 'Delivery', icon: 'delivery' },
];

interface Props {
  value: Hub;
  onChange: (hub: Hub) => void;
  counts: Record<Hub, number>;
  onHome: () => void;
  big: boolean;
}

/**
 * "Dine In · 6 active | Take Away · 7 active | Delivery · 2 active" across the top. Tabs are peers:
 * switching is instant. Phones drop the icons so three labels fit.
 */
export function ModeTabs({ value, onChange, counts, onHome, big }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
      <Pressable
        onPress={onHome}
        accessibilityRole="button"
        accessibilityLabel="Home"
        hitSlop={6}
        style={({ pressed }) => [styles.home, pressed && { backgroundColor: colors.redTint }]}
      >
        <Icon name="home" size={24} />
      </Pressable>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === value;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t.label}, ${counts[t.key]} active`}
              onPress={() => onChange(t.key)}
              style={({ pressed }) => [
                styles.tab,
                { height: big ? 62 : 56, paddingHorizontal: big ? 8 : 4 },
                on ? styles.tabOn : pressed && styles.tabPressed,
                on && pressed && { backgroundColor: colors.redPressed },
              ]}
            >
              {big ? <Icon name={t.icon} size={22} color={on ? '#FFFFFF' : colors.red} /> : null}
              <View style={[styles.tabText, !big && styles.tabTextCentered]}>
                <Txt size={big ? 16 : 14} weight="semibold" color={on ? '#FFFFFF' : colors.ink} numberOfLines={1}>
                  {t.label}
                </Txt>
                <Txt size={12} weight="medium" color={on ? '#FFFFFF' : colors.muted} tabular numberOfLines={1} style={on && styles.subOn}>
                  {counts[t.key]} active
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = themedStyles(() => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingBottom: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  home: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  tabOn: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  tabPressed: {
    backgroundColor: colors.redTint,
  },
  tabText: {
    flexShrink: 1,
  },
  tabTextCentered: {
    alignItems: 'center',
  },
  subOn: {
    opacity: 0.88,
  },
}));
