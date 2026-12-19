import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type AuthStore = {
  token: string | null;
  // "Keep me signed in on this device" (same as the website). Off: the sign-in lasts until the app is closed.
  remember: boolean;
  lastLogin: string; // login ID shown in the box next time (only when remembered)
  setToken: (token: string | null, remember?: boolean, login?: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      token: null,
      remember: true,
      lastLogin: '',
      setToken: (token, remember, login) =>
        set((s) => {
          const keep = remember ?? s.remember;
          return { token, remember: keep, lastLogin: keep ? (login ?? s.lastLogin) : '' };
        }),
      logout: () => set({ token: null }),
    }),
    {
      name: 'al-farooq-auth',
      storage: createJSONStorage(() => AsyncStorage),
      // the token is written to the phone only when "Keep me signed in" is ticked
      partialize: (s) => ({ token: s.remember ? s.token : null, remember: s.remember, lastLogin: s.lastLogin }),
    }
  )
);

// True once the saved token has been read from the phone. Reads the persist status instead of storing a
// flag in the store: a setState at startup would write to storage, which crashes the build's server render.
export function useAuthHydrated() {
  const [ready, setReady] = useState(() => useAuthStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => setReady(true));
    if (useAuthStore.persist.hasHydrated()) setReady(true);
    return unsub;
  }, []);
  return ready;
}
