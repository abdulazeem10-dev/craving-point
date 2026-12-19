import { Linking, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Customer } from '../store/orderStore';
import { colors, radius, shadow, themedStyles } from '../theme';
import { formatPhone, telUrl } from '../utils/phone';
import { PressScale } from './AppButton';
import { Icon } from './Icon';
import { Txt } from './Txt';

interface Props {
  customer: Customer | null | undefined;
  /** Opens the customer form. Without it the card is read-only. */
  onEdit?: () => void;
  /** Show a Call button next to the number. */
  canCall?: boolean;
  /** 'card' sits on the grey page; 'plain' sits inside another white card. */
  variant?: 'card' | 'plain';
  style?: StyleProp<ViewStyle>;
}

/** "Deliver to": name, phone and address of a delivery. Empty, it asks for them. */
export function CustomerCard({ customer, onEdit, canCall = false, variant = 'card', style }: Props) {
  if (!customer) {
    if (!onEdit) {
      return (
        <View style={[styles.plainMissing, style]}>
          <Txt size={13} color={colors.muted}>
            No customer details.
          </Txt>
        </View>
      );
    }
    return (
      <PressScale
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel="Add customer details"
        outerStyle={style}
        style={(pressed) => [styles.empty, pressed && { backgroundColor: colors.redTint }]}
      >
        <View style={styles.emptyIcon}>
          <Icon name="person" size={22} color={colors.red} />
        </View>
        <View style={styles.flex}>
          <Txt size={15} weight="semibold" color={colors.red}>
            Add customer details
          </Txt>
          <Txt size={12} color={colors.muted}>
            Phone and address for the delivery
          </Txt>
        </View>
        <Icon name="chevron-right" size={18} color={colors.red} />
      </PressScale>
    );
  }

  return (
    <View style={[variant === 'card' ? styles.card : styles.plain, style]}>
      <View style={styles.head}>
        <Txt size={11} weight="semibold" color={colors.red} style={styles.kicker}>
          DELIVER TO
        </Txt>
        {onEdit ? (
          <Pressable
            onPress={onEdit}
            accessibilityRole="button"
            accessibilityLabel="Edit customer details"
            hitSlop={10}
            style={({ pressed }) => [styles.edit, pressed && { backgroundColor: colors.redTint }]}
          >
            <Txt size={13} weight="semibold" color={colors.red}>
              Edit
            </Txt>
          </Pressable>
        ) : null}
      </View>
      {customer.name ? (
        <Txt size={16} weight="semibold" numberOfLines={1}>
          {customer.name}
        </Txt>
      ) : null}
      <View style={styles.row}>
        <Icon name="phone" size={16} color={colors.muted} />
        <Txt size={14} tabular style={styles.flex} selectable>
          {formatPhone(customer.phone)}
        </Txt>
        {canCall ? (
          <Pressable
            onPress={() => Linking.openURL(telUrl(customer.phone)).catch(() => {})}
            accessibilityRole="button"
            accessibilityLabel={`Call ${formatPhone(customer.phone)}`}
            hitSlop={6}
            style={({ pressed }) => [styles.call, pressed && { backgroundColor: colors.redTintPressed }]}
          >
            <Icon name="phone" size={14} color={colors.red} strokeWidth={2.2} />
            <Txt size={12} weight="semibold" color={colors.red}>
              Call
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <View style={[styles.row, styles.addressRow]}>
        <Icon name="pin" size={16} color={colors.muted} />
        <Txt size={14} style={styles.flex} selectable>
          {customer.address}
        </Txt>
      </View>
    </View>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 14,
    gap: 4,
    ...shadow,
  },
  plain: {
    gap: 4,
  },
  plainMissing: {
    paddingVertical: 4,
  },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.red,
    backgroundColor: colors.surface,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 24,
  },
  kicker: {
    letterSpacing: 1.2,
  },
  edit: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: -6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addressRow: {
    alignItems: 'flex-start',
    // Nudge the pin onto the first line of a multi-line address.
    paddingTop: 2,
  },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: colors.redTint,
  },
}));
