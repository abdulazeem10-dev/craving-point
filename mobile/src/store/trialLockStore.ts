import { create } from 'zustand';

// Set when the server answers "trial ended" (HTTP 402). The lock screen (pos/TrialLock.tsx) covers the app until
// the plan is active again.
export type TrialLockInfo = { message: string; contact: string; canActivate: boolean; plan?: string };

export const useTrialLock = create<{ info: TrialLockInfo | null; show: (i: TrialLockInfo) => void; clear: () => void }>((set) => ({
  info: null,
  show: (info) => set({ info }),
  clear: () => set({ info: null }),
}));
