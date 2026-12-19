import { create } from 'zustand';

import { api, isRetryable, messageOf, restaurantIdOf, statusOf } from '../api/client';
import { MENU_REVISION } from '../data/menu';
import { currentToken, useAuthStore } from '../store/authStore';
import { showToast } from '../store/toastStore';
import { isLegacySeedDish, planWebsiteMenu } from './convert';
import { deleteLocal, readLocal, writeLocal } from './localDb';
import { prepare, snapshot, uploadPhotos, withPhotoLinks } from './syncCore';
import type { PosData, Profile, ServerDish, SyncBase } from './types';

/* ------------------------------------------------------------------
 * The restaurant's data, on this device and on the server.
 * Every change is saved on the device first (so the counter works with
 * no internet), then sent to the server, which merges it with changes
 * from other devices. Every few seconds the device asks the server
 * whether something changed elsewhere, and downloads it.
 * ------------------------------------------------------------------ */

const SAVE_DELAY_MS = 300;
const RETRY_MS = 20_000;
const POLL_MS = 15_000;

/** The server refused what this device sent; sending it again will not help until the user does something. */
export interface SyncBlock {
  /** auth = signed out, the changes go up after signing in again; rejected = the server will not take them. */
  kind: 'auth' | 'rejected';
  message: string;
}

interface DocState {
  data: PosData;
  profile: Profile;
  loaded: boolean;
  /** Set when the first download failed and there is nothing saved on this device. */
  loadError: string | null;
  pendingSync: boolean;
  syncBlocked: SyncBlock | null;
}

const emptyData = (): PosData => ({ menu: [], inventory: [], orders: [], expenses: [] });

const signedOut = (): DocState => ({
  data: emptyData(),
  profile: {},
  loaded: false,
  loadError: null,
  pendingSync: false,
  syncBlocked: null,
});

export const useDocStore = create<DocState>()(signedOut);

const { getState: get, setState: set } = useDocStore;

let syncBase: SyncBase | null = null;
/** This device has data the server has never seen: merge it in once instead of replacing anything. */
let migrate = false;
/** Goes up with every change here. A download that started before a change must not overwrite it. */
let localRev = 0;
/** Goes up on sign-out, so work still running for the earlier sign-in stops. */
let session = 0;

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let pollTimer: ReturnType<typeof setInterval> | undefined;
let chain: Promise<boolean> = Promise.resolve(true);

const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? v : []);

/** Makes sure the lists every screen reads are there. */
function clean(raw: Partial<PosData>): PosData {
  return { ...raw, menu: list(raw.menu), inventory: list(raw.inventory), orders: list(raw.orders), expenses: list(raw.expenses) };
}

/** Seed accounts from earlier POS versions are upgraded to the website catalog. */
const needsMenu = (data: PosData) => {
  return data.menu.length === 0 || data.menu.some((m) =>
    isLegacySeedDish(m as ServerDish) && Number(m.menuRev) < MENU_REVISION,
  );
};

/** Staff sign-ins never set up the menu: what they get may be empty only because they may not see it. */
function fromServer(state: Partial<PosData>, isOwner: boolean) {
  const raw = clean(state);
  const base = snapshot(raw, Number(state._rev) || 0);
  const startMenu = isOwner && needsMenu(raw);
  return { data: startMenu ? { ...raw, menu: planWebsiteMenu(raw.menu).menu } : raw, base, startMenu };
}

async function saveHere(pendingSync: boolean) {
  const owner = restaurantIdOf(currentToken());
  if (!owner) return;
  const { data, profile } = get();
  try {
    await writeLocal(owner, { data, profile, pendingSync, syncBase });
  } catch (e) {
    showToast(`Could not save on this device: ${messageOf(e, 'storage error')}`);
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void saveNow(), SAVE_DELAY_MS);
}

function retryLater() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    if (get().pendingSync && !get().syncBlocked) void saveNow();
  }, RETRY_MS);
}

