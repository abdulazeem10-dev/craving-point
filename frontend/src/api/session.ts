import { useAuthStore } from '../store/authStore';
import { startSession } from '../sync/docStore';
import { api, isPlatformToken } from './client';

interface LoginAnswer {
  token: string;
  role: string;
  mustChangePassword?: boolean;
}

export const askToken = (login: string, password: string) =>
  api<LoginAnswer>('/auth/login', { method: 'POST', body: { email: login.trim(), password } });

/** Keeps the sign-in and loads the restaurant. The screens follow on their own: see `app/_layout.tsx`. */
export async function openSession(token: string, remember: boolean, login: string) {
  useAuthStore.getState().signIn(token, remember, login.trim());
  if (!isPlatformToken(token)) await startSession();
}
