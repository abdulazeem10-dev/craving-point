import { View } from 'react-native';

import { colors } from '../../theme';
import { Txt } from '../Txt';
import type { ColorFieldProps } from './ColorField';

export function ColorField({ label, value, onChange }: ColorFieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} weight="semibold">
        {label}
      </Txt>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: 64,
          height: 44,
          padding: 4,
          borderRadius: 8,
          border: `1px solid ${colors.line}`,
          background: colors.surface,
          cursor: 'pointer',
        }}
      />
    </View>
  );
}
