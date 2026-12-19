import { Text, type TextProps, type TextStyle } from 'react-native';

import { colors, fonts } from '../theme';

type Weight = keyof typeof fonts;

export interface TxtProps extends TextProps {
  size?: number;
  weight?: Weight;
  color?: string;
  align?: TextStyle['textAlign'];
  /** Use tabular numbers so prices and quantities don't jiggle. */
  tabular?: boolean;
}

/** Poppins text. Line height is set from size so mixed sizes line up. */
export function Txt({
  size = 15,
  weight = 'regular',
  color = colors.ink,
  align,
  tabular,
  style,
  ...rest
}: TxtProps) {
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: fonts[weight],
          fontSize: size,
          lineHeight: Math.round(size * 1.4),
          color,
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}