const isOwnerProfile = () => get().profile.role !== 'restaurant_staff';

async function push(): Promise<boolean> {
  const started = session;
  const token = currentToken();
  const sentRev = localRev;
  set({ pendingSync: true });
  await saveHere(true);
  if (!token) return false;
  try {
    // Photos go up on their own, so the saved data stays small.
    const links = await uploadPhotos(get().data, async (dataUrl) => {
      const r = await api<{ url: string }>('/images', { method: 'POST', body: { dataUrl }, token });
      return r.url;
    });
    if (session !== started) return false;
    if (links.size > 0) set((s) => ({ data: withPhotoLinks(s.data, links) }));

    const sending = get().data;
    const body = prepare(sending, syncBase, migrate);
    const sent = snapshot(sending, syncBase?.rev ?? 0);
    const res = await api<{ rev: number; state?: PosData }>('/state', { method: 'PUT', body, token });
    if (session !== started) return false;

    clearTimeout(retryTimer);
    migrate = false;
    const changedSince = localRev !== sentRev;
    if (res.state && !changedSince) {
      // Another device saved in between: take the merged copy, which has this device's changes in it.
      const merged = fromServer(res.state, true);
      syncBase = merged.base;
      set({ data: merged.data });
    } else if (res.state) {
      // More was changed here while sending. Keep the old revision, so the next save is merged again.
      syncBase = { ...sent, rev: syncBase?.rev ?? 0 };
    } else {
      // Staff get no merged copy back. When someone else saved in between, the old revision is kept, so the next
      // check downloads what they changed.
      const before = syncBase?.rev ?? 0;
      const rev = Number(res.rev) || 0;
      syncBase = { ...sent, rev: rev === before + 1 || isOwnerProfile() ? rev : before };
    }
    set({ pendingSync: changedSince, syncBlocked: null });
    await saveHere(changedSince);
    if (changedSince) scheduleSave();
    return true;
  } catch (e) {
    if (session !== started) return false;
    if (isRetryable(e)) {
      // Safe on this device; it goes up when the connection is back.
      retryLater();
      return true;
    }
    if (statusOf(e) === 402) return false; // the plan ended: the lock screen explains it, the changes wait here
    const signIn = statusOf(e) === 401;
    set({
      syncBlocked: {
        kind: signIn ? 'auth' : 'rejected',
        message: signIn
          ? 'Your sign-in ended. Sign in again to send the changes saved on this device.'
          : messageOf(e, 'The server refused the changes saved on this device.'),
      },
    });
    return false;
  }
}

/** Saves on this device, then on the server. True once the change is safe, even if the server has to wait. */
export function saveNow(): Promise<boolean> {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  chain = chain.then(push, push);
  return chain;
}

/** Writes a change that is still waiting, e.g. when the app goes to the background. */
export const flushSave = (): Promise<boolean> => (saveTimer ? saveNow() : chain);

/**
 * The one way to change the restaurant's data. The callback returns the parts that change; lists and the items in
 * them are replaced, never edited in place. The screen updates at once and the save follows a moment later.
 */
export function commit(change: (data: PosData) => Partial<PosData>) {
  localRev++;
  set((s) => ({ data: { ...s.data, ...change(s.data) }, pendingSync: true }));
  scheduleSave();
}

const loadProfile = (token: string) => api<Profile>('/profile', { token });

async function refreshProfile(token: string) {
  try {
    const profile = await loadProfile(token);
    if (currentToken() === token) set({ profile });
  } catch {
    // Not important enough to bother anyone: the saved details stay.
  }
}

let loading: Promise<void> | undefined;

/** Shows what is saved here, sends what is waiting, then takes the newest copy from the server. */
export function load(): Promise<void> {
  loading ??= run().finally(() => {
    loading = undefined;
  });
  return loading;
}

