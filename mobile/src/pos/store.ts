import { create } from 'zustand';
import { deleteLocal, readLocal, writeLocal } from './localDb';
import { apiRequest, tokenRestaurantId } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { ensurePosMenu } from './data';
import { prepare, snapshot, uploadImages, type SyncBase } from './syncCore';
import type { Line } from './helpers';

type Customer = { name: string; phone: string; address: string };

type PosStore = {
  data: any; // the website's state object: menu, inventory, orders, suppliers, purchases, expenses, nextOrderNo...
  profile: any; // GET /profile
  loaded: boolean;
  loading: boolean;
  error: string | null;
  toast: string | null;
  rev: number; // bumps on every change so screens re-render
  pendingSync: boolean; // true while changes saved on this phone have not reached the server yet
  // the server refused the changes saved on this phone; retrying will not help.
  // 'auth' = login expired (they sync after signing in again), 'rejected' = the server will not accept them.
  syncBlocked: { kind: 'auth' | 'rejected'; message: string } | null;
  discardLocalChanges: () => Promise<void>;
  replaceAllData: (data: any) => Promise<void>;

  // cart for a new takeaway/delivery order (same fields as the website's ui.cart*)
  cart: Line[];
  cartType: 'takeaway' | 'delivery';
  cartCustomer: Customer;
  activeCategory: string;

  // global modals (same ui.* fields as the website); rendered once by <GlobalModals/> in app/_layout.tsx
  popupOrderNo: number | null; // order popup (view / add items / cancel / settle)
  settlementOrderNo: number | null; // settlement sheet (payment method + discount)
  settlementMethod: string;
  settlementDiscount: number;
  settlementDiscountType: 'amount' | 'percent';
  dishModal: { itemId: string; target: MenuTarget } | null; // dish options sheet (variant / half-full / style)
  openOrderPopup: (no: number | null) => void;
  openSettlement: (no: number | null) => void;
  setSettlement: (p: Partial<{ method: string; discount: number; discountType: 'amount' | 'percent' }>) => void;
  openDish: (m: { itemId: string; target: MenuTarget } | null) => void;

  load: () => Promise<void>;
  // Change `data` (the callback gets the current copy), save it on the phone, then sync.
  // Resolves true once the change is safely saved on the phone, even if the server sync has to wait.
  commit: (fn: (data: any) => void) => Promise<boolean>;
  persist: () => Promise<boolean>;
  req: <T = any>(path: string, opts?: RequestInit) => Promise<T>;
  showToast: (msg: string) => void;
  setCart: (cart: Line[]) => void;
  setCartType: (t: 'takeaway' | 'delivery') => void;
  setCartCustomer: (c: Partial<Customer>) => void;
  setActiveCategory: (c: string) => void;
  clearCart: () => void;
  reset: () => void;
};

export type MenuTarget = { kind: 'cart' } | { kind: 'table'; tableNo: number } | { kind: 'order'; orderNo: number };

// Where the restaurant's data lives: on this phone AND on the server.
// Every change is written to the phone first (works offline), then sent to the server, which merges it with
// changes from the website and other phones (see syncCore.ts and backend/lib/stateSync.js). The phone checks
// every few seconds whether another device changed something and downloads it.
export const SERVER_SYNC = true;

let retryTimer: any = null;
// Counts local changes. A server download that started before a local change must not overwrite it.
let localRev = 0;
// What the server had when this phone last synced; null = never synced (data kept offline by an older version).
let syncBase: SyncBase | null = null;
// The phone has data from the time it kept everything offline: merge it into the server copy once.
let migratePending = false;

// Offline, timed out or the server is down/waking up: worth retrying. A 4xx means the server refused the data.
const isRetryable = (e: any) => {
  const st = Number(e?.status) || 0;
  if (!st) return true;
  return st >= 500 || st === 408 || st === 429;
};

const currentOwner = () => tokenRestaurantId(useAuthStore.getState().token);

async function writeCache(data: any, profile: any, pendingSync: boolean) {
  try {
    await writeLocal({ data, profile, pendingSync, syncBase, owner: currentOwner(), savedAt: new Date().toISOString() });
  } catch (e: any) {
    usePos.getState().showToast('Could not save on this phone: ' + (e?.message || 'storage error'));
  }
}

