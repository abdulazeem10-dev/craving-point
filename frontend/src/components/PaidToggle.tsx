import * as Haptics from 'expo-haptics';
import { Platform, View } from 'react-native';

import { colors, themedStyles } from '../theme';
import { PressScale } from './AppButton';
import { Txt } from './Txt';

/** P (paid, green) or NP (not paid, red outline). One tap switches. */
export function PaidToggle({ paid, onToggle, size = 52 }: { paid: boolean; onToggle: () => void; size?: number }) {
  return (
    <PressScale
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onToggle();
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: paid }}
      accessibilityLabel={paid ? 'Paid. Tap to mark as not paid' : 'Not paid. Tap to mark as paid'}
      hitSlop={6}
      style={[styles.box, { width: size, height: size }, paid ? styles.paid : styles.unpaid]}
    >
      <Txt size={paid ? 19 : 15} weight="bold" color={paid ? '#FFFFFF' : colors.red}>
        {paid ? 'P' : 'NP'}
      </Txt>
    </PressScale>
  );
}

/** Small read-only version for pop-ups and lists. */
export function PaidChip({ paid }: { paid: boolean }) {
  return (
    <View style={[styles.chip, paid ? styles.chipPaid : styles.chipUnpaid]}>
      <Txt size={12} weight="semibold" color={paid ? colors.paid : colors.red}>
        {paid ? 'Paid' : 'Not paid'}
      </Txt>
    </View>
  );
}

/** Shown in place of the paid chip once an order is cancelled. */
export function CancelledChip() {
  return (
    <View style={[styles.chip, styles.chipCancelled]}>
      <Txt size={12} weight="semibold" color={colors.muted}>
        Cancelled
      </Txt>
    </View>
  );
}

const styles = themedStyles(() => ({
  box: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paid: {
    backgroundColor: colors.paid,
  },
  unpaid: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.red,
  },
  chip: {
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipPaid: {
    backgroundColor: colors.paidTint,
  },
  chipUnpaid: {
    backgroundColor: colors.redTint,
  },
  chipCancelled: {
    backgroundColor: colors.track,
  },
}));
