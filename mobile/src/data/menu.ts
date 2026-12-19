import { CATEGORY_ORDER, DEFAULT_MENU } from '../pos/data';

export type MenuVariant = {
  key: string;
  label: string;
  diet: 'Veg' | 'Egg' | 'Non-Veg';
  half?: number | null;
  full?: number | null;
  price?: number | null;
  halfLabel?: string;
  fullLabel?: string;
};

export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  variants?: MenuVariant[];
  diet?: 'Veg' | 'Non-Veg' | 'Egg';
  hideVariantSelector?: boolean;
  styles?: boolean;
  image?: string;
  addOns?: { id: string; name: string; price: number }[];
};

export type MenuCategory = { id: string; name: string; emoji: string };

export const categories: MenuCategory[] = CATEGORY_ORDER.map((name) => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name,
  emoji: '🍽️',
}));

export const menuItems: MenuItem[] = DEFAULT_MENU;
