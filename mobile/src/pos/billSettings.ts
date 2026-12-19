import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePos } from './store';
import { RESTAURANT } from './data';

// Same fields and defaults as frontend/bill-settings.js. They live in the shared restaurant state
// (data.billSettings), so the website and the app print the same name, GST number and lines.
// The phone keeps its own copy only for before the shared state has loaded.
// billSubtitle holds the GST number (the name is kept so older saved settings still load).
export type BillSettings = { shopName: string; shopSub: string; billTitle: string; billSubtitle: string; footer: string };
export const DEFAULT_BILL_SETTINGS: BillSettings = {
  shopName: RESTAURANT.name,
  shopSub: RESTAURANT.sub,
  billTitle: 'TAX INVOICE',
  billSubtitle: '',
  footer: RESTAURANT.footer,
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
  };
}

function pick(shared: any, local: BillSettings): BillSettings {
  // older phones saved only title + subtitle, so fill the rest from the defaults
  return clean({ ...DEFAULT_BILL_SETTINGS, ...(shared && typeof shared === 'object' ? shared : local) });
}

/** Current settings, outside React (printing). */
export function getBillSettings(): BillSettings {
  return pick(usePos.getState().data?.billSettings, useLocalBillSettings.getState().settings);
}

async function save(next: BillSettings) {
  const v = clean(next);
  useLocalBillSettings.getState().set(v);
  await usePos.getState().commit((d) => {
    d.billSettings = v;
  });
}

/** Settings screen: shared settings plus save / reset (saved for every device). */
export function useBillSettings() {
  const shared = usePos((s) => s.data?.billSettings);
  const local = useLocalBillSettings((s) => s.settings);
  const settings = pick(shared, local);
  return {
    settings,
    update: (p: Partial<BillSettings>) => save({ ...settings, ...p }),
    reset: () => save(DEFAULT_BILL_SETTINGS),
  };
}