// Deletes this restaurant's data from the phone (used to drop changes the server refused).
export async function clearPosCache() {
  syncBase = null;
  migratePending = false;
  await deleteLocal(currentOwner());
}

function baseState(state: any) {
  return {
    ...state,
    menu: Array.isArray(state?.menu) ? state.menu : [],
    inventory: Array.isArray(state?.inventory) ? state.inventory : [],
    orders: Array.isArray(state?.orders) ? state.orders : [],
    reservations: Array.isArray(state?.reservations) ? state.reservations : [],
    suppliers: state?.suppliers || [],
    purchases: state?.purchases || [],
    expenses: state?.expenses || [],
    tableCount: Number(state?.tableCount) || 10,
    stockBatches: Array.isArray(state?.stockBatches) ? state.stockBatches : [],
  };
}

function normalizeState(state: any) {
  const data: any = baseState(state);
  data.menu = ensurePosMenu(data.menu).menu;
  return data;
}

// Server copy → phone copy. The sync position is taken before the standard menu is applied, so dishes the
// app adds to an old menu count as a change and are saved back.
function fromServer(state: any) {
  const raw = baseState(state);
  const base = snapshot(raw, Number(state?._rev) || 0);
  const ensured = ensurePosMenu(raw.menu);
  return { data: { ...raw, menu: ensured.menu }, base, menuChanged: ensured.migrated };
}

// Copy the top level and every top-level array, so screens that memoize on data.orders / data.menu /
// data.cashMovements see a new reference after each change.
function freshCopy(data: any) {
  const d: any = { ...data };
  for (const k of Object.keys(d)) if (Array.isArray(d[k])) d[k] = [...d[k]];
  return d;
}

const EMPTY_CUSTOMER: Customer = { name: '', phone: '', address: '' };
let writeChain: Promise<any> = Promise.resolve();
let toastTimer: any = null;
// A change shows on screen at once and is saved a moment later, so a tap never waits for the save.
// Quick taps in a row share one save.
let saveTimer: any = null;
const SAVE_DELAY_MS = 300;
let pollTimer: any = null;
const POLL_MS = 15000;

