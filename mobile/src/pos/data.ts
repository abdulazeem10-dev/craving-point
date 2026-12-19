// @ts-nocheck
// Menu, tables, and migration rules shared with the Craving Point backend.
export type Variant = { key: string; label: string; diet: string; half: number | null; full: number | null; price: number | null; acHalf: number | null; acFull: number | null; acPrice: number | null; halfLabel?: string; fullLabel?: string };
export type MenuItem = { id: string; name: string; category: string; diet: string; price: number; acPrice: number; prices: any; variants: Variant[]; available: boolean; styles?: boolean; hideVariantSelector?: boolean; priceTitle?: boolean; image?: string; variantImages?: Record<string, string>; favorite?: boolean; shortCode?: string; menuRev?: number; addOns?: { id: string; name: string; price: number }[]; [k: string]: any };
export type Table = { no: number; label: string; area: 'non-ac' | 'ac'; areaLabel: string };

const MENU_REV = 2;
const DEFAULT_MENU: MenuItem[] = require('./websiteMenu.json');
const WEBSITE_IDS = new Set(DEFAULT_MENU.map((m) => m.id));
const CATEGORY_ORDER = [...new Set(DEFAULT_MENU.map((m) => m.category))];

const TABLES: Table[] = [
  { no: 1, label: 'Table 1', area: 'non-ac', areaLabel: 'Non-AC' },
  { no: 2, label: 'Table 2', area: 'non-ac', areaLabel: 'Non-AC' },
  { no: 3, label: 'Table 3', area: 'non-ac', areaLabel: 'Non-AC' },
  { no: 4, label: 'Table 4', area: 'non-ac', areaLabel: 'Non-AC' },
  { no: 5, label: 'Table 5', area: 'ac', areaLabel: 'AC' },
  { no: 6, label: 'Table 6', area: 'ac', areaLabel: 'AC' },
  { no: 7, label: 'Table 7', area: 'ac', areaLabel: 'AC' },
  { no: 8, label: 'Table 8', area: 'ac', areaLabel: 'AC' },
  { no: 9, label: 'Table 9', area: 'ac', areaLabel: 'AC' },
  { no: 10, label: 'Table 10', area: 'ac', areaLabel: 'AC' },
];

export const MAX_ORDERS_PER_TABLE = 4;

export function phoneKey(value: any) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function formatPhone(value: any) {
  const key = phoneKey(value);
  return key.length === 10 ? `${key.slice(0, 5)} ${key.slice(5)}` : String(value || '').trim();
}

const freshMenu = () => DEFAULT_MENU.map((m) => JSON.parse(JSON.stringify(m)) as MenuItem);
const legacyBuiltIn = (m: MenuItem) => /^(?:AF|CP|HG)\d+$/i.test(String(m.id || ''));
const currentBuiltIn = (m: MenuItem) => WEBSITE_IDS.has(String(m.id));
const nameKey = (m: MenuItem) => String(m.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function ensurePosMenu(menu: any) {
  const list: MenuItem[] = Array.isArray(menu) ? menu : [];
  const mustUpgrade = list.length === 0 || list.some((m) =>
    legacyBuiltIn(m) || (currentBuiltIn(m) && Number(m.menuRev) !== MENU_REV),
  );

  if (mustUpgrade) {
    const oldById = new Map(list.map((m) => [String(m.id), m]));
    const oldByName = new Map(list.filter(legacyBuiltIn).map((m) => [nameKey(m), m]));
    const fresh = freshMenu().map((dish) => {
      const old = oldById.get(dish.id) || oldByName.get(nameKey(dish));
      if (old) {
        if (old.available === false) dish.available = false;
        if (old.favorite) dish.favorite = true;
        if (old.shortCode) dish.shortCode = old.shortCode;
      }
      return dish;
    });
    const custom = list.filter((m) => !legacyBuiltIn(m) && !currentBuiltIn(m));
    return { menu: [...fresh, ...custom], migrated: true };
  }

  return { menu: list, migrated: false };
}

export const RESTAURANT = {
  name: 'CRAVING POINT .88',
  sub: 'WAFFLES · BOWLS · SHAWARMA',
  brandName: 'Craving Point .88',
  tagline: 'Waffles, Bowls & Shawarma',
  footer: 'Thank you, visit again!',
  billTitle: 'TAX INVOICE',
  billSubtitle: 'GST Invoice',
};

export { DEFAULT_MENU, CATEGORY_ORDER, TABLES, ensurePosMenu, nameKey };
