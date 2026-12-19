import { useTrialLock } from '../store/trialLockStore';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://craving-point-backend.onrender.com').replace(/\/+$/, '');

// The server (free hosting) falls asleep when idle and takes up to a minute to wake. Calling this as soon as the
// login screen opens wakes it while the user is still typing.
let lastWake = 0;
export function wakeServer() {
  if (Date.now() - lastWake < 60_000) return;
  lastWake = Date.now();
  fetch(`${API_URL}/health`).catch(() => {});
}

export async function apiRequest<T = any>(
  path: string,
  opts: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    ...(opts.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (opts.body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_URL}/api${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // `status` lets callers tell a server rejection (4xx) from being offline (no status) or a server outage (5xx).
    const err: any = new Error((data as any).error || `Request failed (${res.status})`);
    err.status = res.status;
    if (res.status === 402 && (data as any).code === 'TRIAL_ENDED') {
      err.locked = true;
      useTrialLock.getState().show({
        message: (data as any).error || 'Your free trial has ended.',
        contact: String((data as any).contact || ''),
        canActivate: Boolean((data as any).canActivate),
        plan: String((data as any).plan || 'trial'),
      });
    }
    throw err;
  }
  // the restaurant's data loads again: the plan is active (activated by code or by the platform admin)
  if ((path === '/profile' || path.startsWith('/state')) && useTrialLock.getState().info) useTrialLock.getState().clear();
  return data as T;
}

function tokenClaims(token: string | null | undefined): any {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      Array.from(globalThis.atob(b64 + '==='.slice((b64.length + 3) % 4)))
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Restaurant id from the login token (no network needed). Used to make sure data saved on this
// phone is only ever synced back to the same restaurant.
export function tokenRestaurantId(token: string | null | undefined): string | null {
  const p = tokenClaims(token);
  return p?.restaurantId != null ? String(p.restaurantId) : null;
}

export function isPlatformToken(token: string | null | undefined): boolean {
  return tokenClaims(token)?.role === 'platform_admin';
}
