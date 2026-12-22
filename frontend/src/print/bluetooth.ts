import { requireOptionalNativeModule } from 'expo';
import { Linking, PermissionsAndroid, Platform, type Permission } from 'react-native';

import type { RestaurantDetails } from '../data/menu';
import type { Order } from '../store/orderStore';
import type { Paper } from './printerStore';
import { hasReceiptLogo, receiptLogoRaster } from './receiptLogo';
import { printable, receiptText } from './receiptText';

/* ------------------------------------------------------------------
 * Bluetooth thermal printers, through the small native module in
 * modules/bt-printer. Android app only: a browser has no access to them.
 * ------------------------------------------------------------------ */

export interface PairedDevice {
  name: string;
  address: string;
  isPrinter: boolean;
}

interface NativePrinter {
  isSupported(): boolean;
  isEnabled(): boolean;
  getPairedPrinters(): Promise<PairedDevice[]>;
  print(address: string, data: Uint8Array): Promise<boolean>;
  printNetwork?(address: string, data: Uint8Array): Promise<boolean>;
  printNetworkWatermarkedBill?(address: string, title: string, lines: string[], logo: Uint8Array, width: number): Promise<boolean>;
  printWatermarkedBill(address: string, title: string, lines: string[], logo: Uint8Array, width: number): Promise<boolean>;
}

const native = Platform.OS === 'android' ? requireOptionalNativeModule<NativePrinter>('AlfarooqBtPrinter') : null;

export const hasBluetooth = native != null;

/** Characters on one line. */
const charsOn = (paper: Paper) => (paper === 80 ? 48 : 32);

export type BluetoothState = 'ready' | 'unsupported' | 'off' | 'no-permission';

/** Android 12 and later ask for "Nearby devices". */
export async function askPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Number(Platform.Version) < 31) return true;
  const permission = 'android.permission.BLUETOOTH_CONNECT' as Permission;
  if (await PermissionsAndroid.check(permission)) return true;
  return (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED;
}

export interface Devices {
  state: BluetoothState;
  devices: PairedDevice[];
}

/** Bluetooth's state and the devices paired with this phone, printers first. */
export async function findDevices(): Promise<Devices> {
  if (!native || !native.isSupported()) return { state: 'unsupported', devices: [] };
  if (!(await askPermission())) return { state: 'no-permission', devices: [] };
  if (!native.isEnabled()) return { state: 'off', devices: [] };
  const devices = await native.getPairedPrinters();
  return { state: 'ready', devices: [...devices].sort((a, b) => Number(b.isPrinter) - Number(a.isPrinter)) };
}

export const openBluetoothSettings = () =>
  Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS').catch(() => Linking.openSettings());

/* ---------- ESC/POS, the language of receipt printers ---------- */

const ESC = 0x1b;
const GS = 0x1d;
const RESET = [ESC, 0x40];
const LEFT = [ESC, 0x61, 0];
const CENTER = [ESC, 0x61, 1];
const BOLD = [ESC, 0x45, 1];
const NORMAL = [ESC, 0x45, 0];
const BIG = [GS, 0x21, 0x11];
const SMALL = [GS, 0x21, 0x00];
/** Feeds the bill past the tear bar, then cuts. Printers without a cutter ignore the cut. */
const END = [ESC, 0x64, 4, GS, 0x56, 0x42, 0x00];

const toBytes = (parts: (number[] | string)[]) =>
  Uint8Array.from(parts.flatMap((p) => (typeof p === 'string' ? Array.from(printable(p), (c) => c.charCodeAt(0)) : p)));

export function billBytes(order: Order, shop: RestaurantDetails, paper: Paper): Uint8Array {
  const width = charsOn(paper);
  // The name is printed double size, so it is laid out on its own.
  const body = receiptText(order, { ...shop, name: '' }, width, true).slice(1);
  return toBytes([
    RESET,
    CENTER,
    BIG,
    BOLD,
    `${shop.name}\n`,
    SMALL,
    NORMAL,
    LEFT,
    ...body.flatMap((l) => (/^TOTAL\b/.test(l) ? [BOLD, `${l}\n`, NORMAL] : [`${l}\n`])),
    END,
  ]);
}

async function send(address: string, data: Uint8Array) {
  if (!native) throw new Error('Bluetooth printing works in the Android app.');
  await native.print(address, data);
}

export const hasNetworkPrinter = Boolean(native?.printNetwork);
export function validPrinterIp(ip: string) {
  const p = ip.split('.');
  if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || Number(x) > 255 || String(Number(x)) !== x)) return false;
  const [a, b] = p.map(Number);
  return a === 10 || a === 192 && b === 168 || a === 172 && b >= 16 && b <= 31;
}
export async function printBillOn(address: string, order: Order, shop: RestaurantDetails, paper: Paper, transport?: 'bluetooth' | 'wifi') {
  if (transport === 'wifi') {
    if (!native?.printNetwork) throw new Error('Update the Android app to print over Wi-Fi.');
    if (hasReceiptLogo(shop.name) && native.printNetworkWatermarkedBill) {
      const lines = receiptText(order, { ...shop, name: '' }, charsOn(paper), true).slice(1);
      await native.printNetworkWatermarkedBill(address, printable(shop.name), lines, receiptLogoRaster(), paper === 80 ? 576 : 384);
    } else await native.printNetwork(address, billBytes(order, shop, paper));
    return;
  }
  if (native && hasReceiptLogo(shop.name) && typeof native.printWatermarkedBill === 'function') {
    const lines = receiptText(order, { ...shop, name: '' }, charsOn(paper), true).slice(1);
    await native.printWatermarkedBill(address, printable(shop.name), lines, receiptLogoRaster(), paper === 80 ? 576 : 384);
    return;
  }
  return send(address, billBytes(order, shop, paper));
}

export function printTest(address: string, paper: Paper, transport?: 'bluetooth' | 'wifi') {
  const width = charsOn(paper);
  const line = `${'-'.repeat(width)}\n`;
  const bytes = toBytes([
      RESET,
      CENTER,
      BOLD,
      'CRAVING POINT POS\n',
      NORMAL,
      'Printer test\n',
      line,
      `${paper} mm paper, ${width} characters\n`,
      `${'1234567890'.repeat(5).slice(0, width)}\n`,
      line,
      END,
    ]);
  if (transport === 'wifi') {
    if (!native?.printNetwork) throw new Error('Update the Android app to print over Wi-Fi.');
    return native.printNetwork(address, bytes);
  }
  return send(address, bytes);
}
