import { useLockStore } from '../store/lockStore';

/**
 * Where the restaurant's data lives. `EXPO_PUBLIC_API_URL` (in `.env` or in the host's settings) points a build
 * at another server; without it the app uses the live one.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://al-farooq-pos-backend-uck2.onrender.com').replace(/\/+$/, '');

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
}

const OFFLINE = 'Could not reach the server. Check the internet connection and try again.';
/** The free server can need about a minute to wake up. */
const TIMEOUT_MS = 90_000;

export async function api<T = unknown>(path: string, { method = 'GET', body, token }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let res: Response;
  let data: Record<string, unknown>;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: abort.signal,
    });
    data = await res.json().catch(() => ({}));
  } catch {
    throw new ApiError(OFFLINE, 0);
  } finally {
    clearTimeout(timer);
  }

  const lock = useLockStore.getState();
  if (!res.ok) {
    if (res.status === 402 && data.code === 'TRIAL_ENDED') {
      lock.show({
        message: String(data.error || 'Your plan has ended.'),
        plan: String(data.plan || 'trial'),
        contact: String(data.contact || ''),
        canActivate: Boolean(data.canActivate),
      });
    }
    throw new ApiError(String(data.error || `The server answered with an error (${res.status}).`), res.status);
  }
  // The restaurant's data loads again: the plan is active.
  if (lock.info && (path === '/profile' || path.startsWith('/state'))) lock.clear();
  return data as T;
}

let lastWake = 0;
/** The free server sleeps when nobody uses it. Called when the sign-in page opens, so it wakes while the user types. */
export function wakeServer() {
  if (Date.now() - lastWake < 60_000) return;
  lastWake = Date.now();
  fetch(`${API_URL}/health`).catch(() => {});
}

interface Claims {
  restaurantId?: string | number;
  role?: string;
}

function claimsOf(token: string | null): Claims | null {
  try {
    const part = (token ?? '').split('.')[1];
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Array.from(globalThis.atob(b64 + '==='.slice((b64.length + 3) % 4)), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
    return JSON.parse(decodeURIComponent(bytes.join('')));
  } catch {
    return null;
  }
}

/** Read from the sign-in itself, so it works offline. Keeps each restaurant's saved data apart. */
export function restaurantIdOf(token: string | null): string | null {
  const id = claimsOf(token)?.restaurantId;
  return id == null ? null : String(id);
}

/** The super admin, who manages the restaurants and has no counter. */
export const isPlatformToken = (token: string | null) => claimsOf(token)?.role === 'platform_admin';
