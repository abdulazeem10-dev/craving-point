import { View } from 'react-native';

import type { OrderType } from '../store/orderStore';
import { colors, radius, themedStyles } from '../theme';
import { PressScale } from './AppButton';
import { Icon, type IconName } from './Icon';
import { PopCard } from './PopCard';
import { Txt } from './Txt';

const OPTIONS: { type: OrderType; label: string; hint: string; icon: IconName }[] = [
  { type: 'dinein', label: 'Dine In', hint: 'Pick a table', icon: 'dine-in' },
  { type: 'takeaway', label: 'Takeaway', hint: 'Go to menu', icon: 'takeaway' },
  { type: 'delivery', label: 'Delivery', hint: 'Go to menu', icon: 'delivery' },
];

interface Props {
  big: boolean;
  /** A choice was made. The caller hides this and moves on straight away (no exit animation). */
  onChoose: (type: OrderType) => void;
  onCancel: () => void;
}

/** "Dine In, Takeaway or Delivery?" asked when NEW ORDER is pressed. */
export function NewOrderChooser({ big, onChoose, onCancel }: Props) {
  return (
    <PopCard modal quick onDismiss={onCancel} maxWidth={big ? 600 : 420}>
      {(close) => (
        <View style={styles.body}>
          <View style={styles.head}>
            <View style={styles.flex}>
              <Txt size={big ? 22 : 20} weight="semibold">
                New order
              </Txt>
              <Txt size={14} color={colors.muted}>
                Dine In, Takeaway or Delivery?
              </Txt>
            </View>
            <PressScale
              onPress={() => close(onCancel)}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              hitSlop={8}
              style={(pressed) => [styles.close, pressed && { backgroundColor: colors.redTint }]}
            >
              <Icon name="close" size={22} />
            </PressScale>
          </View>
          <View style={styles.options}>
            {OPTIONS.map((o) => (
              <PressScale
                key={o.type}
                onPress={() => onChoose(o.type)}
                accessibilityRole="button"
                accessibilityLabel={`${o.label}. ${o.hint}`}
                outerStyle={styles.flex}
                style={(pressed) => [
                  styles.option,
                  { height: big ? 190 : 160 },
                  pressed && { backgroundColor: colors.redTint },
                ]}
              >
                <View style={[styles.iconRing, big && styles.iconRingBig]}>
                  <Icon name={o.icon} size={big ? 40 : 30} color="#FFFFFF" strokeWidth={2.2} />
                </View>
                <Txt size={big ? 20 : 16} weight="bold" numberOfLines={1}>
                  {o.label}
                </Txt>
                <Txt size={12} color={colors.muted} numberOfLines={1}>
                  {o.hint}
                </Txt>
              </PressScale>
            ))}
          </View>
        </View>
      )}
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  body: {
    padding: 16,
    gap: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flex: {
    flex: 1,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  options: {
    flexDirection: 'row',
    gap: 10,
  },
  option: {
    borderRadius: radius.card + 4,
    borderWidth: 2,
    borderColor: colors.red,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  iconRingBig: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
}));
