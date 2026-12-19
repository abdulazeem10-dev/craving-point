import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { VariantKey } from '../data/menu';
import { colors } from '../theme';

interface Props {
  variant: VariantKey;
  size?: number;
}

/**
 * Indian food-type mark: a square outline with a symbol inside.
 * Veg = dot, Non-veg = triangle, Egg = egg shape. 'regular' draws nothing.
 */
export function FoodMark({ variant, size = 16 }: Props) {
  if (variant === 'regular') return null;
  const c = colors[variant];
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessibilityLabel={variant}>
      <Rect x="0.9" y="0.9" width="14.2" height="14.2" rx="2.2" fill="#FFFFFF" stroke={c} strokeWidth="1.6" />
      {variant === 'veg' && <Circle cx="8" cy="8" r="3.6" fill={c} />}
      {variant === 'nonveg' && <Path d="M8 3.9 L12.4 11.6 L3.6 11.6 Z" fill={c} />}
      {variant === 'egg' && <Ellipse cx="8" cy="8.5" rx="3.2" ry="4" fill={c} />}
    </Svg>
  );
}
