import { DEFAULT_SETTINGS, usePlatform } from '../../store/platformStore';
import { useThemeStore } from '../../store/themeStore';
import { colors } from '../../theme';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `share` (0 to 1) of colour `a` over colour `b`. */
export function mix(a: string, share: number, b: string): string {
  const [x, y] = [channels(a), channels(b)];
  return `#${x.map((v, i) => Math.round(v * share + y[i] * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

/** Text colour that can be read on `hex`. */
export function textOn(hex: string): string {
  const [r, g, b] = channels(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#1E1E1E' : '#FFFFFF';
}

/** The colours chosen under Platform customization, with the tints made from them. */
export function useLook() {
  const settings = usePlatform((s) => s.settings) ?? DEFAULT_SETTINGS;
  const dark = useThemeStore((s) => s.dark);
  const { accent, primary, sidebar, button } = settings;
  return {
    settings,
    accent,
    primary,
    sidebar,
    button,
    /** The accent as text: lighter at night, so it can be read. */
    accentText: dark ? mix(accent, 0.5, '#FFFFFF') : accent,
    tint: mix(accent, dark ? 0.22 : 0.08, colors.surface),
    edge: mix(accent, 0.25, colors.line),
  };
}
