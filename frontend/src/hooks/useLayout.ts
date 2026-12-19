import { useWindowDimensions } from 'react-native';

/** Phone vs tablet sizing. Tablets are 600dp wide or more in portrait. */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;
  return {
    width,
    height,
    isTablet,
    /** Minimum touch target. */
    hit: isTablet ? 56 : 48,
    /** Category rail width on the menu screen. */
    railWidth: isTablet ? 108 : 76,
    /** Side padding for screens. */
    gutter: isTablet ? 24 : 16,
    /** Content stops growing past this on very wide screens. */
    maxContent: 760,
  };
}
