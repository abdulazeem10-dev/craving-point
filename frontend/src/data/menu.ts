import type { ImageSourcePropType } from 'react-native';
import { WEBSITE_CATEGORIES, WEBSITE_MENU } from './websiteMenu';

/* ------------------------------------------------------------------
 * Restaurant details and menu.
 * What a new install starts with. Changes made in the app (Menu & prices,
 * Settings) are saved on the device and win over this file.
 * Default prices mirror the current Craving Point online menu.
 * ------------------------------------------------------------------ */

export interface RestaurantDetails {
  name: string;
  subtitle: string;
  addressLine: string;
  phone: string;
  gstNo: string;
  thankYou: string;
  /** Printed under the name, e.g. TAX INVOICE. */
  billTitle: string;
}

export const RESTAURANT: RestaurantDetails = {
  name: 'Craving Point',
  subtitle: '.88 · Waffles, Bowls & Shawarma',
  /** Optional lines printed under the name on the bill. Leave '' to hide. */
  addressLine: 'Shop No. 29, F-Sector, Cheeta Camp Road, Near Noor Masjid, Cheeta Camp, Trombay, Mumbai, Maharashtra 400088',
  phone: '+91 70212 35530',
  gstNo: '',
  thankYou: 'Thank you, visit again!',
  billTitle: 'TAX INVOICE',
};

/** Sections with their own drawing and place in the list. */
export type KnownCategory =
  | 'combos' | 'combo-offers' | 'waffle' | 'chocolate-bowl' | 'pan-cake' | 'brownie'
  | 'craving-special' | 'bombolone' | 'churro' | 'cake' | 'beverages'
  | 'burgers' | 'rolls' | 'starters' | 'main-course' | 'shawarma-bowls' | 'momos'
  | 'rice' | 'noodles' | 'soup' | 'dishes' | 'chopsuey' | 'springroll' | 'kepsa' | 'drinks' | 'extras' | 'water';

/** One of the known sections, or the name of a section made in the app. */
export type CategoryId = KnownCategory | (string & {});

export interface Category {
  id: CategoryId;
  label: string;
}

export const CATEGORIES: Category[] = [
  ...WEBSITE_CATEGORIES,
];

/** veg / egg / nonveg are the food types (veg can be relabelled, e.g. Paneer); regular = no type. */
export type VariantKey = 'veg' | 'egg' | 'nonveg' | 'regular';
export type SizeKey = 'half' | 'full';
/** How a dish is made. Same price either way. */
export type StyleKey = 'dry' | 'gravy';

/**
 * Which printed price list applies.
 * - `std`: Non-AC dine-in, takeaway and delivery.
 * - `ac`: Dine In at an AC table.
 */
export type PriceList = 'std' | 'ac';

/** `half` is optional. Items with only `full` are sold as a single size. */
export interface Price {
  half?: number;
  full: number;
}

export type ListPrices = Record<PriceList, Price>;

export interface MenuAddOn {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: CategoryId;
  prices: Partial<Record<VariantKey, ListPrices>>;
  /** POS description copied from the public menu. */
  description?: string;
  addOns?: MenuAddOn[];
  /** Website option names shown in place of the POS Half / Full labels. */
  sizeLabels?: Partial<Record<SizeKey, string>>;
  /** Override how a type is named for this item, e.g. veg → 'Paneer'. */
  labels?: Partial<Record<VariantKey, string>>;
  /** Offer Dry / Gravy. */
  styles?: boolean;
  /** Nameless items (cold drinks, water): the card shows the price as its title. */
  priceTitle?: boolean;
  /** The type is part of the name already ("Boiled Egg"): show its mark, but do not put it in front of the name. */
  hideType?: boolean;
  /** Still listed, but cannot be ordered right now. */
  soldOut?: boolean;
  /** Marked with a star: listed first in its section. */
  favorite?: boolean;
  /** Quick code for the counter, e.g. 72 or GS. Found by the search on the menu. */
  shortCode?: string;
  /** Order types it is sold for. Absent = all. */
  soldFor?: OrderKind[];
  /** Short name used on the printed bill. Optional; built from the type and name otherwise. */
  billName?: string;
  /** Real photo, e.g. require('../../assets/food/fried-rice.jpg'). Falls back to the drawn plate. */
  image?: ImageSourcePropType;
}

/** Same words as the order types in the order store. */
export type OrderKind = 'dinein' | 'takeaway' | 'delivery';

export const VARIANT_ORDER: VariantKey[] = ['veg', 'egg', 'nonveg', 'regular'];

export const DEFAULT_VARIANT_LABELS: Record<VariantKey, string> = {
  veg: 'Veg',
  egg: 'Egg',
  nonveg: 'Chicken',
  regular: 'Regular',
};

