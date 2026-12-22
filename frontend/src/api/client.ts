import { useLockStore } from '../store/lockStore';

/** Craving Point's live Render API. */
export const API_URL = (typeof __DEV__ !== 'undefined' && __DEV__ && process.env.EXPO_PUBLIC_TEST_API_URL)
  || 'https://craving-point-backend.onrender.com';

/** `status` tells a refusal (4xx) from being offline (0) or a server that is down (5xx). */
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const statusOf = (e: unknown): number => (e instanceof ApiError ? e.status : 0);

export const messageOf = (e: unknown, fallback = 'Something went wrong. Please try again.'): string =>
  e instanceof Error && e.message ? e.message : fallback;

/** Offline, timed out, or the server is down or waking up: worth trying again. */
export const isRetryable = (e: unknown) => {
  const s = statusOf(e);
  return s === 0 || s >= 500 || s === 408 || s === 429;
};

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
}

// Management access is kept in memory and bound to the current sign-in.
let managementGrant: { token: string; proof: string } | null = null;
export function setManagementProof(token: string, proof: string) { managementGrant = { token, proof }; }
export function clearManagementProof(proof?: string) {
  if (!proof || managementGrant?.proof === proof) managementGrant = null;
}

const OFFLINE = 'Could not reach the server. Check the internet connection and try again.';
/** Allow background transfers time to finish on a slow connection. */
const TIMEOUT_MS = 90_000;
export const INTERACTIVE_TIMEOUT_MS = 20_000;

export async function api<T = unknown>(path: string, { method = 'GET', body, token, timeoutMs = TIMEOUT_MS }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (token && managementGrant?.token === token && managementGrant.proof) headers['X-App-Lock'] = managementGrant.proof;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  let res: Response;
  let data: Record<string, unknown>;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: abort.signal,
    });
    data = await res.json().catch((error) => {
      if (abort.signal.aborted) throw error;
      if (res.ok) throw new ApiError('The server returned an invalid response. Please try again.', 502);
      return {};
    });
    if (abort.signal.aborted) throw new Error('Request timed out');
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(abort.signal.aborted ? 'The server is taking too long to respond. Please try again.' : OFFLINE, 0);
  } finally {
    clearTimeout(timer);
  }

  const lock = useLockStore.getState();
  if (!res.ok) {
    const errorData = data && typeof data === 'object' ? data : {};
    if (res.status === 402 && errorData.code === 'TRIAL_ENDED') {
      lock.show({
        message: String(data.error || 'Your plan has ended.'),
        plan: String(data.plan || 'trial'),
        contact: String(data.contact || ''),
        canActivate: Boolean(data.canActivate),
      });
    }
    throw new ApiError(String(errorData.error || `The server answered with an error (${res.status}).`), res.status);
  }
  // The restaurant's data loads again: the plan is active.
  if (lock.info && (path === '/profile' || path.startsWith('/state'))) lock.clear();
  return data as T;
}

let lastWake = 0;
/** Establish a connection while the user enters their sign-in details. */
export function wakeServer() {
  if (Date.now() - lastWake < 60_000) return;
  lastWake = Date.now();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10_000);
  void fetch(`${API_URL}/health`, { signal: abort.signal }).catch(() => {}).finally(() => clearTimeout(timer));
}

interface Claims {
  restaurantId?: string | number;
  role?: string;
  sub?: string;
  staffId?: string;
  exp?: number;
  ver?: number;
  accountVer?: number;
  permissions?: string[];
}

export function claimsOf(token: string | null): Claims | null {
  try {
    const part = (token ?? '').split('.')[1];
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Array.from(globalThis.atob(b64 + '==='.slice((b64.length + 3) % 4)), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
    return JSON.parse(decodeURIComponent(bytes.join('')));
  } catch {
    return null;
  }
}

export function validSession(token: string | null): boolean {
  const claims = claimsOf(token);
  if (!claims || !Number.isFinite(claims.exp) || Number(claims.exp) * 1000 <= Date.now()) return false;
  return claims.role === 'platform_admin' || (restaurantIdOf(token) != null && (
    claims.role === 'restaurant_admin' || (claims.role === 'restaurant_staff' && Boolean(claims.staffId))
  ));
}

/** A stable account key, with staff permissions/version included in the offline cache identity. */
export function accountKey(token: string | null): string | null {
  const claims = claimsOf(token);
  const restaurantId = restaurantIdOf(token);
  if (!claims || !restaurantId) return null;
  const permissions = ['billing', 'orders', 'payments', 'menu', 'inventory', 'purchases', 'expenses', 'reports', 'customerDetails', 'staff', 'kitchen'];
  const permissionMask = permissions.reduce((mask, permission, index) =>
    Array.isArray(claims.permissions) && claims.permissions.includes(permission) ? mask | (1 << index) : mask, 0);
  const identity = claims.role === 'restaurant_admin' ? [restaurantId, 'owner']
    : claims.role === 'restaurant_staff' && claims.staffId ? [restaurantId, 'staff', claims.staffId, claims.ver ?? 0, claims.accountVer ?? 0, permissionMask] : null;
  if (!identity) return null;
  const bytes = encodeURIComponent(JSON.stringify(identity)).replace(/%([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return 'account-' + globalThis.btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Read from the sign-in itself, so it works offline. Keeps each restaurant's saved data apart. */
export function restaurantIdOf(token: string | null): string | null {
  const id = claimsOf(token)?.restaurantId;
  return id == null ? null : String(id);
}

/** The super admin, who manages the restaurants and has no counter. */
export const isPlatformToken = (token: string | null) => claimsOf(token)?.role === 'platform_admin';
