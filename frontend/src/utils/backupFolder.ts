import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';

import { isOwner } from '../store/access';
import { useDocStore } from '../sync/docStore';
import { createBackup } from './backup';

// Android. In the browser there is no such folder: see backupFolder.web.ts.

const KEY = 'alfarooq-pos/backup-folder';
const KEEP_DAYS = 30;

export const hasFolders = Platform.OS === 'android';

/** "Phone storage/Documents/Craving Point", or null when none is chosen. */
export async function backupFolder(): Promise<string | null> {
  const uri = await AsyncStorage.getItem(KEY);
  if (!uri) return null;
  return decodeURIComponent(uri.split('/tree/').pop() ?? '').replace(/^primary:/, 'Phone storage/') || 'Chosen folder';
}

/** Asks for a folder, remembers it and writes the first copy. Android keeps the permission. */
export async function chooseBackupFolder(): Promise<void> {
  const dir = await Directory.pickDirectoryAsync();
  if (!dir?.uri) return;
  await AsyncStorage.setItem(KEY, dir.uri);
  await saveToFolder();
}

export const forgetBackupFolder = () => AsyncStorage.removeItem(KEY);

/** Writes today's copy (over an earlier one from today) and removes copies older than 30 days. */
export async function saveToFolder(): Promise<void> {
  const uri = hasFolders ? await AsyncStorage.getItem(KEY) : null;
  // Staff get only a part of the data: a copy of that would look like a full backup.
  if (!uri || !isOwner(useDocStore.getState().profile)) return;
  const { name, prefix, json } = createBackup();
  let dir: Directory;
  let files: (Directory | File)[];
  try {
    dir = new Directory(uri);
    files = dir.list();
  } catch {
    throw new Error('The backup folder cannot be opened. Choose it again.');
  }
  for (const f of files) {
    if (!(f instanceof File) || !f.name.startsWith(prefix)) continue;
    const age = (Date.now() - Date.parse(f.name.slice(prefix.length, prefix.length + 10))) / 86_400_000;
    if (f.name === name || age > KEEP_DAYS) f.delete();
  }
  await dir.createFile(name, 'application/json').write(json);
}
