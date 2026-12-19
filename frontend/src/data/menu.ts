import type { ImageSourcePropType } from 'react-native';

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
  | 'combo-offers' | 'waffle' | 'chocolate-bowl' | 'pan-cake' | 'brownie'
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
  { id: 'combo-offers', label: 'Combo Offers' },
  { id: 'waffle', label: 'Waffle' },
  { id: 'chocolate-bowl', label: 'Chocolate Bowl' },
  { id: 'pan-cake', label: 'Pan Cake' },
  { id: 'brownie', label: 'Brownie' },
  { id: 'craving-special', label: 'Craving Special' },
  { id: 'bombolone', label: 'Bombolone' },
  { id: 'churro', label: 'Churro' },
  { id: 'cake', label: 'Cake' },
  { id: 'beverages', label: 'Beverages' },
  { id: 'burgers', label: 'Burgers' },
  { id: 'rolls', label: 'Rolls' },
  { id: 'starters', label: 'Starters' },
  { id: 'main-course', label: 'Main Course' },
  { id: 'shawarma-bowls', label: 'Shawarma Bowls' },
  { id: 'momos', label: 'Momos' },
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

export interface MenuItem {
  id: string;
  name: string;
  category: CategoryId;
  prices: Partial<Record<VariantKey, ListPrices>>;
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

/** Website prices shown for single-size items. */
const one = (std: number, ac: number = std): ListPrices => ({ std: { full: std }, ac: { full: ac } });

type Prices = MenuItem['prices'];
type Extra = Partial<Pick<MenuItem, 'labels' | 'styles' | 'priceTitle' | 'billName' | 'hideType'>>;
const item = (id: string, name: string, category: CategoryId, prices: Prices, extra: Extra = {}): MenuItem => ({
  id,
  name,
  category,
  prices,
  ...extra,
});

export const MENU: MenuItem[] = [
  ...[
    ['waffle-chocolate-classic', 'Waffle Chocolate Classic', 'waffle', 45],
    ['waffle-dark-white', 'Waffle Dark & White Chocolate', 'waffle', 65],
    ['waffle-dark-delight', 'Waffle Dark Delight', 'waffle', 70],
    ['waffle-triple-chocolate', 'Triple Chocolate Waffle', 'waffle', 80],
    ['waffle-almond', 'Almond Chocolate Waffle', 'waffle', 95],
    ['waffle-brownie', 'Brownie Chocolate Waffle', 'waffle', 65],
    ['waffle-ice-cream', 'Ice Cream Chocolate Waffle', 'waffle', 85],
    ['waffle-vanilla', 'Vanilla Chocolate Waffle', 'waffle', 85],
    ['waffle-sandwich', 'Waffle Chocolate Sandwich', 'waffle', 100],
    ['waffle-sandwich-ice-cream', 'Waffle Sandwich with Ice Cream', 'waffle', 120],
    ['waffle-sandwich-triple', 'Waffle Sandwich (Triple Chocolate)', 'waffle', 130],
    ['waffle-sandwich-full-stack', 'Waffle Sandwich, Ice Cream & Triple Chocolate', 'waffle', 150],
    ['waffle-kitkat', 'Kit Kat Waffle', 'waffle', 70],
    ['waffle-oreo', 'Oreo Waffle', 'waffle', 75],
    ['waffle-ferrero', 'Ferrero Rocher Waffle', 'waffle', 160],
    ['waffle-biscoff', 'Biscoff Waffle', 'waffle', 100],
    ['waffle-pistachio', 'Waffle Pistachio', 'waffle', 85],
    ['waffle-cake-overloaded', 'Waffle Cake (Overloaded)', 'waffle', 250],
    ['bowl-chocolate-classic', 'Chocolate Classic Bowl', 'chocolate-bowl', 90],
    ['bowl-dark-chocolate', 'Dark Chocolate Bowl', 'chocolate-bowl', 110],
    ['bowl-triple-chocolate', 'Triple Chocolate Bowl', 'chocolate-bowl', 120],
    ['bowl-milkst-chocolate', 'Milkst Chocolate Bowl', 'chocolate-bowl', 150],
    ['bowl-dark-delight', 'Dark Delight Bowl', 'chocolate-bowl', 100],
    ['bowl-roasted-almond', 'Roasted Almond Classic Bowl', 'chocolate-bowl', 110],
    ['bowl-kitkat', 'KitKat Bowl', 'chocolate-bowl', 110],
    ['bowl-oreo', 'Oreo Bowl', 'chocolate-bowl', 110],
    ['bowl-strawberry-spread', 'Strawberry Spread Bowl', 'chocolate-bowl', 100],
    ['bowl-ferrero', 'Ferrero Rocher Bowl', 'chocolate-bowl', 150],
    ['bowl-biscoff', 'Biscoff Bowl', 'chocolate-bowl', 150],
    ['brownie-bite-bowl-classic', 'Chocolate Brownie Bite (Bowl) Classic', 'brownie', 150],
    ['waffle-sundae', 'Waffle Sundae', 'craving-special', 250],
    ['combo-chicken-fries-chocolate', 'Chicken Fries & Chocolate Combo', 'combo-offers', 200],
    ['combo-khubus-shawarma-10', '10 Khubus Shawarma Combo', 'combo-offers', 500],
    ['combo-kitkat-bowls', 'KitKat Large Bowl Combo', 'combo-offers', 300],
    ['combo-classic-chocolate-waffle', 'Classic Chocolate & Waffle Combo', 'combo-offers', 180],
    ['combo-five-chocolate-bowls', 'Five Chocolate Bowls Combo', 'combo-offers', 630],
    ['veg-burger', 'Veg Burger', 'burgers', 129],
    ['double-cheese-burger', 'Double Cheese Burger', 'burgers', 189],
    ['chicken-roll', 'Chicken Roll', 'rolls', 109],
    ['chicken-shawarma', 'Chicken Shawarma', 'rolls', 120],
    ['llb-chicken-shawarma', 'LLB Chicken Shawarma Loaded', 'rolls', 150],
    ['chilli-fries', 'Chilli Fries', 'starters', 119],
    ['paneer-sandwich', 'Paneer Sandwich', 'starters', 149],
    ['pan-cake-classic', 'Pan Cake Classic', 'pan-cake', 45],
    ['pan-cake-dark-white', 'Pan Cake Dark & White', 'pan-cake', 65],
    ['pan-cake-dark-delight', 'Pan Cake Dark Delight', 'pan-cake', 70],
    ['pan-cake-stick', 'Pan Cake Stick', 'pan-cake', 50],
    ['pan-cake-bowl', 'Pan Cake Bowl', 'pan-cake', 95],
    ['pan-cake-triple-chocolate', 'Triple Chocolate Pan Cake', 'pan-cake', 100],
    ['pan-cake-roasted-almond', 'Roasted Almond Pan Cake', 'pan-cake', 110],
    ['pan-cake-biscoff', 'Biscoff Pan Cake', 'pan-cake', 120],
    ['pan-cake-overloaded', 'Over Load Pan Cake', 'pan-cake', 220],
    ['pan-cake-crepe', 'Crepe Pan Cake', 'pan-cake', 120],
    ['brownie-oreo-bite', 'Oreo Brownie Bite', 'brownie', 180],
    ['brownie-kitkat-bite', 'KitKat Brownie Bite', 'brownie', 165],
    ['brownie-triple-chocolate-bite', 'Triple Chocolate Brownie Bite', 'brownie', 160],
    ['brownie-ferrero-bite', 'Ferrero Rocher Bite', 'brownie', 200],
    ['brownie-bite-overloaded', 'Brownie Bite Over Loaded', 'brownie', 180],
    ['brownie-kitkat-tub', 'KitKat Brownie Tub', 'brownie', 280],
    ['sundae-oreo', 'Oreo Sundae', 'craving-special', 280],
    ['sundae-kitkat', 'Kit Kat Sundae', 'craving-special', 260],
    ['sundae-pancake', 'Pan Cake Sundae', 'craving-special', 250],
    ['sundae-brownie', 'Brownie Sundae', 'craving-special', 280],
    ['bombolone-classic', 'Bombolone (Classic Chocolate)', 'bombolone', 120],
    ['bombolone-triple', 'Bombolone (Triple Chocolate)', 'bombolone', 150],
    ['churro-classic', 'Churro (Classic Chocolate)', 'churro', 90],
    ['churro-triple', 'Churro (Triple Chocolate)', 'churro', 150],
    ['churro-cake', 'Churro Cake', 'churro', 120],
    ['biscoff-cake', 'Biscoff Cake', 'cake', 150],
    ['cold-coffee', 'Cold Coffee', 'beverages', 99],
    ['veg-noodles', 'Veg Noodles', 'main-course', 159],
    ['classic-thali', 'Classic Thali', 'main-course', 259],
    ['chicken-bowl', 'Chicken Bowl', 'rice', 179],
    ['chicken-nachos-shawarma-bowl', 'Chicken Nachos Shawarma Bowl', 'shawarma-bowls', 250],
    ['chicken-lays-shawarma-bowl', 'Chicken Lays Shawarma Bowl', 'shawarma-bowls', 250],
    ['chicken-kurkure-shawarma-bowl', 'Chicken Kurkure Shawarma Bowl', 'shawarma-bowls', 250],
    ['chicken-cheese-loaded-bowl', 'Chicken Cheese Loaded Bowl', 'shawarma-bowls', 250],
    ['chicken-chatpatta-shawarma-bowl', 'Chicken Chatpatta Shawarma Bowl', 'shawarma-bowls', 150],
    ['chicken-malai-cheese-bowl', 'Chicken Malai Cheese Bowl', 'shawarma-bowls', 150],
    ['chicken-cheese-tandoori-bowl', 'Chicken Cheese Tandoori Bowl', 'shawarma-bowls', 150],
    ['chicken-cheese-bbq-bowl', 'Chicken Cheese BBQ Bowl', 'shawarma-bowls', 150],
    ['chicken-fries-bowl', 'Chicken Fries Bowl', 'shawarma-bowls', 110],
    ['bbq-shawarma-bowl', 'BBQ Shawarma Bowl', 'shawarma-bowls', 150],
    ['chicken-cheese-shawarma-bowl', 'Chicken Cheese Shawarma Bowl', 'shawarma-bowls', 150],
    ['chicken-tandoori-shawarma-bowl', 'Chicken Tandoori Shawarma Bowl', 'shawarma-bowls', 150],
    ['chicken-steam-momo', 'Chicken Steam Momo', 'momos', 70],
    ['chicken-fry-momo', 'Chicken Fry Momo', 'momos', 80],
    ['chicken-boom-boom-momo', 'Chicken Boom Boom Yellow Sauce Momo', 'momos', 120],
    ['chicken-steam-tandoori-momo', 'Chicken Steam Tandoori Sauce Momo', 'momos', 120],
    ['chicken-chatpata-steam-momo', 'Chicken Chatpata Steam Momo', 'momos', 120],
    ['chicken-cheese-white-sauce-momo', 'Chicken Cheese White Pasta Sauce Momo', 'momos', 120],
    ['combo-shawarma-snack-buy-five', 'Shawarma Snack Combo — Buy 5 Get 1 Free', 'combo-offers', 700],
    ['combo-chicken-lover', 'Chicken Lover’s Combo', 'combo-offers', 370],
    ['combo-classic-biscoff-ferrero', 'Classic, Biscoff & Ferrero Combo', 'combo-offers', 400],
    ['combo-chicken-fries-buy-five', 'Chicken Fries Combo — Buy 5 Get 1 Free', 'combo-offers', 1000],
    ['combo-shawarma-waffle-pancake', 'Shawarma, Waffle & Pancake Combo', 'combo-offers', 220],
  ].map(([id, name, category, price]) => {
    const isNonVeg = String(category) === 'shawarma-bowls' || String(category) === 'momos' ||
      ['combo-chicken-fries-chocolate', 'combo-khubus-shawarma-10', 'chicken-roll', 'chicken-shawarma', 'llb-chicken-shawarma', 'chicken-bowl', 'combo-shawarma-snack-buy-five', 'combo-chicken-lover', 'combo-chicken-fries-buy-five', 'combo-shawarma-waffle-pancake', 'double-cheese-burger'].includes(String(id));
    return item(String(id), String(name), String(category), { [isNonVeg ? 'nonveg' : 'veg']: one(Number(price)) }, { hideType: true });
  }),
];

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
