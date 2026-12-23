import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as MailComposer from 'expo-mail-composer';
import { usePos } from './store';
import { useAuthStore } from '../store/authStore';
import { apiRequest, tokenRestaurantId } from '../services/api';
import { getOrders, lineDisplayName, lineQty, orderNoOf, orderStatusOf, orderTableNo, orderTypeLabel } from './helpers';

// Backups: an extra copy of the restaurant's data outside the server. Every day the app asks the owner to save a
// backup. Tapping "Back up" saves the file in the phone folder they chose (if any), then opens the share menu so
// they can send it to Gmail (email it to themselves) or Google Drive. A new phone restores from that file.

const APP_ID = 'al-farooq-pos';
const rid = () => tokenRestaurantId(useAuthStore.getState().token) || 'default';
const lastKey = () => `al-farooq-last-backup:${rid()}`; // last Gmail/Drive backup
const folderKey = 'al-farooq-backup-folder'; // the phone folder the owner picked (one per phone)
const emailKey = () => `al-farooq-backup-email:${rid()}`; // the Gmail address backups are sent to
const KEEP_DAYS = 30; // daily copies kept in the phone folder

const pad = (n: number) => String(n).padStart(2, '0');
const dateStamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fileSafe = (s: string) => String(s || '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'Restaurant';

export async function getLastBackup(): Promise<Date | null> {
  try {
    const v = await AsyncStorage.getItem(lastKey());
    return v ? new Date(v) : null;
  } catch {
    return null;
  }
}

// True when no backup was sent to Gmail/Drive yet today.
export function isDailyBackupDue(last: Date | null, now = new Date()) {
  return !last || dateStamp(last) !== dateStamp(now);
}

function backupJson() {
  const { data, profile } = usePos.getState();
  const restaurant = profile?.name || 'Restaurant';
  const json = JSON.stringify({
    app: APP_ID,
    kind: 'backup',
    version: 1,
    restaurant,
    owner: tokenRestaurantId(useAuthStore.getState().token),
    exportedAt: new Date().toISOString(),
    orderCount: getOrders(data).length,
    data,
  });
  return { json, name: `CravingPoint-Backup-${fileSafe(restaurant)}-${dateStamp()}.json`, prefix: `CravingPoint-Backup-${fileSafe(restaurant)}-` };
}

// ---------- phone folder (visible in the Files app) ----------

export const folderSupported = Platform.OS === 'android';

export async function getBackupFolder(): Promise<{ uri: string; label: string } | null> {
  try {
    const uri = await AsyncStorage.getItem(folderKey);
    if (!uri) return null;
    // content://…/tree/primary%3ADocuments%2FAl-Farooq → "Documents/Al-Farooq"
    const tail = decodeURIComponent(uri.split('/tree/').pop() || '').replace(/^primary:/, 'Phone storage/');
    return { uri, label: tail || 'Chosen folder' };
  } catch {
    return null;
  }
}

// Ask the owner to pick (or create) a folder; Android remembers the permission across restarts.
export async function chooseBackupFolder() {
  const dir = await Directory.pickDirectoryAsync();
  if (!dir?.uri) return null;
  await AsyncStorage.setItem(folderKey, dir.uri);
  await saveBackupToFolder();
  return getBackupFolder();
}

export async function forgetBackupFolder() {
  await AsyncStorage.removeItem(folderKey);
}

// Writes today's backup into the chosen folder (replacing today's earlier copy) and keeps the last 30 days.
// Returns false when no folder is set.
export async function saveBackupToFolder(): Promise<boolean> {
  const f = await getBackupFolder();
  if (!f) return false;
  const { json, name, prefix } = backupJson();
  let dir: Directory;
  let items: (Directory | File)[];
  try {
    dir = new Directory(f.uri);
    items = dir.list();
  } catch {
    throw new Error('Cannot open the backup folder. Choose the folder again on the Backup screen.');
  }
  for (const it of items) {
    if (!(it instanceof File) || !it.name.startsWith(prefix)) continue;
    const day = it.name.slice(prefix.length, prefix.length + 10);
    const age = (Date.now() - new Date(day).getTime()) / 86400000;
    if (it.name === name || age > KEEP_DAYS) {
      try { it.delete(); } catch {}
    }
  }
  const out = dir.createFile(name, 'application/json');
  await out.write(json);
  return true;
}

// Silent daily copy into the phone folder (called when the app opens); never throws.
export async function autoFolderBackup() {
  try { await saveBackupToFolder(); } catch {}
}

async function share(file: File, mimeType: string, dialogTitle: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this phone.');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle });
}

async function writeTemp(name: string, content: string) {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(content);
  return f;
}

// ---------- Gmail address ----------

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());

