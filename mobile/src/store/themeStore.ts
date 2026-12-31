import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeStore = {
  isDark: boolean;
  toggle: () => void;
};

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      isDark: false,
      toggle: () => set(s => ({ isDark: !s.isDark })),
    }),
    {
      // A fresh key makes the Craving Point app start in AWN's light palette, even
      // when an older install saved the former dark default under al-farooq-theme.
      name: 'craving-point-theme',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
