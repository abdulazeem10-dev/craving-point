import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { validSession } from '../api/client';

interface AuthState {
  token: string | null;
  /** "Keep me signed in". Off: the sign-in lasts until the app or the tab is closed. */
  remember: boolean;
  /** Filled in on the sign-in page next time. Only kept with "Keep me signed in". */
  lastLogin: string;
  signIn: (token: string, remember: boolean, login: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      remember: true,
      lastLogin: '',
      signIn: (token, remember, login) => set({ token, remember, lastLogin: remember ? login : '' }),
      clear: () => set({ token: null }),
    }),
    {
      name: 'alfarooq-pos/auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ token: s.remember ? s.token : null, remember: s.remember, lastLogin: s.lastLogin }),
      onRehydrateStorage: () => (state) => {
        if (state?.token && !validSession(state.token)) state.clear();
      },
    },
  ),
);

export const currentToken = () => useAuthStore.getState().token;
