import { Easing, Platform } from 'react-native';

/**
 * Motion tokens. The built-in easings are too soft, so these are stronger custom curves.
 * Rule of thumb: things entering or leaving use `out` (or `drawer` for sheets);
 * things moving on screen use `inOut`. Nothing in the UI uses ease-in.
 */
export const ease = {
  /** Strong ease-out: instant response, gentle landing. Press feedback, bars, popovers. */
  out: Easing.bezier(0.23, 1, 0.32, 1),
  /** Strong ease-in-out: for elements moving from one place to another on screen. */
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
  /** iOS-like sheet curve (Ionic / Vaul). Bottom sheets in and out. */
  drawer: Easing.bezier(0.32, 0.72, 0, 1),
};

/** Durations in ms. Exits are always quicker than entrances. */
export const duration = {
  pressIn: 110,
  pressOut: 160,
  barIn: 260,
  barOut: 180,
  sheetIn: 320,
  sheetOut: 220,
  cardIn: 240,
  cardOut: 170,
};

/** The native driver isn't available on web. */
export const nativeDriver = Platform.OS !== 'web';
