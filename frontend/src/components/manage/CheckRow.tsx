import { Pressable, View } from 'react-native';

import { colors, themedStyles } from '../../theme';
import { Icon } from '../Icon';
import { Txt } from '../Txt';

interface Props {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Tick box with its label. The whole row can be tapped. */
export function CheckRow({ label, detail, checked, onChange }: Props) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      aria-checked={checked}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <Icon name="check" size={16} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
      <View style={styles.text}>
        <Txt size={14} weight="medium">
          {label}
        </Txt>
        {detail ? (
          <Txt size={12} color={colors.muted}>
            {detail}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: {
    borderColor: colors.red,
    backgroundColor: colors.red,
  },
  text: {
    flex: 1,
  },
}));