export const STYLE_LABEL: Record<StyleKey, string> = { dry: 'Dry', gravy: 'Gravy' };

/** Short prefix used on the bill: "Ch. Fried Rice". */
const BILL_PREFIX: Record<VariantKey, string> = {
  veg: 'Veg',
  egg: 'Egg',
  nonveg: 'Ch.',
  regular: '',
};

export const MENU_REVISION = 2;

/** The POS catalog follows the live Craving Point website menu. */
export const MENU: MenuItem[] = WEBSITE_MENU.map((entry) => {
  const options = entry.priceVariants;
  const sized = options.length >= 2;
  const price: Price = sized
    ? { half: options[0].price, full: options[1].price }
    : { full: options[0]?.price ?? entry.price };
  const variant: VariantKey = entry.diet === 'Veg' ? 'veg' : 'nonveg';
  const listPrices: ListPrices = { std: price, ac: { ...price } };
  const prices: MenuItem['prices'] = {};
  prices[variant] = listPrices;
  const item: MenuItem = {
    id: entry.id,
    name: entry.name,
    category: entry.category as CategoryId,
    description: entry.description,
    prices,
    hideType: true,
    image: { uri: entry.image },
  };
  if (sized) item.sizeLabels = { half: options[0].label, full: options[1].label };
  if (entry.addOns.length) item.addOns = entry.addOns;
  if (!entry.available) item.soldOut = true;
  if (entry.favorite) item.favorite = true;
  return item;
});

/* ---------------- helpers ---------------- */

const byId = new Map(MENU.map((m) => [m.id, m]));

export function getItem(id: string): MenuItem | undefined {
  return byId.get(id);
}

export function variantsOf(item: MenuItem): VariantKey[] {
  return VARIANT_ORDER.filter((v) => item.prices[v] != null);
}

/** True when the item has a food type to show (even just one, like Paneer). */
export function hasType(item: MenuItem): boolean {
  return variantsOf(item).some((v) => v !== 'regular');
}

export function variantLabel(item: MenuItem, v: VariantKey): string {
  return item.labels?.[v] ?? DEFAULT_VARIANT_LABELS[v];
}

/** Name with its type in front, unless the name already says it: "Chicken Lollypop", "Paneer Chilly". */
export function displayName(item: MenuItem, v: VariantKey): string {
  if (v === 'regular' || item.hideType) return item.name;
  const label = variantLabel(item, v);
  return item.name.toLowerCase().startsWith(label.toLowerCase()) ? item.name : `${label} ${item.name}`;
}

/** "Cold Drink" for "Cold Drink (₹20)": its card already shows the price as the title. */
export const plainName = (item: MenuItem): string => item.name.replace(/\s*\(₹\d+\)$/, '');

/** The sections in use, in menu order. Sections made in the app come last. */
export function categoriesOf(items: MenuItem[]): Category[] {
  const used = new Set<string>(items.map((m) => m.category));
  const known = CATEGORIES.filter((c) => used.has(c.id));
  const made = [...used].filter((id) => !CATEGORIES.some((c) => c.id === id)).sort();
  return [...known, ...made.map((id) => ({ id, label: id }))];
}

/** Finds a dish by any part of its name, or by its quick code. */
export function matchesSearch(item: MenuItem, search: string): boolean {
  const q = search.trim().toLowerCase();
  return q === '' || item.name.toLowerCase().includes(q) || (item.shortCode ?? '').toLowerCase().startsWith(q);
}

export function priceFor(item: MenuItem, v: VariantKey, list: PriceList): Price | undefined {
  return item.prices[v]?.[list];
}

/** True when any type of this item can be ordered as a half plate. */
export function hasHalf(item: MenuItem, list: PriceList): boolean {
  return variantsOf(item).some((v) => priceFor(item, v, list)?.half != null);
}

export function priceOf(item: MenuItem, v: VariantKey, size: SizeKey, list: PriceList): number {
  const price = priceFor(item, v, list);
  if (!price) return 0;
  return size === 'half' && price.half != null ? price.half : price.full;
}

/** Lowest price on the menu card: "from ₹100". */
export function startingPrice(item: MenuItem, list: PriceList): number {
  return Math.min(
    ...variantsOf(item).map((v) => {
      const price = priceFor(item, v, list)!;
      return price.half ?? price.full;
    }),
  );
}

export function billNameOf(item: MenuItem, v: VariantKey): string {
  if (item.billName) return item.billName;
  if (v === 'regular' || item.hideType) return item.name;
  // A relabelled type (Paneer) already names the dish; otherwise the short prefix: "Ch. Fried Rice".
  if (item.labels?.[v]) return displayName(item, v);
  return `${BILL_PREFIX[v]} ${item.name}`;
}
