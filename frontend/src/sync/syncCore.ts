import type { PosData, SyncBase } from './types';

/* ------------------------------------------------------------------
 * Several devices can change the restaurant's data at once. The server
 * merges a save with what the others changed (backend/lib/stateSync.js).
 * For that every save carries:
 *   _rev            the revision this device last saw,
 *   _mt on items    when this device last changed the item (newer wins),
 *   uid on orders   a random id, so equal order numbers never overwrite,
 *   _sync.deleted   items removed here, so a merge cannot bring them back.
 * ------------------------------------------------------------------ */

type Item = Record<string, unknown> & { id?: unknown; _mt?: number; uid?: string };

const SKIP = new Set(['staff']);
const isObject = (x: unknown): x is Item => typeof x === 'object' && x !== null && !Array.isArray(x);
const isIdArray = (a: unknown): a is Item[] => Array.isArray(a) && a.length > 0 && a.every((x) => isObject(x) && x.id != null);

const random = () => Math.random().toString(36).slice(2, 12);

export function newUid(): string {
  const c = globalThis.crypto as Crypto | undefined;
  return c?.randomUUID?.() ?? `${Date.now().toString(36)}${random()}${random()}`;
}

/** Orders, dishes and the rest are replaced, never changed in place, so a fingerprint stays right per object. */
const hashes = new WeakMap<object, string>();

function hashOf(item: Item): string {
  let hash = hashes.get(item);
  if (hash === undefined) {
    const rest = { ...item };
    delete rest._mt;
    hash = JSON.stringify(rest);
    hashes.set(item, hash);
  }
  return hash;
}

/** Keep references to identical rows so a background sync does not redraw every dish or order. */
export function reuseUnchangedItems<T extends Item>(previous: T[], incoming: T[]): T[] {
  let unchanged = previous.length === incoming.length;
  const items = incoming.map((row, i) => {
    const old = previous[i];
    if (old === row || (isObject(old) && isObject(row) && old.id === row.id && old._mt === row._mt && hashOf(old) === hashOf(row))) {
      return old;
    }
    unchanged = false;
    return row;
  });
  return unchanged ? previous : items;
}

function listKeys(data: PosData, base: SyncBase | null): string[] {
  const keys = new Set(Object.keys(base?.items ?? {}));
  for (const k of Object.keys(data)) if (!SKIP.has(k) && isIdArray(data[k])) keys.add(k);
  return [...keys];
}

export function snapshot(data: PosData, rev: number): SyncBase {
  const items: SyncBase['items'] = {};
  for (const k of listKeys(data, null)) {
    items[k] = Object.fromEntries((data[k] as Item[]).map((o) => [String(o.id), hashOf(o)]));
  }
  return { rev, items };
}

/**
 * The body for PUT /api/state. Changed items get their change time (`_mt`) in place, so it is saved here too.
 * `migrate` = a first upload without knowing the server's copy: the server keeps its own version of items both have.
 */
export function prepare(data: PosData, base: SyncBase | null, migrate: boolean) {
  const now = Date.now();
  const deleted: Record<string, string[]> = {};
  for (const k of listKeys(data, base)) {
    const before = base?.items[k] ?? {};
    const seen = new Set<string>();
    for (const o of (Array.isArray(data[k]) ? data[k] : []) as Item[]) {
      if (!isObject(o) || o.id == null) continue;
      if (k === 'orders' && !o.uid) {
        o.uid = newUid();
        hashes.delete(o);
      }
      const id = String(o.id);
      seen.add(id);
      if (before[id] !== hashOf(o)) o._mt = now;
    }
    const gone = Object.keys(before).filter((id) => !seen.has(id));
    if (gone.length && !migrate) deleted[k] = gone;
  }
  const body: Record<string, unknown> = {
    ...data,
    _rev: migrate || !base ? undefined : base.rev,
    _sync: migrate ? { migrate: true } : { deleted },
  };
  delete body.staff;
  return body;
}

/** Uploads photos that are still inside the menu and returns the menu with links in their place. */
export async function uploadPhotos(data: PosData, upload: (dataUrl: string) => Promise<string>): Promise<Map<string, string>> {
  const links = new Map<string, string>();
  for (const dish of data.menu) {
    if (typeof dish.image === 'string' && dish.image.startsWith('data:') && !links.has(dish.image)) {
      links.set(dish.image, await upload(dish.image));
    }
  }
  return links;
}

export function withPhotoLinks(data: PosData, links: Map<string, string>): PosData {
  if (links.size === 0) return data;
  return {
    ...data,
    menu: data.menu.map((d) => (d.image && links.has(d.image) ? { ...d, image: links.get(d.image) } : d)),
  };
}
