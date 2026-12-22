import { create } from 'zustand';

import { accountKey, api, ApiError, claimsOf, isRetryable, messageOf, restaurantIdOf, statusOf, validSession } from '../api/client';
import { MENU_REVISION } from '../data/menu';
import { currentToken, useAuthStore } from '../store/authStore';
import { showToast } from '../store/toastStore';
import { isLegacySeedDish, planWebsiteMenu } from './convert';
import { deleteLocal, readLocal, writeLocal } from './localDb';
import { prepare, reuseUnchangedItems, snapshot, uploadPhotos, withPhotoLinks } from './syncCore';
import type { AppLockStatus, PosData, Profile, ServerDish, SyncBase } from './types';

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
  storageError: string | null;
}

const emptyData = (): PosData => ({ menu: [], inventory: [], orders: [], expenses: [] });

const signedOut = (): DocState => ({
  data: emptyData(),
  profile: {},
  loaded: false,
  loadError: null,
  pendingSync: false,
  syncBlocked: null,
  storageError: null,
});

export const useDocStore = create<DocState>()(signedOut);

const { getState: get, setState: set } = useDocStore;

let syncBase: SyncBase | null = null;
/** This device has data the server has never seen: merge it in once instead of replacing anything. */
let migrate = false;
/** Goes up with every change here. A download that started before a change must not overwrite it. */
let localRev = 0;
let durableRev = -1;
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
  const previous = get().data;
  raw.menu = reuseUnchangedItems(previous.menu, raw.menu);
  raw.orders = reuseUnchangedItems(previous.orders, raw.orders);
  raw.expenses = reuseUnchangedItems(previous.expenses, raw.expenses);
  if (raw.cashMovements && previous.cashMovements) {
    raw.cashMovements = reuseUnchangedItems(previous.cashMovements, raw.cashMovements);
  }
  const base = snapshot(raw, Number(state._rev) || 0);
  const startMenu = isOwner && needsMenu(raw);
  return { data: startMenu ? { ...raw, menu: planWebsiteMenu(raw.menu).menu } : raw, base, startMenu };
}

