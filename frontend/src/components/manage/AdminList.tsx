import type { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';

import { colors, radius, shadow, themedStyles } from '../../theme';
import { Icon, type IconName } from '../Icon';
import { Txt } from '../Txt';

/** Grey capital heading over a card of rows, as on the Admin page. */
export function AdminSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt size={11} weight="semibold" color={colors.muted} style={styles.heading} accessibilityRole="header">
        {title.toUpperCase()}
      </Txt>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

/** One row that opens a page: icon in a pink circle, title, what is set now, and a chevron. */
export function AdminRow({ icon, title, detail, first, onPress }: {
  icon: IconName;
  title: string;
  detail?: string;
  first?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      style={({ pressed }) => [styles.row, !first && styles.divider, pressed && { backgroundColor: colors.redTint }]}
    >
      <View style={styles.icon}>
        <Icon name={icon} size={19} color={colors.red} />
      </View>
      <View style={styles.flex}>
        <Txt size={15} weight="semibold">{title}</Txt>
        {detail ? <Txt size={13} color={colors.muted}>{detail}</Txt> : null}
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </Pressable>
  );
}

/** One row with a switch that saves at once. */
export function AdminSwitchRow({ title, detail, value, onChange, first, disabled }: {
  title: string;
  detail?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  first?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={[styles.row, !first && styles.divider]}>
      <View style={styles.flex}>
        <Txt size={15} weight="semibold" color={disabled ? colors.muted : colors.ink}>{title}</Txt>
        {detail ? <Txt size={13} color={colors.muted}>{detail}</Txt> : null}
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: colors.red }}
      />
    </View>
  );
}

const styles = themedStyles(() => ({
  section: {
    gap: 8,
  },
  heading: {
    letterSpacing: 1.2,
    marginLeft: 2,
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    overflow: 'hidden',
    ...shadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 64,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
}));
