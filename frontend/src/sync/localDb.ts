import { File, Paths } from 'expo-file-system';

import type { SavedCopy } from './types';

// Phones and tablets: one file per restaurant. AsyncStorage is not used because Android caps it at about 6 MB,
// which a month of orders can fill. The browser version is localDb.web.ts.

const nameOf = (owner: string) => `pos-data-${owner.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
const dataFile = (owner: string) => new File(Paths.document, `${nameOf(owner)}.json`);
const tempFile = (owner: string) => new File(Paths.document, `${nameOf(owner)}.tmp`);

async function readFile(file: File): Promise<SavedCopy | null> {
  try {
    if (!file.exists) return null;
    const saved = JSON.parse(await file.text()) as SavedCopy;
    return saved?.data ? saved : null;
  } catch {
    return null;
  }
}

/** A write cut off half way (phone switched off) leaves the earlier file, or the finished temporary one. */
export async function readLocal(owner: string): Promise<SavedCopy | null> {
  return (await readFile(dataFile(owner))) ?? (await readFile(tempFile(owner)));
}

let chain: Promise<void> = Promise.resolve();

/** Writes go one after another, each through a temporary file, so a crash never leaves half a file. */
export function writeLocal(owner: string, saved: SavedCopy): Promise<void> {
  const run = async () => {
    const temp = tempFile(owner);
    if (temp.exists) temp.delete();
    temp.create();
    await temp.write(JSON.stringify(saved));
    const file = dataFile(owner);
    if (file.exists) file.delete();
    await temp.move(file);
  };
  chain = chain.then(run, run);
  return chain;
}

export function deleteLocal(owner: string): Promise<void> {
  const run = async () => {
    for (const f of [dataFile(owner), tempFile(owner)]) if (f.exists) f.delete();
  };
  chain = chain.then(run, run);
  return chain;
}
