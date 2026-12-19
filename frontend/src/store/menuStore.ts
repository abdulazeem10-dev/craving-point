import { create } from 'zustand';

import type { MenuItem } from '../data/menu';
import { fromItem, planPrintedMenu, toItem } from '../sync/convert';
import { commit, useDocStore } from '../sync/docStore';
import type { ServerDish } from '../sync/types';

interface MenuState {
  /** Every dish, sold-out ones included, in the saved order. */
  items: MenuItem[];
  saveItem: (item: MenuItem) => void;
  removeItem: (id: string) => void;
  toggleSoldOut: (id: string) => void;
  toggleFavorite: (id: string) => void;
  /** Brings names that are on the printed menu to its prices and adds what is missing. Removes nothing. */
  applyPrintedMenu: () => void;
}

/** Id for a dish added in the app. */
export const newItemId = () => `custom-${Date.now()}`;

const saveDish = (id: string, fn: (d: ServerDish) => ServerDish) =>
  commit((data) => ({ menu: data.menu.map((d) => (d.id === id ? fn(d) : d)) }));

/** Menu & prices. The dishes follow the restaurant's data (`sync/docStore.ts`). */
export const useMenuStore = create<MenuState>()(() => ({
  items: useDocStore.getState().data.menu.map(toItem),
  saveItem: (item) =>
    commit((data) =>
      data.menu.some((d) => d.id === item.id)
        ? { menu: data.menu.map((d) => (d.id === item.id ? fromItem(item, d) : d)) }
        : { menu: [...data.menu, fromItem(item)] },
    ),
  removeItem: (id) => commit((data) => ({ menu: data.menu.filter((d) => d.id !== id) })),
  toggleSoldOut: (id) => saveDish(id, (d) => ({ ...d, available: d.available === false })),
  toggleFavorite: (id) => saveDish(id, (d) => ({ ...d, favorite: !d.favorite })),
  applyPrintedMenu: () => commit((data) => ({ menu: planPrintedMenu(data.menu).menu })),
}));

useDocStore.subscribe((s, before) => {
  if (s.data.menu !== before.data.menu) useMenuStore.setState({ items: s.data.menu.map(toItem) });
});

export const useMenuItems = (): MenuItem[] => useMenuStore((s) => s.items);

export const useMenuItem = (id: string): MenuItem | undefined => useMenuStore((s) => s.items.find((m) => m.id === id));
