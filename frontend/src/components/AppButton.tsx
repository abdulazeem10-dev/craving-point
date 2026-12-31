import { useState, type ReactNode } from 'react';
import { Animated, Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { duration, ease, nativeDriver } from '../motion';
import { colors, radius, themedStyles } from '../theme';
import { Txt } from './Txt';

/** Wraps any pressable content with a quick scale-down while pressed. */
export function PressScale({
  children,
  style,
  scaleTo = 0.97,
  outerStyle,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  /** Layout style for the touch area itself (flex, width). */
  outerStyle?: StyleProp<ViewStyle>;
  children: ReactNode | ((pressed: boolean) => ReactNode);
  style?: StyleProp<ViewStyle> | ((pressed: boolean) => StyleProp<ViewStyle>);
  scaleTo?: number;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  // Timing on the native thread, strong ease-out: the press registers on the first frame.
  const to = (v: number, d: number) =>
    Animated.timing(scale, { toValue: v, duration: d, easing: ease.out, useNativeDriver: nativeDriver }).start();

  return (
    <Pressable
      {...rest}
      style={outerStyle}
      onPressIn={(e) => {
        to(scaleTo, duration.pressIn);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1, duration.pressOut);
        rest.onPressOut?.(e);
      }}
    >
      {({ pressed }) => (
        <Animated.View
          style={[typeof style === 'function' ? style(pressed) : style, { transform: [{ scale }] }]}
        >
          {typeof children === 'function' ? children(pressed) : children}
        </Animated.View>
      )}
    </Pressable>
  );
}

type Variant = 'solid' | 'outline' | 'light' | 'grey' | 'green' | 'greenSolid' | 'yellow';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: Variant;
  height?: number;
  fontSize?: number;
  left?: ReactNode;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AppButton({
  label,
  variant = 'solid',
  height = 52,
  fontSize = 16,
  left,
  right,
  style,
  disabled,
  ...rest
}: Props) {
  const textColor = variant === 'solid' || variant === 'greenSolid' ? '#FFFFFF' : variant === 'grey' ? colors.muted : variant === 'green' ? colors.greenInk : variant === 'yellow' ? colors.yellowInk : colors.red;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      {...rest}
      outerStyle={style}
      style={(pressed) => [
        styles.base,
        { height, minHeight: height },
        variant === 'solid' && { backgroundColor: pressed ? colors.redPressed : colors.red },
        variant === 'outline' && {
          backgroundColor: pressed ? colors.redTint : colors.surface,
          borderWidth: 1.5,
          borderColor: colors.red,
        },
        variant === 'light' && { backgroundColor: pressed ? colors.redTintPressed : colors.redTint },
        variant === 'grey' && { backgroundColor: pressed ? colors.tile : colors.surface, borderWidth: 1.5, borderColor: colors.line },
        variant === 'green' && { backgroundColor: pressed ? colors.greenPressed : colors.greenTint, borderWidth: 1.5, borderColor: colors.greenLine },
        variant === 'greenSolid' && { backgroundColor: pressed ? colors.greenInk : colors.paid },
        variant === 'yellow' && { backgroundColor: pressed ? colors.yellowPressed : colors.yellowLine },
        disabled && styles.disabled,
      ]}
    >
      {left ? <View style={styles.side}>{left}</View> : null}
      <Txt size={fontSize} weight="semibold" color={textColor} numberOfLines={1}>
        {label}
      </Txt>
      {right ? <View style={styles.side}>{right}</View> : null}
    </PressScale>
  );
}

const styles = themedStyles(() => ({
  base: {
    borderRadius: radius.button,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  side: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
}));
