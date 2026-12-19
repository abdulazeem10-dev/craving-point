import { Platform, StyleSheet, type ViewStyle } from 'react-native';

const LIGHT = {
  bg: '#F0F0F0',
  surface: '#FFFFFF',
  red: '#D92E2E',
  redPressed: '#B82424',
  redTint: '#FBE8E8',
  redTintPressed: '#F4CFCF',
  ink: '#1E1E1E',
  muted: '#6B6B6B',
  faint: '#9A9A9A',
  line: '#DADADA',
  /** Behind food pictures. */
  tile: '#F6F6F6',
  pressed: '#F7F7F7',
  /** Quiet grey fill: chips and hairlines. */
  track: '#ECECEC',
  trackSoft: '#F2F2F2',
  /** Dashes on the bill. */
  dash: '#BDBDBD',
  disabled: '#C9C9C9',
  scrim: 'rgba(20, 20, 20, 0.45)',
  /** Order marked as paid (P). */
  paid: '#2E8B3E',
  paidTint: '#E3F2E5',
  /** Needs attention soon, but nothing is wrong yet. */
  amber: '#A86A00',
  amberTint: '#FBF0DA',
  // Food marks only
  veg: '#2E8B3E',
  egg: '#C98A12',
  nonveg: '#D92E2E',
};

export type Palette = typeof LIGHT;

/** Night mode. Same palette as the first Al-Farooq POS. */
const DARK: Palette = {
  bg: '#0F0F0F',
  surface: '#1A1A1A',
  red: '#E63946',
  redPressed: '#C42E3A',
  redTint: '#3D1A1F',
  redTintPressed: '#54242B',
  ink: '#FFFFFF',
  muted: '#A8A8A8',
  faint: '#7D7D7D',
  line: '#333333',
  tile: '#242424',
  pressed: '#242424',
  track: '#2D2D2D',
  trackSoft: '#242424',
  dash: '#4A4A4A',
  disabled: '#4A4A4A',
  scrim: 'rgba(0, 0, 0, 0.7)',
  paid: '#2FA55A',
  paidTint: '#14301F',
  amber: '#F5B03E',
  amberTint: '#3A2B10',
  veg: '#35B866',
  egg: '#F0A92B',
  nonveg: '#E63946',
};

/**
 * The colours in use now. Read them while rendering, or inside `themedStyles`:
 * switching day / night replaces the values and the app is drawn again (see `store/themeStore.ts`).
 */
export const colors: Palette = { ...LIGHT };

let dark = false;

export function applyScheme(nextDark: boolean) {
  dark = nextDark;
  Object.assign(colors, dark ? DARK : LIGHT);
}

/** Like `StyleSheet.create`, for styles that use `colors`: made once for day and once for night. */
export function themedStyles<T extends Parameters<typeof StyleSheet.create>[0]>(make: () => T): T {
  let day: Readonly<T> | undefined;
  let night: Readonly<T> | undefined;
  const current = () => (dark ? (night ??= StyleSheet.create(make())) : (day ??= StyleSheet.create(make())));
  return new Proxy({} as T, { get: (_, name) => current()[name as keyof T] });
}

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const radius = {
  card: 12,
  button: 10,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** One soft shadow, used for cards and sheets. */
export const shadow: ViewStyle = Platform.select<ViewStyle>({
  web: { boxShadow: '0 2px 10px rgba(0,0,0,0.08)' } as ViewStyle,
  default: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
})!;

export const shadowLifted: ViewStyle = Platform.select<ViewStyle>({
  web: { boxShadow: '0 -4px 24px rgba(0,0,0,0.12)' } as ViewStyle,
  default: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
})!;