export async function getBackupEmail(): Promise<string> {
  try { return (await AsyncStorage.getItem(emailKey())) || ''; } catch { return ''; }
}

export async function setBackupEmail(email: string) {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return AsyncStorage.removeItem(emailKey());
  if (!isEmail(e)) throw new Error('Enter a valid email address, like name@gmail.com');
  await AsyncStorage.setItem(emailKey(), e);
}

// Full backup (everything needed to restore the app). Saves it in the phone folder, then:
// - with a saved Gmail address: opens Gmail with the address, subject and backup file filled in → tap Send;
// - otherwise (or with via: 'share'): opens the share menu → Gmail / Drive.
// Returns false when the owner closed the email without sending.
export async function shareBackup(via: 'auto' | 'share' = 'auto'): Promise<boolean> {
  let folderError: Error | null = null;
  try { await saveBackupToFolder(); } catch (e: any) { folderError = e; }
  const { json, name } = backupJson();
  const f = await writeTemp(name, json);
  const email = via === 'auto' ? await getBackupEmail() : '';
  if (email && (await MailComposer.isAvailableAsync())) {
    const { profile, data } = usePos.getState();
    const restaurant = profile?.name || 'Restaurant';
    const now = new Date();
    const res = await MailComposer.composeAsync({
      recipients: [email],
      subject: `Craving Point POS backup – ${restaurant} – ${dateStamp(now)}`,
      body:
        `Backup of ${restaurant} saved on ${now.toLocaleString('en-IN')} (${getOrders(data).length} orders).\n\n` +
        `To restore it on a phone: open this email in Gmail on that phone, tap the attached file and open it with Craving Point POS.\n` +
        `Keep this email; do not delete it.`,
      attachments: [f.uri],
    });
    if (res.status === MailComposer.MailComposerStatus.CANCELLED) return false;
  } else {
    await share(f, 'application/json', 'Save backup to Gmail or Google Drive');
  }
  await AsyncStorage.setItem(lastKey(), new Date().toISOString());
  if (folderError) throw folderError;
  return true;
}

const csvCell = (v: any) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// All orders as a spreadsheet (opens in Google Sheets / Excel). For reading only; restore uses the backup file.
export async function shareOrdersCsv() {
  const { data, profile } = usePos.getState();
  const head = ['Date', 'Time', 'Order no', 'Type', 'Table', 'Customer', 'Phone', 'Items', 'Subtotal', 'Discount', 'Total', 'Amount paid', 'Payment', 'Method', 'Status'];
  const rows = getOrders(data)
    .slice()
    .sort((a, b) => +new Date(a.createdAt || a.time || 0) - +new Date(b.createdAt || b.time || 0))
    .map((o) => {
      const d = new Date(o.createdAt || o.time || Date.now());
      const tk = String(o.type || '');
      return [
        dateStamp(d),
        `${pad(d.getHours())}:${pad(d.getMinutes())}`,
        orderNoOf(o),
        orderTypeLabel(o),
        /dine/i.test(tk) ? orderTableNo(o) : '',
        o.customer || '',
        o.customerPhone || '',
        (o.items || []).map((l: any) => `${lineQty(l)} x ${lineDisplayName(l)}`).join('; '),
        o.subtotal ?? '',
        o.discount ?? '',
        o.total ?? '',
        o.amountPaid ?? '',
        o.payment || '',
        o.paymentMethod || '',
        orderStatusOf(o),
      ].map(csvCell).join(',');
    });
  const csv = '﻿' + [head.join(','), ...rows].join('\n'); // BOM so Excel shows ₹ and names correctly
  const f = await writeTemp(`AlFarooq-Orders-${fileSafe(profile?.name || 'Restaurant')}-${dateStamp()}.csv`, csv);
  await share(f, 'text/csv', 'Save orders spreadsheet to Gmail or Google Drive');
}

export type PickedBackup = { restaurant: string; exportedAt: string; orderCount: number; sameRestaurant: boolean; data: any };

// Let the user pick a backup file (from Drive, Downloads or a Gmail attachment) and check it.
export async function pickBackup(): Promise<PickedBackup | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  return readBackupFile(res.assets[0].uri);
}

