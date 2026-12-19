import { useThemeStore } from '../store/themeStore';

// Same tokens as the website's --pos-* CSS variables (frontend/pos-ui.css).
export const DARK = {
  bg: '#0f0f0f', card: '#1a1a1a', border: '#2d2d2d', red: '#e63946', redHover: '#f94444', redSoft: '#3d1a1f',
  ink: '#ffffff', muted: '#a8a8a8', zero: '#5a5a5a', green: '#22c55e', greenSoft: '#14301f', amber: '#f59e0b', overlay: 'rgba(0,0,0,0.7)',
};
export const LIGHT = {
  bg: '#f0f0f0', card: '#ffffff', border: '#e5e3e0', red: '#d92e2e', redHover: '#c42525', redSoft: '#fdecec',
  ink: '#1a1a1a', muted: '#78716c', zero: '#b5b0ab', green: '#16a34a', greenSoft: '#dcfce7', amber: '#d97706', overlay: 'rgba(0,0,0,0.5)',
};
export type PosPalette = typeof DARK;

export function usePosTheme(): PosPalette & { isDark: boolean } {
  const isDark = useThemeStore((s) => s.isDark);
  return { ...(isDark ? DARK : LIGHT), isDark };
}
