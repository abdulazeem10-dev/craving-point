import { restaurantIdOf, validSession } from '../api/client';
import { currentToken } from '../store/authStore';
import { ORDER_TYPE_LABEL, useOrderStore } from '../store/orderStore';
import { orderNoOf } from '../sync/convert';
import { replaceAllData, useDocStore } from '../sync/docStore';
import { deleteLocal, readLocal, writeLocal } from '../sync/localDb';
import type { PosData, ServerOrder } from '../sync/types';
import { toCsv } from './csv';
import { toISODay } from './dates';
import { formatTime } from './format';

/* Keep the backup format shared with the earlier Craving Point POS release. */

const APP = 'al-farooq-pos';

const fileSafe = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'Restaurant';
const restaurantName = () => useDocStore.getState().profile.name || 'Restaurant';
function requireOwner() {
  const { loaded, profile, syncBlocked } = useDocStore.getState();
  if (!loaded || profile.role !== 'restaurant_admin' || !validSession(currentToken()) || syncBlocked?.kind === 'auth') {
    throw new Error('Only the restaurant owner can manage backups.');
  }
}

export interface BackupFile {
  name: string;
  /** Every backup of this restaurant starts with this; the date follows. */
  prefix: string;
  json: string;
}

/** Everything the restaurant has on the server, as one file. */
export function createBackup(): BackupFile {
  requireOwner();
  const { data } = useDocStore.getState();
  const restaurant = restaurantName();
  const prefix = `CravingPoint-Backup-${fileSafe(restaurant)}-`;
  return {
    prefix,
    name: `${prefix}${toISODay(Date.now())}.json`,
    json: JSON.stringify({
      app: APP,
      kind: 'backup',
      version: 1,
      restaurant,
      owner: restaurantIdOf(currentToken()),
      exportedAt: new Date().toISOString(),
      orderCount: data.orders.length,
      data,
    }),
  };
}

export interface PickedBackup {
  restaurant: string;
  /** 0 when the file does not say. */
  savedAt: number;
  sameRestaurant: boolean;
  data: PosData;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isList = (v: unknown) => Array.isArray(v) && v.every(isObject);

/** Checks a backup file before anything is replaced. Throws with a message for the user. */
export function readBackup(text: string): PickedBackup {
  let b: unknown;
  try {
    b = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    b = null;
  }
  if (!isObject(b) || b.app !== APP || b.kind !== 'backup' || !isObject(b.data)) {
    throw new Error('That file is not a Craving Point POS backup.');
  }
  const { data } = b;
  if (b.version !== 1 || !isList(data.orders) || !isList(data.menu)) {
    throw new Error('This backup is damaged or from a newer version of the app. Nothing was changed.');
  }
  const me = restaurantIdOf(currentToken());
  return {
    restaurant: String(b.restaurant || 'Restaurant'),
    savedAt: Date.parse(String(b.exportedAt)) || 0,
    sameRestaurant: !b.owner || !me || String(b.owner) === me,
    data: data as PosData,
  };
}

const sameOrderKey = (o: ServerOrder) => o.uid ?? `${orderNoOf(o)}|${o.createdAt ?? o.time ?? ''}`;

/** How many orders are here now that the backup does not have: restoring loses them. */
export function ordersLost(b: PickedBackup): number {
  const inBackup = new Set(b.data.orders.map(sameOrderKey));
  return useDocStore.getState().data.orders.filter((o) => !inBackup.has(sameOrderKey(o))).length;
}

/* The copy made before a restore, so it can be undone. Kept on this device, the latest one only. */
const undoKey = () => `${restaurantIdOf(currentToken())}-before-restore`;

/** Replaces the restaurant's data, on every device. What was there is kept here for `undoRestore`. */
export async function restoreBackup(b: PickedBackup) {
  requireOwner();
  const now = useDocStore.getState().data;
  await writeLocal(undoKey(), { data: now, profile: { name: String(Date.now()) }, pendingSync: false, syncBase: null });
  // Order numbers never go back: a number on a printed bill must not be used twice.
  if (!(await replaceAllData({ ...b.data, nextOrderNo: Math.max(Number(now.nextOrderNo) || 1, Number(b.data.nextOrderNo) || 1) }))) {
    throw new Error('The restored data could not be saved. The previous copy is available to undo.');
  }
}

/** When the copy from before the last restore was made, or null. */
export async function undoCopyAt(): Promise<number | null> {
  requireOwner();
  const copy = await readLocal(undoKey());
  return copy ? Number(copy.profile?.name) || null : null;
}

export async function undoRestore() {
  requireOwner();
  const copy = await readLocal(undoKey());
  if (!copy) return;
  if (!(await replaceAllData(copy.data))) throw new Error('The previous copy could not be saved. Try again.');
  await deleteLocal(undoKey());
}

/** Every order as a spreadsheet. For reading only: a restore needs the backup file. */
export function ordersCsv(): { name: string; text: string } {
  const orders = [...useOrderStore.getState().orders].sort((a, b) => a.createdAt - b.createdAt);
  const head = ['Date', 'Time', 'Order no', 'Type', 'Table', 'Customer', 'Phone', 'Items', 'Subtotal', 'Charges', 'Discount', 'Total', 'Amount paid', 'Method', 'Status'];
  const rows = orders.map((o) => [
    toISODay(o.createdAt),
    formatTime(o.createdAt),
    o.no,
    ORDER_TYPE_LABEL[o.type],
    o.table ?? '',
    o.customer?.name ?? '',
    o.customer?.phone ?? '',
    o.lines.map((l) => `${l.qty} x ${l.billName}${l.sizeLabel ? ` (${l.sizeLabel})` : ''}`).join('; '),
    o.subtotal,
    o.charges.reduce((n, c) => n + c.amount, 0),
    o.discount,
    o.total,
    o.amountPaid,
    o.amountPaid > 0 ? o.method : '',
    o.status === 'cancelled' ? 'Cancelled' : o.paid ? 'Paid' : 'Not paid',
  ]);
  return { name: `CravingPoint-Orders-${fileSafe(restaurantName())}-${toISODay(Date.now())}.csv`, text: toCsv([head, ...rows]) };
}
