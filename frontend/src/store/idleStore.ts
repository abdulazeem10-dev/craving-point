import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { accountKey, claimsOf } from '../api/client';
import { currentToken } from './authStore';

interface IdleState {
  minutes: number;
  lastActivity: number;
  locked: boolean;
  lockOwner: string | null;
  lockLogin: string;
  setMinutes: (minutes: number) => void;
}
export const useIdleStore = create<IdleState>()(persist(set => ({
  minutes: 5, lastActivity: 0, locked: false, lockOwner: null, lockLogin: '',
  setMinutes: minutes => { if ([1, 5, 15, 30, 60].includes(minutes)) set({ minutes }); },
}), {
  name: 'craving-point/idle-lock',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: s => ({ minutes: s.minutes, lastActivity: s.lastActivity, locked: s.locked, lockOwner: s.lockOwner, lockLogin: s.lockLogin }),
}));

/** Remember which account owns the open order even when sign-in is not remembered. */
export function lockSystem() {
  if (useIdleStore.getState().locked) return;
  const token = currentToken();
  useIdleStore.setState({ locked: true, lockOwner: accountKey(token), lockLogin: claimsOf(token)?.sub || '' });
}

export function checkIdle() {
  const s = useIdleStore.getState();
  if (!s.lastActivity) useIdleStore.setState({ lastActivity: Date.now() });
  else if (!s.locked && Date.now() - s.lastActivity >= s.minutes * 60000) lockSystem();
}
export function recordActivity() {
  const s = useIdleStore.getState();
  if (s.locked) return;
  if (s.lastActivity && Date.now() - s.lastActivity >= s.minutes * 60000) {
    lockSystem();
    return;
  }
  if (Date.now() - s.lastActivity > 10000) useIdleStore.setState({ lastActivity: Date.now() });
}
export function resumeActivity() {
  useIdleStore.setState({ locked: false, lockOwner: null, lockLogin: '', lastActivity: Date.now() });
}
