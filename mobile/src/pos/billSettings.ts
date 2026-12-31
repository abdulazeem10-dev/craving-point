import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePos } from './store';
import { RESTAURANT } from './data';
import { readBillFormat, type BillFormat, type BillShop } from '../../../frontend/src/print/billFormat';

// Same fields and defaults as frontend/bill-settings.js. They live in the shared restaurant state
// (data.billSettings), so the website and the app print the same name, GST number and lines.
// The phone keeps its own copy only for before the shared state has loaded.
// billSubtitle holds the GST number (the name is kept so older saved settings still load).
export type BillSettings = { shopName: string; shopSub: string; billTitle: string; billSubtitle: string; footer: string; addressLine: string; phone: string };
export const DEFAULT_BILL_SETTINGS: BillSettings = {
  shopName: RESTAURANT.name,
  shopSub: RESTAURANT.sub,
  billTitle: 'TAX INVOICE',
  billSubtitle: '',
  footer: RESTAURANT.footer,
  addressLine: '',
  phone: '',
};

const useLocalBillSettings = create<{ settings: BillSettings; set: (s: BillSettings) => void }>()(
  persist(
    (set) => ({
      settings: DEFAULT_BILL_SETTINGS,
      set: (settings) => set({ settings }),
    }),
    { name: 'al-farooq-bill-settings', storage: createJSONStorage(() => AsyncStorage) }
  )
);

const str = (v: any, fallback: string) => (v == null ? fallback : String(v).trim());

function clean(s: any): BillSettings {
  const D = DEFAULT_BILL_SETTINGS;
  // 'GST Invoice' was a placeholder default, not a GST number; "GST No:" is printed by the bill itself
  let gst = str(s?.billSubtitle, '').replace(/^gst\s*(no|number|in)?\s*[:.-]?\s*/i, '');
  if (/^gst invoice$/i.test(str(s?.billSubtitle, ''))) gst = '';
  return {
    shopName: str(s?.shopName, D.shopName) || D.shopName,
    shopSub: str(s?.shopSub, D.shopSub),
    billTitle: str(s?.billTitle, D.billTitle),
    billSubtitle: gst,
    footer: str(s?.footer, D.footer),
    addressLine: str(s?.addressLine, ''),
    phone: str(s?.phone, ''),
  };
}

function pick(shared: any, local: BillSettings, profile: any): BillSettings {
  const source = shared && typeof shared === 'object' ? shared : local === DEFAULT_BILL_SETTINGS ? {} : local;
  return clean({
    ...source,
    shopName: source.shopName ?? profile.name,
    shopSub: source.shopSub ?? (profile.name && profile.name !== RESTAURANT.name ? '' : RESTAURANT.sub),
    addressLine: source.addressLine ?? profile.address,
    phone: source.phone ?? profile.phone,
    billSubtitle: source.billSubtitle ?? profile.gstin,
  });
}

/** Current settings, outside React (printing). */
export function getBillSettings(): BillSettings {
  const { data, profile } = usePos.getState();
  return pick(data?.billSettings, useLocalBillSettings.getState().settings, profile);
}

export function toBillShop(settings: BillSettings): BillShop {
  return { name: settings.shopName, subtitle: settings.shopSub, address: settings.addressLine, phone: settings.phone, gst: settings.billSubtitle };
}

export function getBillFormat(): BillFormat {
  const saved = usePos.getState().data?.billSettings;
  return readBillFormat(saved?.format, saved?.footer);
}

export function useBillFormat(): BillFormat {
  const saved = usePos((s) => s.data?.billSettings);
  return readBillFormat(saved?.format, saved?.footer);
}

export async function saveBillFormat(format: BillFormat) {
  await usePos.getState().commit((d) => {
    d.billSettings = { ...d.billSettings, format, footer: format.lastLine };
  });
  if (!(await usePos.getState().persist())) throw new Error('Could not save the bill format.');
}

async function save(next: BillSettings) {
  const v = clean(next);
  useLocalBillSettings.getState().set(v);
  await usePos.getState().commit((d) => {
    d.billSettings = { ...d.billSettings, ...v };
  });
}

/** Settings screen: shared settings plus save / reset (saved for every device). */
export function useBillSettings() {
  const shared = usePos((s) => s.data?.billSettings);
  const local = useLocalBillSettings((s) => s.settings);
  const profile = usePos((s) => s.profile);
  const settings = pick(shared, local, profile);
  return {
    settings,
    update: (p: Partial<BillSettings>) => save({ ...settings, ...p }),
    reset: () => save(DEFAULT_BILL_SETTINGS),
  };
}