// Reads and checks a backup file: one picked above, or one opened from a Gmail attachment.
export async function readBackupFile(uri: string): Promise<PickedBackup> {
  let parsed: any;
  try {
    parsed = JSON.parse(await new File(uri).text());
  } catch {
    throw new Error('That file is not a Craving Point backup.');
  }
  if (parsed?.app !== APP_ID || parsed?.kind !== 'backup' || !parsed?.data || !Array.isArray(parsed.data.orders)) {
    throw new Error('That file is not a Craving Point backup.');
  }
  const me = tokenRestaurantId(useAuthStore.getState().token);
  return {
    restaurant: parsed.restaurant || 'Restaurant',
    exportedAt: parsed.exportedAt || '',
    orderCount: parsed.data.orders.length,
    sameRestaurant: !parsed.owner || !me || parsed.owner === me,
    data: parsed.data,
  };
}

// ---------- restore safety ----------

// Same order in two copies of the data: by uid when it has one, otherwise by number + time placed.
const orderKey = (o: any) => (o?.uid ? `u:${o.uid}` : `n:${o?.id ?? o?.no}|${o?.createdAt || o?.time || ''}`);

/** What a restore would lose: orders saved now that the backup does not have (newer than the backup). */
export function compareWithCurrent(b: PickedBackup) {
  const cur = getOrders(usePos.getState().data);
  const inBackup = new Set((b.data.orders || []).map(orderKey));
  const lost = cur.filter((o: any) => !inBackup.has(orderKey(o)));
  const newest = cur.reduce((m: number, o: any) => Math.max(m, new Date(o.createdAt || o.time || 0).getTime() || 0), 0);
  const backupAt = b.exportedAt ? new Date(b.exportedAt).getTime() : 0;
  return { currentCount: cur.length, lostCount: lost.length, olderThanData: Boolean(backupAt && newest > backupAt) };
}

const safetyName = 'AlFarooq-BeforeRestore.json';
const safetyKey = () => `al-farooq-before-restore:${rid()}`;

/** Keeps a copy of the data as it is now, so a restore can be undone. One copy (the latest) is kept. */
export async function saveSafetyCopy() {
  const { json } = backupJson();
  const f = new File(Paths.document, safetyName);
  if (f.exists) f.delete();
  f.create();
  await f.write(json);
  await AsyncStorage.setItem(safetyKey(), new Date().toISOString());
}

/** The copy made before the last restore, if there is one. */
export async function getSafetyCopy(): Promise<{ at: Date; uri: string } | null> {
  try {
    const at = await AsyncStorage.getItem(safetyKey());
    const f = new File(Paths.document, safetyName);
    return at && f.exists ? { at: new Date(at), uri: f.uri } : null;
  } catch {
    return null;
  }
}

export async function clearSafetyCopy() {
  try {
    await AsyncStorage.removeItem(safetyKey());
    const f = new File(Paths.document, safetyName);
    if (f.exists) f.delete();
  } catch {}
}

// ---------- automatic daily backup (the server emails it every night) ----------

export type AutoBackupStatus = { email: string; backupTime: string; serverReady: boolean; lastSentAt: string | null; lastBytes: number; lastError: string; lastScheduledEmailAt?: string | null; lastScheduledDriveAt?: string | null; lastCronPingAt?: string | null };
const authToken = () => useAuthStore.getState().token;

export function getAutoBackup(): Promise<AutoBackupStatus> {
  return apiRequest<AutoBackupStatus>('/backup-settings', {}, authToken());
}

export function setAutoBackupEmail(email: string): Promise<AutoBackupStatus> {
  return apiRequest<AutoBackupStatus>('/backup-settings', { method: 'PUT', body: JSON.stringify({ email: String(email || '').trim().toLowerCase() }) }, authToken());
}

export function setAutoBackupTime(backupTime: string): Promise<AutoBackupStatus> {
  return apiRequest<AutoBackupStatus>('/backup-settings', { method: 'PUT', body: JSON.stringify({ backupTime }) }, authToken());
}

export function backupAllNow(): Promise<{ results: Record<string, { ok: boolean; error?: string }> }> {
  return apiRequest('/backup/now', { method: 'POST' }, authToken());
}

export function sendAutoBackupNow(): Promise<{ to: string; sentAt: string }> {
  return apiRequest('/backup/send-now', { method: 'POST' }, authToken());
}

