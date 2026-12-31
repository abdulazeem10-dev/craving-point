import { useThemeStore } from '../store/themeStore';

// Same tokens as the website's --pos-* CSS variables (frontend/pos-ui.css).
export const DARK = {
  bg: '#121212', card: '#1e1e1e', border: '#3a3a3a', red: '#e23a3f', redHover: '#c42f34', redSoft: '#3a1e1f',
  ink: '#f1f1f1', muted: '#a8a8a8', zero: '#8a8a8a', green: '#3fa552', greenSoft: '#16301d', amber: '#f2d37a', overlay: 'rgba(0,0,0,0.6)',
};
export const LIGHT = {
  bg: '#f0f0f0', card: '#ffffff', border: '#dadada', red: '#d92e2e', redHover: '#b82424', redSoft: '#fbe8e8',
  ink: '#1e1e1e', muted: '#6b6b6b', zero: '#9a9a9a', green: '#2e8b3e', greenSoft: '#e3f2e5', amber: '#c98a12', overlay: 'rgba(20,20,20,0.45)',
};
export type PosPalette = typeof DARK;

export function usePosTheme(): PosPalette & { isDark: boolean } {
  const isDark = useThemeStore((s) => s.isDark);
  return { ...(isDark ? DARK : LIGHT), isDark };
}
