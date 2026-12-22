import { create } from 'zustand';

import { api, messageOf, statusOf } from '../api/client';
import type { AppLockStatus } from '../sync/types';
import type { Secret } from '../components/manage/SecretCard';
import { formatDate, formatTime, plural } from '../utils/format';
import { currentToken, useAuthStore } from './authStore';
import { showToast } from './toastStore';

/* The super admin's side: every restaurant on this server, its owner account and its plan. */

export interface Restaurant {
  appLock?: AppLockStatus;
  id: string;
  name: string;
  ownerName: string;
  email: string;
  username: string;
  phone: string;
  address: string;
  gstin: string;
  taxRate: number;
  businessType: string;
  website: string;
  features: Record<string, boolean> | null;
  active: boolean;
  mustChangePassword?: boolean;
  createdAt?: string;
  subscription?: { plan: string; locked?: boolean; daysLeft?: number; trialEndsAt?: string };
  activationCodePending?: boolean;
  dataBytes: number;
  dataLimit: number;
  autoBackup: { email: string; lastSentAt: string | null; lastError: string } | null;
}

/** Name and look of the super admin's pages. */
export interface PlatformSettings {
  name: string;
  supportContact?: string;
  logoMode: 'text' | 'initials' | 'image' | 'none';
  logoText: string;
  /** A picture as a data address. */
  logoImage: string;
  primary: string;
  accent: string;
  sidebar: string;
  button: string;
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  name: 'FiveM Infotech Billing Software',
  logoMode: 'text',
  logoText: 'FI',
  logoImage: '',
  primary: '#9f1d2d',
  accent: '#b42332',
  sidebar: '#761827',
  button: '#b42332',
};

/** Parts a restaurant can have. The first four are always on. */
export const FEATURES: { key: string; label: string; always?: boolean }[] = [
  { key: 'billing', label: 'Billing & POS', always: true },
  { key: 'orders', label: 'Order management', always: true },
  { key: 'reports', label: 'Sales dashboard & reports', always: true },
  { key: 'gst', label: 'GST invoicing', always: true },
  { key: 'menu', label: 'Menu management' },
  { key: 'payments', label: 'Payment tracking' },
  { key: 'customerDetails', label: 'Customer details' },
  { key: 'staff', label: 'Staff roles & permissions' },
  { key: 'delivery', label: 'Delivery & takeaway' },
  { key: 'tableService', label: 'Dine-in & table service' },
  { key: 'inventory', label: 'Inventory & stock' },
  { key: 'purchases', label: 'Suppliers & purchases' },
  { key: 'expenses', label: 'Expense tracking' },
];

export const BUSINESS_TYPES: { key: string; label: string }[] = [
  { key: 'restaurant', label: 'Restaurant' },
  { key: 'cafe', label: 'Cafe' },
  { key: 'bakery', label: 'Bakery' },
  { key: 'cloud_kitchen', label: 'Cloud kitchen' },
  { key: 'food_truck', label: 'Food truck' },
  { key: 'catering', label: 'Catering' },
];

export const businessTypeLabel = (key: string) => BUSINESS_TYPES.find((t) => t.key === key)?.label ?? 'Restaurant';

export const featureSummary = (r: Restaurant) =>
  FEATURES.filter((f) => f.always || r.features?.[f.key] !== false)
    .map((f) => f.label)
    .join(' · ');

/** "Spice Garden" → "SP" */
export const initials = (name: string) => (name || 'R').slice(0, 2).toUpperCase();

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

/** A sign-in that ended goes back to the sign-in page. */
export async function platformApi<T>(path: string, options: Options = {}): Promise<T> {
  try {
    return await api<T>(`/platform${path}`, { ...options, token: currentToken() });
  } catch (e) {
    if (statusOf(e) === 401) useAuthStore.getState().clear();
    throw e;
  }
}

interface PlatformState {
  restaurants: Restaurant[];
  settings: PlatformSettings | null;
  email: string;
  loaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  loadRestaurants: () => Promise<void>;
}

const EMPTY = { restaurants: [], settings: null, email: '', loaded: false, error: null };