export const usePos = create<PosStore>()((set, get) => ({
  data: { menu: [], inventory: [], orders: [], suppliers: [], purchases: [], expenses: [] },
  profile: {},
  loaded: false,
  loading: false,
  error: null,
  toast: null,
  rev: 0,
  pendingSync: false,
  syncBlocked: null,
  cart: [],
  cartType: 'takeaway',
  cartCustomer: { ...EMPTY_CUSTOMER },
  activeCategory: 'Rice',
  popupOrderNo: null,
  settlementOrderNo: null,
  settlementMethod: 'Cash',
  settlementDiscount: 0,
  settlementDiscountType: 'amount',
  dishModal: null,
  openOrderPopup: (no) => set({ popupOrderNo: no }),
  openSettlement: (no) => set({ settlementOrderNo: no, settlementMethod: 'Cash', settlementDiscount: 0, settlementDiscountType: 'amount' }),
  setSettlement: (p) =>
    set((st) => ({
      settlementMethod: p.method ?? st.settlementMethod,
      settlementDiscount: p.discount ?? st.settlementDiscount,
      settlementDiscountType: p.discountType ?? st.settlementDiscountType,
    })),
  openDish: (dishModal) => set({ dishModal }),

  req: (path, opts = {}) => apiRequest(path, opts, useAuthStore.getState().token),

  load: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return;
    set({ loading: !get().loaded, error: null });
    const me = tokenRestaurantId(token);
    startPolling();

    // 1) show what is saved on this phone straight away (works with no internet)
    if (!get().loaded) {
      // each restaurant has its own file, so another restaurant signing in on this phone never sees or replaces it
      const c = await readLocal(me);
      if (c?.data) {
        syncBase = c.syncBase || null;
        // a file without a sync position comes from the version that kept data only on the phone
        migratePending = !c.syncBase;
        const cached = normalizeState(c.data);
        const menuChanged = JSON.stringify(cached.menu) !== JSON.stringify(c.data.menu || []);
        set((st) => ({ data: cached, profile: c.profile || {}, loaded: true, loading: false, pendingSync: Boolean(c.pendingSync) || migratePending || menuChanged, rev: st.rev + 1 }));
      }
    }

    // 2) changes made on this phone go up first, so the server copy never overwrites them
    if (get().pendingSync && !get().syncBlocked) {
      const ok = await get().persist();
      if (!ok) { set({ loading: false }); return; }
    }

    // 3) refresh from the server (skipped when nothing changed there since this phone last synced)
    const revAtStart = localRev;
    try {
      if (get().loaded && syncBase) {
        const r = await apiRequest<{ rev: number }>('/state/rev', {}, token);
        if (Number(r?.rev) === syncBase.rev) {
          set({ loading: false });
          refreshProfile(token);
          return;
        }
      }
      const [state, profile] = await Promise.all([apiRequest('/state', {}, token), apiRequest('/profile', {}, token)]);
      if (localRev !== revAtStart || get().pendingSync || useAuthStore.getState().token !== token) {
        // something was changed on the phone while downloading: keep the phone's copy (it is being synced)
        set({ profile: profile || get().profile, loading: false });
        return;
      }
      const { data, base, menuChanged } = fromServer(state);
      syncBase = base;
      migratePending = false;
      set((st) => ({ data, profile: profile || {}, loaded: true, loading: false, pendingSync: false, syncBlocked: null, rev: st.rev + 1 }));
      await writeCache(data, profile || {}, false);
      if (menuChanged && (profile?.role || '') === 'restaurant_admin') scheduleSave();
    } catch (e: any) {
      if (Number(e?.status) === 401) {
        set({ loading: false, syncBlocked: { kind: 'auth', message: 'Login expired. Sign in again to sync this phone.' } });
        return;
      }
      if (get().loaded) { set({ loading: false }); return; } // offline: keep working from the copy on this phone
      // first use with no internet: start with the standard menu; it is merged with the server copy later
      const data = normalizeState({});
      migratePending = true;
      set((st) => ({ data, loaded: true, loading: false, pendingSync: true, rev: st.rev + 1 }));
      await writeCache(data, get().profile, true);
    }
  },

  persist: () => {
    clearTimeout(saveTimer);
    saveTimer = null;
    const run = async () => {
      const token = useAuthStore.getState().token;
      const { profile } = get();
      const sentRev = localRev; // the version being uploaded
      set({ pendingSync: true });
      await writeCache(get().data, profile, true); // always safe on the phone first
      if (!token) return false;
      try {
        // photos go up separately, so the saved data stays small
        const working = get().data;
        await uploadImages(working, async (dataUrl) => {
          const r = await apiRequest<{ url: string }>('/images', { method: 'POST', body: JSON.stringify({ dataUrl }) }, token);
          return r.url;
        });
        const migrate = migratePending;
        const body = prepare(working, syncBase, migrate);
        const snap = snapshot(working, syncBase?.rev ?? 0);
        const res: any = await apiRequest('/state', { method: 'PUT', body: JSON.stringify(body) }, token);
        clearTimeout(retryTimer);
        migratePending = false;
        const changedMeanwhile = localRev !== sentRev;
        if (res?.state && !changedMeanwhile) {
          // another device saved in between: take the merged copy (it includes this phone's changes)
          const merged = fromServer(res.state);
          syncBase = merged.base;
          set((st) => ({ data: merged.data, rev: st.rev + 1 }));
        } else if (res?.state) {
          // more changes were made on this phone meanwhile; they are merged again on the next save
          syncBase = { ...snap, rev: syncBase?.rev ?? 0 };
        } else {
          syncBase = { ...snap, rev: Number(res?.rev) || 0 };
        }
        set({ pendingSync: changedMeanwhile, syncBlocked: null });
        await writeCache(get().data, get().profile, changedMeanwhile);
        if (changedMeanwhile) scheduleSave();
        return true;
      } catch (e: any) {
        const msg = e?.message || '';
        clearTimeout(retryTimer);
        if (isRetryable(e)) {
          retryTimer = setTimeout(() => { if (get().pendingSync && !get().syncBlocked) get().persist(); }, 20000);
          return true; // safe on this phone; it syncs when the connection is back
        }
        if (Number(e?.status) === 401) {
          // keep the changes on the phone; they are sent after signing in again
          set({ syncBlocked: { kind: 'auth', message: 'Login expired. Sign in again to sync the changes saved on this phone.' } });
          get().showToast('Login expired. Sign in again to sync.');
        } else {
          set({ syncBlocked: { kind: 'rejected', message: msg || 'The server refused the changes saved on this phone.' } });
          get().showToast(msg || 'Could not save to server');
        }
        return false;
      }
    };
    writeChain = writeChain.then(run, run);
    return writeChain;
  },

  commit: async (fn) => {
    const d = freshCopy(get().data);
    fn(d);
    localRev++;
    set((s) => ({ data: d, rev: s.rev + 1, pendingSync: true }));
    // saving (phone, then server) happens right after the screen updates; a failed save shows its own message
    scheduleSave();
    return true;
  },

  // Replace everything with a backup file's data (on this phone and, through the sync, on every device).
  replaceAllData: async (incoming) => {
    clearTimeout(retryTimer);
    clearTimeout(saveTimer);
    saveTimer = null;
    localRev++;
    const data = normalizeState(incoming);
    set((st) => ({ data, loaded: true, loading: false, pendingSync: true, rev: st.rev + 1, cart: [], popupOrderNo: null, settlementOrderNo: null, dishModal: null }));
    await get().persist();
  },

  // Last resort when the server keeps refusing this phone's changes: drop them and take the server copy.
  discardLocalChanges: async () => {
    clearTimeout(retryTimer);
    localRev++;
    await clearPosCache();
    set({ pendingSync: false, syncBlocked: null, loaded: false });
    await get().load();
  },

  showToast: (msg) => {
    set({ toast: msg });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toast: null }), 2600);
  },

  setCart: (cart) => set((s) => ({ cart, rev: s.rev + 1 })),
  setCartType: (cartType) => set({ cartType }),
  setCartCustomer: (c) => set((s) => ({ cartCustomer: { ...s.cartCustomer, ...c } })),
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  clearCart: () => set((s) => ({ cart: [], cartCustomer: { ...EMPTY_CUSTOMER }, rev: s.rev + 1 })),
  reset: () => {
    // callers write waiting changes first (flushPendingSave) while the restaurant is still signed in
    clearTimeout(saveTimer);
    clearTimeout(retryTimer);
    clearInterval(pollTimer);
    saveTimer = null;
    pollTimer = null;
    syncBase = null;
    migratePending = false;
    set({
      data: { menu: [], inventory: [], orders: [], suppliers: [], purchases: [], expenses: [] },
      profile: {},
      loaded: false,
      pendingSync: false,
      syncBlocked: null,
      cart: [],
      cartCustomer: { ...EMPTY_CUSTOMER },
      popupOrderNo: null,
      settlementOrderNo: null,
      dishModal: null,
    });
  },
}));

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; usePos.getState().persist(); }, SAVE_DELAY_MS);
}

function refreshProfile(token: string) {
  // the restaurant details (name, staff permissions) refresh in the background; nothing waits for them
  apiRequest('/profile', {}, token)
    .then((profile) => { if (profile && useAuthStore.getState().token === token) usePos.setState({ profile }); })
    .catch(() => {});
}

// While the app is open, check every few seconds whether another device (website, other phones) changed
// something, and download it. Only the small revision number is fetched unless there is a change.
function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(async () => {
    const st = usePos.getState();
    const token = useAuthStore.getState().token;
    if (!token || !st.loaded || st.pendingSync || st.syncBlocked || saveTimer || !syncBase) return;
    try {
      const r = await apiRequest<{ rev: number }>('/state/rev', {}, token);
      if (Number(r?.rev) !== syncBase?.rev && !usePos.getState().pendingSync) await usePos.getState().load();
    } catch {}
  }, POLL_MS);
}

export function stopPolling() {
  clearInterval(pollTimer);
  pollTimer = null;
}

// Write any waiting change now (the app is going to the background and may be closed).
export function flushPendingSave() {
  if (saveTimer) return usePos.getState().persist();
  return writeChain;
}