async function saveHere(pendingSync: boolean): Promise<boolean> {
  const owner = accountKey(currentToken());
  if (!owner) return false;
  const started = session;
  const revision = localRev;
  const { data, profile } = get();
  try {
    await writeLocal(owner, { data, profile, pendingSync, syncBase, account: owner, savedAt: Date.now() });
    if (started === session) {
      durableRev = Math.max(durableRev, revision);
      if (revision === localRev) set({ storageError: null });
    }
    return true;
  } catch (e) {
    if (started === session) {
      const message = `Could not save on this device: ${messageOf(e, 'storage error')}`;
      set({ storageError: message });
      showToast(message);
    }
    return false;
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

const isOwnerProfile = () => get().profile.role === 'restaurant_admin';

async function push(): Promise<boolean> {
  const started = session;
  const token = currentToken();
  const sentRev = localRev;
  set({ pendingSync: true });
  if (durableRev < sentRev) await saveHere(true);
  if (!token || session !== started) return false;
  if (!validSession(token)) {
    set({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended. Sign in again to send the changes saved on this device.' } });
    return false;
  }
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
      const merged = fromServer(res.state, isOwnerProfile());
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
    if (!changedSince) durableRev = Math.max(durableRev, sentRev);
    await saveHere(changedSince);
    if (changedSince) scheduleSave();
    return !changedSince || durableRev >= localRev;
  } catch (e) {
    if (session !== started) return false;
    if (isRetryable(e)) {
      retryLater();
      return durableRev >= localRev;
    }
    if (statusOf(e) === 402) return false; // the plan ended: the lock screen explains it, the changes wait here
    const signIn = [401, 403].includes(statusOf(e));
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
  const started = session;
  // Finish the local write independently of an earlier slow server upload.
  const local = get().pendingSync ? saveHere(true) : Promise.resolve(true);
  const send = async () => {
    await local;
    if (session !== started) return false;
    return get().pendingSync ? push() : true;
  };
  chain = chain.then(send, send);
  return chain;
}

/** Writes a change that is still waiting, e.g. when the app goes to the background. */
export const flushSave = (): Promise<boolean> => (saveTimer ? saveNow() : chain);

/**
 * The one way to change the restaurant's data. The callback returns the parts that change; lists and the items in
 * them are replaced, never edited in place. The screen updates at once and the save follows a moment later.
 */
export function commit(change: (data: PosData) => Partial<PosData>) {
  if (!get().loaded || !validSession(currentToken()) || get().syncBlocked?.kind === 'auth') return;
  const updates = change(get().data);
  const profile = get().profile;
  const permissions = profile.permissions ?? [];
  if (profile.role !== 'restaurant_admin' && (profile.role !== 'restaurant_staff' || !Object.keys(updates).every(key =>
    key === 'menu' ? permissions.includes('menu') : ['orders', 'nextOrderNo'].includes(key) && permissions.some(p => ['billing', 'orders', 'payments'].includes(p))
  ))) {
    showToast('Your account does not have permission to make this change.');
    return;
  }
  localRev++;
  set((s) => ({ data: { ...s.data, ...updates }, pendingSync: true }));
  scheduleSave();
}

const loadProfile = async (token: string) => {
  const profile = await api<Profile>('/profile', { token });
  if (profile?.role !== claimsOf(token)?.role) throw new ApiError('The server returned an invalid account profile. Sign in again.', 403);
  return profile;
};

const accessOf = (profile: Profile) => JSON.stringify([profile.role, [...(profile.permissions ?? [])].sort(), Object.entries(profile.features ?? {}).sort()]);

let loading: Promise<void> | undefined;

/** Shows what is saved here, sends what is waiting, then takes the newest copy from the server. */
export function load(skipCache = false): Promise<void> {
  if (!loading) {
    const work = run(skipCache).finally(() => {
      if (loading === work) loading = undefined;
    });
    loading = work;
  }
  return loading;
}

async function run(skipCache: boolean) {
  const token = currentToken();
  const owner = accountKey(token);
  if (!token || !owner) return;
  if (!validSession(token)) {
    set({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended. Sign in again.' } });
    return;
  }
  const started = session;
  const stale = () => session !== started;
  set({ loadError: null });
  startPolling();
  let verifiedProfile: Profile | undefined;

  if (!get().loaded && !skipCache) {
    let saved = await readLocal(owner);
    const role = claimsOf(token)?.role;
    // Preserve existing owner data on upgrade; never adopt an unscoped staff cache.
    if (!saved && role === 'restaurant_admin') {
      const oldKey = restaurantIdOf(token);
      const legacy = oldKey ? await readLocal(oldKey) : null;
      if (legacy?.profile?.role === 'restaurant_admin') saved = legacy;
    }
    if (saved && (saved.profile?.role !== role || (saved.account != null && saved.account !== owner) || (role === 'restaurant_staff' && saved.account !== owner))) saved = null;
    if (saved && role === 'restaurant_staff') {
      try {
        verifiedProfile = await loadProfile(token);
        if (verifiedProfile.role !== 'restaurant_staff' || accessOf(verifiedProfile) !== accessOf(saved.profile)) {
          // Retain unsent data for recovery without displaying it under changed permissions.
          if (saved.pendingSync) {
            try {
              await writeLocal(`${owner}-prior-access`, saved);
            } catch {
              if (!stale()) set({ loadError: 'Permissions changed. Could not preserve changes waiting on this device. Try again.' });
              return;
            }
          }
          saved = null;
        }
      } catch (error) {
        if (!isRetryable(error)) {
          if (!stale()) set({ loadError: messageOf(error), syncBlocked: [401, 403].includes(statusOf(error)) ? { kind: 'auth', message: 'Your sign-in ended. Sign in again.' } : null });
          return;
        }
      }
    }
    if (stale()) return;
    if (saved) {
      syncBase = saved.syncBase;
      migrate = !saved.syncBase;
      set({ data: clean(saved.data), profile: verifiedProfile ?? saved.profile, loaded: true, pendingSync: saved.pendingSync || migrate });
      durableRev = localRev;
      if (!saved.account && await saveHere(saved.pendingSync || migrate)) {
        const legacyKey = restaurantIdOf(token);
        if (legacyKey) await deleteLocal(legacyKey).catch(() => {});
      }
    }
  }

  if (get().pendingSync && !get().syncBlocked) {
    if (!(await saveNow()) || stale()) return;
  }

  const revAtStart = localRev;
  try {
    if (get().loaded && syncBase) {
      const [{ rev }, profile] = await Promise.all([api<{ rev: number }>('/state/rev', { token }), verifiedProfile ?? loadProfile(token)]);
      if (stale()) return;
      verifiedProfile = profile;
      if (Number(rev) === syncBase.rev && accessOf(profile) === accessOf(get().profile)) {
        set({ profile });
        if (profile.role === 'restaurant_admin' && needsMenu(get().data)) {
          localRev++;
          set((s) => ({ data: { ...s.data, menu: planWebsiteMenu(s.data.menu).menu }, pendingSync: true }));
          scheduleSave();
        }
        return;
      }
      if (profile.role === 'restaurant_staff' && accessOf(profile) !== accessOf(get().profile) && !get().pendingSync) {
        set({ data: emptyData(), profile: {}, loaded: false });
        syncBase = null;
        await deleteLocal(owner).catch(() => {});
      }
    }
    const [state, profile] = await Promise.all([api<PosData>('/state', { token }), verifiedProfile ?? loadProfile(token)]);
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
    durableRev = localRev;
    await saveHere(false);
    if (fresh.startMenu) {
      localRev++;
      set({ pendingSync: true });
      scheduleSave();
    }
  } catch (e) {
    if (stale()) return;
    if ([401, 403].includes(statusOf(e))) {
      set({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended. Sign in again.' } });
    } else if (!get().loaded) {
      set({ loadError: messageOf(e) });
    }
    // Otherwise: offline, the counter works on from the copy on this device.
  }
}

function startPolling() {
  if (pollTimer) return;
  let polling = false;
  pollTimer = setInterval(async () => {
    const token = currentToken();
    const s = get();
    if (polling || loading || !token || !s.loaded || s.pendingSync || s.syncBlocked || !syncBase) return;
    const started = session;
    polling = true;
    try {
      const [{ rev, appLock }, profile] = await Promise.all([
        api<{ rev: number; appLock?: AppLockStatus }>('/state/rev', { token }),
        isOwnerProfile() ? Promise.resolve(s.profile) : loadProfile(token),
      ]);
      if (session === started && appLock && !get().pendingSync) {
        set(current => ({ profile: { ...current.profile, appLock } }));
      }
      if (session === started && !loading && syncBase && !get().pendingSync &&
          (Number(rev) !== syncBase.rev || accessOf(profile) !== accessOf(s.profile))) {
        if (accessOf(profile) !== accessOf(s.profile)) {
          set({ data: emptyData(), profile: {}, loaded: false });
          syncBase = null;
          const key = accountKey(token);
          if (key) await deleteLocal(key).catch(() => {});
          if (session === started) await load(true);
        } else {
          await load();
        }
      }
    } catch (e) {
      if (session === started && [401, 403].includes(statusOf(e))) set({ syncBlocked: { kind: 'auth', message: 'Your sign-in ended or permissions changed. Sign in again.' } });
    } finally {
      polling = false;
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
  durableRev = -1;
  migrate = false;
  loading = undefined;
  chain = Promise.resolve(true);
  set(signedOut());
}

/** Last resort when the server keeps refusing this device's changes: drop them and take the server's copy. */
export async function discardLocalChanges() {
  const owner = accountKey(currentToken());
  forget();
  if (owner) await deleteLocal(owner);
  await load();
}

/** Replaces everything with a backup file's data, here and (through the sync) on every device. */
export async function replaceAllData(data: Partial<PosData>): Promise<boolean> {
  if (!isOwnerProfile() || !validSession(currentToken())) return false;
  localRev++;
  set({ data: clean(data), loaded: true, pendingSync: true, syncBlocked: null });
  return saveNow();
}

/**
 * Signs out. The restaurant's data stays saved on this device under its own name: changes that could not be sent
 * go up the next time it signs in here.
 */
export async function signOut() {
  if (get().loaded && get().pendingSync) {
    await saveHere(true);
    if (durableRev < localRev) await saveNow();
    if (get().pendingSync && durableRev < localRev) {
      showToast('Changes are not saved yet. Stay signed in and try again.');
      return false;
    }
  }
  const token = currentToken();
  if (token) void api('/auth/logout', { method: 'POST', token }).catch(() => {});
  useAuthStore.getState().clear();
  forget();
  return true;
}

/** After signing in again: the earlier refusal no longer counts. */
export function startSession() {
  forget();
  return load();
}
