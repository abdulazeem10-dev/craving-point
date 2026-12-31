import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { applyScheme, colors } from '../theme';

interface ThemeState {
  dark: boolean;
  toggle: () => void;
}

function apply(dark: boolean) {
  applyScheme(dark);
  if (Platform.OS === 'web') {
    // The page behind the app, the scroll bars and the browser's own controls.
    if (typeof document === 'undefined') return;
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.body.style.backgroundColor = colors.bg;
  } else {
    Appearance.setColorScheme(dark ? 'dark' : 'light');
  }
}

/** Day or night look, chosen with the sun / moon button and remembered on this device. */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      dark: false,
      toggle: () => {
        const dark = !get().dark;
        apply(dark);
        set({ dark });
      },
    }),
    {
      // Keep Craving Point's saved look separate from the Al-Farooq source app.
      // New browser installs then open in the light AWN palette by default.
      name: 'craving-point/theme',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ dark: s.dark }),
      onRehydrateStorage: () => (s) => apply(s?.dark ?? false),
    },
  ),
);
