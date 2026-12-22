import { resumeActivity } from '../store/idleStore';
import { useAuthStore } from '../store/authStore';
import { useOrderStore } from '../store/orderStore';
import { startSession } from '../sync/docStore';
import { accountKey, api, ApiError, claimsOf, INTERACTIVE_TIMEOUT_MS, isPlatformToken, validSession } from './client';

export interface LoginAnswer {
  token: string;
  role: string;
  mustChangePassword?: boolean;
  subscription?: { locked: boolean; plan: string };
}

export async function askToken(login: string, password: string) {
  const answer = await api<LoginAnswer>('/auth/login', { method: 'POST', body: { email: login.trim(), password }, timeoutMs: INTERACTIVE_TIMEOUT_MS });
  if (typeof answer?.token !== 'string' || !validSession(answer.token) || claimsOf(answer.token)?.role !== answer.role) {
    throw new ApiError('The server returned an invalid sign-in response. Please try again.', 502);
  }
  return answer;
}

/** Keeps the sign-in and loads the restaurant. The screens follow on their own: see `app/_layout.tsx`. */
export async function openSession(token: string, remember: boolean, login: string) {
  resumeActivity();
  useOrderStore.getState().bindCart(accountKey(token));
  useAuthStore.getState().signIn(token, remember, login.trim());
  if (!isPlatformToken(token)) await startSession();
}
