import { create } from 'zustand';

export interface PlanLock {
  message: string;
  /** trial, paid or blocked: what the restaurant had. */
  plan: string;
  /** Who to ask, as typed by the super admin. */
  contact: string;
  /** The owner can type an activation code; staff cannot. */
  canActivate: boolean;
}

interface LockState {
  info: PlanLock | null;
  show: (info: PlanLock) => void;
  clear: () => void;
}

/** Set while the server answers "the trial or plan has ended". The lock screen covers the app until then. */
export const useLockStore = create<LockState>()((set) => ({
  info: null,
  show: (info) => set({ info }),
  clear: () => set({ info: null }),
}));