async function run() {
  const token = currentToken();
  const owner = restaurantIdOf(token);
  if (!token || !owner) return;
  const started = session;
  const stale = () => session !== started;
  set({ loadError: null });
  startPolling();

  if (!get().loaded) {
    const saved = await readLocal(owner);
    if (stale()) return;
    if (saved) {
      syncBase = saved.syncBase;
      migrate = !saved.syncBase;
      set({ data: clean(saved.data), profile: saved.profile ?? {}, loaded: true, pendingSync: saved.pendingSync || migrate });
    }
  }

  if (get().pendingSync && !get().syncBlocked) {
    if (!(await saveNow()) || stale()) return;
  }

  const revAtStart = localRev;
  try {
    if (get().loaded && syncBase) {
      const { rev } = await api<{ rev: number }>('/state/rev', { token });
      if (stale()) return;
      if (Number(rev) === syncBase.rev) {
        if (get().profile.role !== 'restaurant_staff' && needsMenu(get().data)) {
          localRev++;
          set((s) => ({ data: { ...s.data, menu: planWebsiteMenu(s.data.menu).menu }, pendingSync: true }));
          scheduleSave();
        }
        void refreshProfile(token);
        return;
      }
    }
    const [state, profile] = await Promise.all([api<PosData>('/state', { token }), loadProfile(token)]);
    if (stale()) return;
    if (localRev !== revAtStart || get().pendingSync) {
      // Something was changed here while downloading: keep it, the save merges the two.
      set({ profile });
      return;
    }
    const fresh = fromServer(state, profile.role === 'restaurant_admin');
    syncBase = fresh.base;
    migrate = false;
    set({ data: fresh.data, profile, loaded: true, pendingSync: false, syncBlocked: null });
    await saveHere(false);
    if (fresh.startMenu) {
      localRev++;
      set({ pendingSync: true });
      scheduleSave();
    }
  } catch (e) {
    if (stale()) return;
    if (statusOf(e) === 401) {
      set({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended. Sign in again.' } });
    } else if (!get().loaded) {
      set({ loadError: messageOf(e) });
    }
    // Otherwise: offline, the counter works on from the copy on this device.
  }
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(async () => {
    const token = currentToken();
    const s = get();
    if (!token || !s.loaded || s.pendingSync || s.syncBlocked || !syncBase) return;
    try {
      const { rev } = await api<{ rev: number }>('/state/rev', { token });
      if (syncBase && Number(rev) !== syncBase.rev && !get().pendingSync) await load();
    } catch (e) {
      if (statusOf(e) === 401) set({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended. Sign in again.' } });
    }
  }, POLL_MS);
}

function forget() {
  session++;
  clearTimeout(saveTimer);
  clearTimeout(retryTimer);
  clearInterval(pollTimer);
  saveTimer = retryTimer = undefined;
  pollTimer = undefined;
  syncBase = null;
  migrate = false;
  loading = undefined;
  chain = Promise.resolve(true);
  set(signedOut());
}

/** Last resort when the server keeps refusing this device's changes: drop them and take the server's copy. */
export async function discardLocalChanges() {
  const owner = restaurantIdOf(currentToken());
  forget();
  if (owner) await deleteLocal(owner);
  await load();
}

/** Replaces everything with a backup file's data, here and (through the sync) on every device. */
export async function replaceAllData(data: Partial<PosData>): Promise<boolean> {
  localRev++;
  set({ data: clean(data), loaded: true, pendingSync: true, syncBlocked: null });
  return saveNow();
}

/**
 * Signs out. The restaurant's data stays saved on this device under its own name: changes that could not be sent
 * go up the next time it signs in here.
 */
export async function signOut() {
  if (get().loaded && get().pendingSync) await flushSave();
  const token = currentToken();
  if (token) void api('/auth/logout', { method: 'POST', token }).catch(() => {});
  useAuthStore.getState().clear();
  forget();
}

/** After signing in again: the earlier refusal no longer counts. */
export function startSession() {
  forget();
  return load();
}
