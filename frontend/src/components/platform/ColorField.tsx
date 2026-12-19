import { useState } from 'react';
import { View } from 'react-native';

import { TextField } from '../manage/TextField';

export interface ColorFieldProps {
  label: string;
  /** "#rrggbb" */
  value: string;
  onChange: (hex: string) => void;
}

/** A colour typed as its code. The website has the browser's colour picker instead. */
export function ColorField({ label, value, onChange }: ColorFieldProps) {
  const [text, setText] = useState(value);
  return (
    <View style={{ gap: 8 }}>
      <TextField
        label={label}
        value={text}
        onChangeText={(t) => {
          const hex = `#${t.replace(/[^0-9a-f]/gi, '').slice(0, 6)}`;
          setText(hex);
          if (hex.length === 7) onChange(hex.toLowerCase());
        }}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={7}
        error={text.length === 7 ? null : 'Like #b42332'}
      />
      <View style={{ height: 10, borderRadius: 5, backgroundColor: value }} />
    </View>
  );
}
