import type { SavedCopy } from './types';

// Browser: IndexedDB, because localStorage is capped at about 5 MB. The phone version is localDb.ts.

const DB = 'alfarooq-pos';
const STORE = 'restaurants';

let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = undefined;
      reject(req.error ?? new Error('This browser does not let the website save data.'));
    };
  });
  return opening;
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('Could not save in this browser.'));
  });
}

export async function readLocal(owner: string): Promise<SavedCopy | null> {
  try {
    const saved = await run<SavedCopy | undefined>('readonly', (s) => s.get(owner));
    return saved?.data ? saved : null;
  } catch {
    return null;
  }
}

export async function writeLocal(owner: string, saved: SavedCopy): Promise<void> {
  await run('readwrite', (s) => s.put(saved, owner));
}

export async function deleteLocal(owner: string): Promise<void> {
  await run('readwrite', (s) => s.delete(owner)).catch(() => {});
}
