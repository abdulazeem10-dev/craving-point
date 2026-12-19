// Multi-device sync helpers (same rules as frontend/sync-client.js on the website).
// The server merges a save with changes other devices made since this device last loaded
// (backend/lib/stateSync.js). For that the client sends:
//   _rev            the revision it last saw,
//   _mt on items    when this device last changed that item (newer change wins on the server),
//   uid on orders   a random id, so two devices that create the same order number keep both orders,
//   _sync.deleted   items removed on this device since the last save, so a merge cannot bring them back.

export type SyncBase = { rev: number; items: Record<string, Record<string, string>> };

const SKIP = new Set(['staff']);
const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
const isIdArray = (a: any) => Array.isArray(a) && a.length > 0 && a.every((x) => isObj(x) && x.id != null);

const newUid = () => {
  const c: any = (globalThis as any).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
};

const hashOf = (o: any) => {
  const { _mt, ...rest } = o;
  return JSON.stringify(rest);
};

function collectionKeys(state: any, base: SyncBase | null) {
  const keys = new Set(Object.keys(base?.items || {}));
  for (const k of Object.keys(state || {})) if (!SKIP.has(k) && isIdArray(state[k])) keys.add(k);
  return [...keys];
}

/** What the device has right after a load or a save: revision + a fingerprint of every item. */
export function snapshot(state: any, rev?: number): SyncBase {
  const items: SyncBase['items'] = {};
  for (const k of collectionKeys(state, null)) {
    const m: Record<string, string> = {};
    for (const o of state[k]) m[String(o.id)] = hashOf(o);
    items[k] = m;
  }
  return { rev: rev !== undefined ? rev : Number(state?._rev) || 0, items };
}

/**
 * Builds the PUT /api/state body. Stamps changed items (mutates them), so take snapshot() right after.
 * migrate = first upload of data this phone kept offline: the server keeps its own copy of items both have.
 */
export function prepare(state: any, base: SyncBase | null, migrate = false) {
  const now = Date.now();
  for (const o of Array.isArray(state.orders) ? state.orders : []) if (isObj(o) && !o.uid) o.uid = newUid();
  const deleted: Record<string, string[]> = {};
  const prevAll = base?.items || {};
  for (const k of collectionKeys(state, base)) {
    const prev = prevAll[k] || {};
    const seen = new Set<string>();
    for (const o of Array.isArray(state[k]) ? state[k] : []) {
      if (!isObj(o) || o.id == null) continue;
      const id = String(o.id);
      seen.add(id);
      if (prev[id] !== hashOf(o)) o._mt = now;
    }
    const gone = Object.keys(prev).filter((id) => !seen.has(id));
    if (gone.length && !migrate) deleted[k] = gone;
  }
  const payload: any = { ...state, _rev: migrate || !base ? undefined : base.rev, _sync: migrate ? { migrate: true } : { deleted } };
  delete payload.staff;
  return payload;
}

/** Uploads photos still embedded in the menu and replaces them with links. upload(dataUrl) → url */
export async function uploadImages(state: any, upload: (dataUrl: string) => Promise<string>) {
  let changed = false;
  for (const item of Array.isArray(state.menu) ? state.menu : []) {
    if (!isObj(item)) continue;
    if (typeof item.image === 'string' && item.image.startsWith('data:')) {
      item.image = await upload(item.image);
      changed = true;
    }
    if (isObj(item.variantImages)) {
      for (const k of Object.keys(item.variantImages)) {
        const v = item.variantImages[k];
        if (typeof v === 'string' && v.startsWith('data:')) {
          item.variantImages[k] = await upload(v);
          changed = true;
        }
      }
    }
  }
  return changed;
}
