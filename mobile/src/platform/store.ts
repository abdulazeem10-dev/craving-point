import { create } from 'zustand';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { usePos } from '../pos/store';

// Mirrors the platform (super admin) data of the website: frontend/app-v2.js loadPlatformData().
export type Restaurant = {
  id: string; name: string; ownerName: string; email: string; username: string; phone: string; address: string;
  gstin: string; taxRate: number; businessType: string; website: string; features: Record<string, boolean> | null;
  active: boolean; mustChangePassword?: boolean; createdAt?: string;
  subscription?: { plan: string; locked?: boolean; daysLeft?: number; trialEndsAt?: string };
  activationCodePending?: boolean; dataBytes: number; dataLimit: number;
  autoBackup: { email: string; lastSentAt: string | null; lastError: string } | null;
};
export type Appearance = {
  name: string; logoMode: 'text' | 'initials' | 'image' | 'none'; logoText: string; logoImage: string;
  primary: string; accent: string; sidebar: string; button: string; supportContact?: string;
};

export const RESTAURANT_FEATURES: [string, string, boolean][] = [
  ['billing', 'Billing & POS', true], ['orders', 'Order management', true], ['reports', 'Sales dashboard & reports', true],
  ['gst', 'GST invoicing', true], ['menu', 'Menu management', false], ['payments', 'Payment tracking', false],
  ['inventory', 'Inventory & stock', false], ['delivery', 'Delivery & takeaway', false], ['tableService', 'Dine-in & table service', false],
  ['customerDetails', 'Customer details', false], ['purchases', 'Suppliers & purchases', false], ['expenses', 'Expense tracking', false],
  ['staff', 'Staff roles & permissions', false],
];
export const BUSINESS_TYPES: [string, string][] = [
  ['restaurant', 'Restaurant'], ['cafe', 'Cafe'], ['bakery', 'Bakery'], ['cloud_kitchen', 'Cloud kitchen'], ['food_truck', 'Food truck'], ['catering', 'Catering'],
];
export const businessTypeLabel = (t: string) => BUSINESS_TYPES.find(([k]) => k === t)?.[1] || 'Restaurant';
export const featureSummary = (f: Record<string, boolean> | null) =>
  RESTAURANT_FEATURES.filter(([k]) => f?.[k] !== false).map(([, l]) => l).join(' · ');

export function platformReq<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, opts, useAuthStore.getState().token).catch((e) => {
    // signed out on the server (expired, password changed): back to the login screen
    if (e.status === 401) useAuthStore.getState().logout();
    throw e;
  });
}

export const toast = (msg: string) => usePos.getState().showToast(msg);

type PlatformStore = {
  restaurants: Restaurant[];
  appearance: Appearance | null;
  email: string;
  loaded: boolean;
  loading: boolean;
  load: () => Promise<void>;
  loadRestaurants: () => Promise<void>;
  setAppearance: (a: Appearance) => void;
  reset: () => void;
};

export const usePlatform = create<PlatformStore>()((set) => ({
  restaurants: [],
  appearance: null,
  email: '',
  loaded: false,
  loading: false,
  load: async () => {
    set({ loading: true });
    try {
      const [restaurants, profile, appearance] = await Promise.all([
        platformReq<Restaurant[]>('/platform/restaurants'),
        platformReq<{ email: string }>('/platform/profile'),
        platformReq<Appearance>('/platform/settings'),
      ]);
      set({ restaurants, email: profile?.email || '', appearance, loaded: true });
    } catch (e: any) {
      toast(e.message || 'Could not load platform data');
    } finally {
      set({ loading: false });
    }
  },
  loadRestaurants: async () => {
    const restaurants = await platformReq<Restaurant[]>('/platform/restaurants');
    set({ restaurants });
  },
  setAppearance: (appearance) => set({ appearance }),
  reset: () => set({ restaurants: [], appearance: null, email: '', loaded: false }),
}));

export async function platformSignOut(router: any) {
  try { await platformReq('/auth/logout', { method: 'POST' }); } catch {}
  useAuthStore.getState().logout();
  usePlatform.getState().reset();
  router.replace('/login');
}

export function planText(r: Restaurant): { text: string; tone: 'green' | 'amber' | 'red' } {
  const s = r.subscription || { plan: 'full' };
  const code = r.activationCodePending ? ' · code given' : '';
  if (s.plan === 'full') return { text: 'Lifetime · active' + code, tone: 'green' };
  if (s.plan === 'blocked') return { text: 'Blocked by you · locked' + code, tone: 'red' };
  const name = s.plan === 'paid' ? 'Subscription' : 'Free trial';
  if (s.locked) return { text: `${name} ended · locked` + code, tone: 'red' };
  const end = s.trialEndsAt ? ` (ends ${new Date(s.trialEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})` : '';
  return { text: `${name} · ${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'} left${end}${code}`, tone: s.plan === 'paid' && (s.daysLeft ?? 0) > 5 ? 'green' : 'amber' };
}

export function dataText(r: Restaurant): { text: string; tone: 'green' | 'amber' | 'red' } {
  const mb = (n: number) => (Number(n || 0) / 1048576).toFixed(n > 1048576 ? 1 : 2);
  const pct = r.dataLimit ? Math.round((r.dataBytes / r.dataLimit) * 100) : 0;
  return { text: `Data: ${mb(r.dataBytes)} MB of ${mb(r.dataLimit)} MB (${pct}%)`, tone: pct >= 85 ? 'red' : pct >= 60 ? 'amber' : 'green' };
}

export function backupText(r: Restaurant): { text: string; tone: 'green' | 'amber' | 'red' } {
  const b = r.autoBackup;
  if (!b) return { text: 'Backup email not set', tone: 'amber' };
  const last = b.lastSentAt ? new Date(b.lastSentAt) : null;
  const fresh = last && Date.now() - last.getTime() < 2 * 86400000;
  const when = last ? last.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'never';
  return fresh
    ? { text: `Backup sent ${when} to ${b.email}`, tone: 'green' }
    : { text: `Backup not sent since ${when}${b.lastError ? ` (${String(b.lastError).slice(0, 80)})` : ''}`, tone: 'red' };
}

export function statusText(r: Restaurant) {
  return r.active === false ? 'Inactive' : r.subscription?.locked ? 'Locked' : 'Active';
}
