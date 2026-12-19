// Bluetooth thermal printing through the local native module in modules/bt-printer (Android only).
// The phone's paired devices are listed like the printer list behind Ctrl+P on Windows; the chosen printer
// and paper width are remembered, so the next bill prints to the same printer straight away.
import { Linking, PermissionsAndroid, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildReceiptText, toPrinterText } from './print';
import type { Order } from './helpers';

export type PairedPrinter = { name: string; address: string; isPrinter: boolean };

type NativeBtPrinter = {
  isSupported(): boolean;
  isEnabled(): boolean;
  getPairedPrinters(): Promise<PairedPrinter[]>;
  print(address: string, data: Uint8Array): Promise<boolean>;
  disconnect(): Promise<boolean>;
};

// null in Expo Go / web / an APK built before this module existed
const native = Platform.OS === 'android' ? requireOptionalNativeModule<NativeBtPrinter>('AlfarooqBtPrinter') : null;
export const BT_PRINTING = Boolean(native);

export type PaperWidth = 58 | 80;
export const charsFor = (paper: PaperWidth) => (paper === 80 ? 48 : 32);

export const usePrinterPrefs = create<{
  printer: { address: string; name: string } | null;
  paper: PaperWidth;
  setPrinter: (p: { address: string; name: string } | null) => void;
  setPaper: (p: PaperWidth) => void;
}>()(
  persist(
    (set) => ({
      printer: null,
      paper: 58,
      setPrinter: (printer) => set({ printer }),
      setPaper: (paper) => set({ paper }),
    }),
    { name: 'al-farooq-printer', storage: createJSONStorage(() => AsyncStorage) }
  )
);

export type BtState = 'ready' | 'unsupported' | 'off' | 'no-permission';

// Android 12+ asks for "Nearby devices"; older Android needs no runtime permission for paired devices.
export async function ensureBtPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Number(Platform.Version) < 31) return true;
  const perm = 'android.permission.BLUETOOTH_CONNECT' as any;
  if (await PermissionsAndroid.check(perm)) return true;
  const res = await PermissionsAndroid.request(perm, {
    title: 'Allow Bluetooth printing',
    message: 'Craving Point POS needs Nearby devices permission to see and use your Bluetooth printer.',
    buttonPositive: 'Allow',
  });
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

export async function btState(): Promise<BtState> {
  if (!native || !native.isSupported()) return 'unsupported';
  if (!(await ensureBtPermission())) return 'no-permission';
  if (!native.isEnabled()) return 'off';
  return 'ready';
}

export async function listPairedPrinters(): Promise<PairedPrinter[]> {
  if (!native) return [];
  return native.getPairedPrinters();
}

// Bluetooth state plus the paired list in one go (no React state here, so screens can apply it in a callback).
export async function readPrinters(): Promise<{ state: BtState; printers: PairedPrinter[]; error: string }> {
  const state = await btState();
  if (state !== 'ready') return { state, printers: [], error: '' };
  try {
    return { state, printers: await listPairedPrinters(), error: '' };
  } catch (e: any) {
    return { state, printers: [], error: e?.message || 'Could not read the paired printers.' };
  }
}

export function openBluetoothSettings() {
  Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS').catch(() => Linking.openSettings());
}

// ---- ESC/POS ----
const ESC = 0x1b;
const GS = 0x1d;

const ascii = toPrinterText;

function bytesOf(parts: (number[] | string)[]): Uint8Array {
  const out: number[] = [];
  for (const p of parts) {
    if (typeof p === 'string') for (const ch of ascii(p)) out.push(ch.charCodeAt(0));
    else out.push(...p);
  }
  return Uint8Array.from(out);
}

export function receiptBytes(o: Order, paper: PaperWidth): Uint8Array {
  const width = charsFor(paper);
  // laid out already in printer text, so each line is at most `width` characters
  const lines = buildReceiptText(o, width, true).split('\n');
  const name = lines.shift() || '';
  const rest = lines;
  const parts: (number[] | string)[] = [
    [ESC, 0x40], // reset
    [ESC, 0x61, 1], // centre
    [GS, 0x21, 0x11], // double width + height
    [ESC, 0x45, 1],
    name.trim() + '\n',
    [GS, 0x21, 0x00],
    [ESC, 0x45, 0],
    [ESC, 0x61, 0], // left (the other lines are already padded to the paper width)
  ];
  for (const l of rest) {
    const bold = /^TOTAL\b/.test(l);
    if (bold) parts.push([ESC, 0x45, 1]);
    parts.push(l + '\n');
    if (bold) parts.push([ESC, 0x45, 0]);
  }
  parts.push([ESC, 0x64, 4]); // feed so the bill clears the tear bar
  parts.push([GS, 0x56, 0x42, 0x00]); // cut (ignored by printers without a cutter)
  return bytesOf(parts);
}

export async function printOrder(o: Order, address: string, paper: PaperWidth) {
  if (!native) throw new Error('Bluetooth printing needs the latest app version.');
  await native.print(address, receiptBytes(o, paper));
}

export async function printTestPage(address: string, paper: PaperWidth) {
  if (!native) throw new Error('Bluetooth printing needs the latest app version.');
  const w = charsFor(paper);
  const line = '-'.repeat(w);
  await native.print(
    address,
    bytesOf([[ESC, 0x40], [ESC, 0x61, 1], [ESC, 0x45, 1], 'CRAVING POINT POS\n', [ESC, 0x45, 0], 'Printer test\n', line + '\n', `${paper}mm paper - ${w} characters\n`, '1234567890'.repeat(Math.ceil(w / 10)).slice(0, w) + '\n', line + '\n', [ESC, 0x64, 4], [GS, 0x56, 0x42, 0x00]])
  );
}