export const usePlatform = create<PlatformState>()((set) => ({
  ...EMPTY,
  load: async () => {
    set({ error: null });
    try {
      const [restaurants, profile, settings] = await Promise.all([
        platformApi<Restaurant[]>('/restaurants'),
        platformApi<{ email: string }>('/profile'),
        platformApi<PlatformSettings>('/settings'),
      ]);
      set({ restaurants, email: profile.email ?? '', settings, loaded: true });
    } catch (e) {
      set({ error: messageOf(e) });
    }
  },
  loadRestaurants: async () => set({ restaurants: await platformApi<Restaurant[]>('/restaurants') }),
}));

/** Signed out, by hand or by the server: the next sign-in starts empty. */
useAuthStore.subscribe((s, before) => {
  if (before.token && !s.token) usePlatform.setState(EMPTY);
});

export async function platformSignOut() {
  await api('/auth/logout', { method: 'POST', token: currentToken() }).catch(() => {});
  useAuthStore.getState().clear();
}

export const restaurantPath = (r: Pick<Restaurant, 'id'>) => `/restaurants/${encodeURIComponent(r.id)}`;

/** One change on the server, then the fresh list. Says what went wrong, or `done`. */
export async function change(work: () => Promise<unknown>, done?: string): Promise<boolean> {
  try {
    await work();
    await usePlatform.getState().loadRestaurants();
    if (done) showToast(done);
    return true;
  } catch (e) {
    showToast(messageOf(e));
    return false;
  }
}

export const loginSecret = (title: string, r: Restaurant, password: string): Secret => ({
  title,
  lines: [r.name, `Restaurant ID: ${r.id}`, `Username: ${r.username || 'none'}`, `Email: ${r.email}`],
  label: 'Temporary password',
  value: password,
  note: 'The owner signs in with the ID, username or email and this password, then chooses an own one.',
  message: `${r.name}\nRestaurant ID: ${r.id}\nUsername: ${r.username}\nEmail: ${r.email}\nTemporary password: ${password}`,
});

export type Tone = 'good' | 'warn' | 'bad';
export interface Status {
  text: string;
  tone: Tone;
}

const formatMoment = (ms: number) => `${formatDate(ms)}, ${formatTime(ms)}`;

export function planStatus(r: Restaurant): Status {
  const s = r.subscription ?? { plan: 'full' };
  const code = r.activationCodePending ? ' · code given' : '';
  if (s.plan === 'full') return { text: `Lifetime · active${code}`, tone: 'good' };
  if (s.plan === 'blocked') return { text: `Blocked by you · locked${code}`, tone: 'bad' };
  const name = s.plan === 'paid' ? 'Subscription' : 'Free trial';
  if (s.locked) return { text: `${name} ended · locked${code}`, tone: 'bad' };
  const days = s.daysLeft ?? 0;
  const ends = s.trialEndsAt ? ` (ends ${formatMoment(Date.parse(s.trialEndsAt))})` : '';
  return { text: `${name} · ${plural(days, 'day')} left${ends}${code}`, tone: s.plan === 'paid' && days > 5 ? 'good' : 'warn' };
}

export function dataStatus(r: Restaurant): Status {
  const mb = (n: number) => (n / 1_048_576).toFixed(n > 1_048_576 ? 1 : 2);
  const percent = r.dataLimit ? Math.round((r.dataBytes / r.dataLimit) * 100) : 0;
  return {
    text: `Data: ${mb(r.dataBytes)} MB of ${mb(r.dataLimit)} MB (${percent}%)`,
    tone: percent >= 85 ? 'bad' : percent >= 60 ? 'warn' : 'good',
  };
}

export function backupStatus(r: Restaurant): Status {
  const b = r.autoBackup;
  if (!b) return { text: 'Backup email not set', tone: 'warn' };
  const last = b.lastSentAt ? Date.parse(b.lastSentAt) : 0;
  if (Date.now() - last < 2 * 86_400_000) return { text: `Backup sent ${formatMoment(last)} to ${b.email}`, tone: 'good' };
  return {
    text: `${last ? `Backup not sent since ${formatMoment(last)}` : 'No backup sent yet'}${b.lastError ? ` (${b.lastError.slice(0, 80)})` : ''}`,
    tone: 'bad',
  };
}

/** Whether the restaurant can work now. */
export const accessStatus = (r: Restaurant): Status =>
  r.active === false
    ? { text: 'Inactive', tone: 'warn' }
    : r.subscription?.locked
      ? { text: 'Locked', tone: 'warn' }
      : { text: 'Active', tone: 'good' };
