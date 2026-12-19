import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

// All POS data (menu, orders, cash flow...) lives in a file on this phone, one file per restaurant.
// A file is used instead of AsyncStorage because AsyncStorage on Android is capped at ~6 MB,
// which months of orders would fill up.

// syncBase: what the server had when this phone last synced (see syncCore.ts). A file without it was written
// by a version that kept data only on the phone, so its data is merged into the server copy on the next sync.
export type Saved = { data: any; profile: any; owner: string | null; savedAt: string; pendingSync?: boolean; syncBase?: any };

const LEGACY_KEY = 'al-farooq-pos-cache-v1'; // earlier versions kept everything in AsyncStorage

const safe = (s: string) => String(s || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
const dataFile = (owner: string | null) => new File(Paths.document, `pos-data-${safe(owner || 'default')}.json`);
const tempFile = (owner: string | null) => new File(Paths.document, `pos-data-${safe(owner || 'default')}.tmp`);

let chain: Promise<any> = Promise.resolve();

export async function readLocal(owner: string | null): Promise<Saved | null> {
  const f = dataFile(owner);
  try {
    if (f.exists) {
      const parsed = JSON.parse(await f.text());
      if (parsed?.data) return parsed;
    }
  } catch {
    // never lose a damaged file: keep a copy next to it before anything else is written
    try { await f.copy(new File(Paths.document, `pos-data-${safe(owner || 'default')}.damaged-${Date.now()}.json`)); } catch {}
  }
  // a write that was cut off half way (phone switched off) leaves the previous file intact,
  // but if only the temp file made it, use that
  try {
    const t = tempFile(owner);
    if (t.exists) {
      const parsed = JSON.parse(await t.text());
      if (parsed?.data) return parsed;
    }
  } catch {}
  // move data saved by an earlier version of the app into the file
  try {
    const raw = await AsyncStorage.getItem(LEGACY_KEY);
    if (raw) {
      const c = JSON.parse(raw);
      if (c?.data && (!c.owner || !owner || c.owner === owner)) {
        const saved: Saved = { data: c.data, profile: c.profile || {}, owner, savedAt: c.savedAt || new Date().toISOString() };
        await writeLocal(saved);
        await AsyncStorage.removeItem(LEGACY_KEY);
        return saved;
      }
    }
  } catch {}
  return null;
}

// Writes go one after another, through a temp file, so a crash never leaves a half-written file.
export function writeLocal(saved: Saved): Promise<void> {
  const run = async () => {
    const json = JSON.stringify(saved);
    const t = tempFile(saved.owner);
    if (t.exists) t.delete();
    t.create();
    await t.write(json);
    const f = dataFile(saved.owner);
    if (f.exists) f.delete();
    t.move(f);
  };
  chain = chain.then(run, run);
  return chain;
}

export async function deleteLocal(owner: string | null) {
  try { const f = dataFile(owner); if (f.exists) f.delete(); } catch {}
  try { const t = tempFile(owner); if (t.exists) t.delete(); } catch {}
  try { await AsyncStorage.removeItem(LEGACY_KEY); } catch {}
}
