import { Pressable, ScrollView, View } from 'react-native';

import type { Category, CategoryId } from '../data/menu';
import { colors, themedStyles } from '../theme';
import { CategoryIcon } from './PlateArt';
import { Txt } from './Txt';

interface Props {
  categories: Category[];
  active: CategoryId;
  onSelect: (id: CategoryId) => void;
  width: number;
  isTablet: boolean;
}

/** Narrow left index of the menu sections (scrolls when they don't all fit). */
export function CategoryRail({ categories, active, onSelect, width, isTablet }: Props) {
  return (
    <View style={[styles.rail, { width }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {categories.map((c) => {
          const on = c.id === active;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={c.label}
              onPress={() => onSelect(c.id)}
              style={({ pressed }) => [
                styles.item,
                { minHeight: isTablet ? 92 : 76 },
                on && styles.itemOn,
                pressed && !on && styles.itemPressed,
              ]}
            >
              <View style={[styles.indicator, on && styles.indicatorOn]} />
              <CategoryIcon category={c.id} color={on ? colors.red : colors.muted} size={isTablet ? 30 : 26} />
              <Txt
                size={isTablet ? 13 : 11}
                weight={on ? 'semibold' : 'medium'}
                color={on ? colors.red : colors.muted}
                align="center"
                numberOfLines={2}
                style={styles.label}
              >
                {c.label}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() => ({
  rail: {
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.line,
  },
  content: {
    paddingVertical: 6,
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  itemOn: {
    backgroundColor: colors.redTint,
  },
  itemPressed: {
    backgroundColor: colors.pressed,
  },
  indicator: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: 'transparent',
  },
  indicatorOn: {
    backgroundColor: colors.red,
  },
  label: {
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
}));
