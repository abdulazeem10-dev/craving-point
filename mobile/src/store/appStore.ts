import { create } from 'zustand';
import { apiRequest } from '../services/api';

export type BackendMenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
};

export type BackendOrder = {
  id: string;
  type: string;
  table?: string;
  customer?: string;
  items: { menuItemId: string; name: string; quantity: number; price: number }[];
  total: number;
  status: string;
  payment: string;
  createdAt: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  reorderLevel: number;
  cost: number;
};

type AppStore = {
  menu: BackendMenuItem[];
  inventory: InventoryItem[];
  orders: BackendOrder[];
  loading: boolean;
  error: string | null;

  loadState: (token: string) => Promise<void>;
  pushState: (token: string, patch: { menu?: BackendMenuItem[]; inventory?: InventoryItem[]; orders?: BackendOrder[] }) => Promise<void>;
  addOrder: (token: string, order: Omit<BackendOrder, 'id' | 'createdAt'>) => Promise<void>;
  updateOrder: (token: string, id: string, patch: Partial<BackendOrder>) => Promise<void>;
  addMenuItem: (token: string, item: Omit<BackendMenuItem, 'id'>) => Promise<void>;
  updateMenuItem: (token: string, id: string, patch: Partial<BackendMenuItem>) => Promise<void>;
  deleteMenuItem: (token: string, id: string) => Promise<void>;
  updateInventory: (token: string, id: string, patch: Partial<InventoryItem>) => Promise<void>;
  addInventoryItem: (token: string, item: Omit<InventoryItem, 'id'>) => Promise<void>;
  deleteInventoryItem: (token: string, id: string) => Promise<void>;
};

export const useAppStore = create<AppStore>()((set, get) => ({
  menu: [],
  inventory: [],
  orders: [],
  loading: false,
  error: null,

  loadState: async (token) => {
    set({ loading: true, error: null });
    try {
      const data = await apiRequest<{ menu: BackendMenuItem[]; inventory: InventoryItem[]; orders: BackendOrder[] }>(
        '/state', {}, token
      );
      set({ menu: data.menu || [], inventory: data.inventory || [], orders: data.orders || [], loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  pushState: async (token, patch) => {
    const { menu, inventory, orders } = get();
    const newState = { menu, inventory, orders, ...patch };
    set(patch);
    try {
      await apiRequest('/state', { method: 'PUT', body: JSON.stringify(newState) }, token);
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  addOrder: async (token, order) => {
    const id = 'MOB-' + Date.now().toString().slice(-6);
    const newOrder: BackendOrder = { ...order, id, createdAt: new Date().toISOString() };
    const orders = [newOrder, ...get().orders];
    await get().pushState(token, { orders });
  },

  updateOrder: async (token, id, patch) => {
    const orders = get().orders.map(o => o.id === id ? { ...o, ...patch } : o);
    await get().pushState(token, { orders });
  },

  addMenuItem: async (token, item) => {
    const newItem: BackendMenuItem = { ...item, id: 'M' + Date.now() };
    const menu = [...get().menu, newItem];
    await get().pushState(token, { menu });
  },

  updateMenuItem: async (token, id, patch) => {
    const menu = get().menu.map(m => m.id === id ? { ...m, ...patch } : m);
    await get().pushState(token, { menu });
  },

  deleteMenuItem: async (token, id) => {
    const menu = get().menu.filter(m => m.id !== id);
    await get().pushState(token, { menu });
  },

  updateInventory: async (token, id, patch) => {
    const inventory = get().inventory.map(i => i.id === id ? { ...i, ...patch } : i);
    await get().pushState(token, { inventory });
  },

  addInventoryItem: async (token, item) => {
    const newItem: InventoryItem = { ...item, id: 'I' + Date.now() };
    const inventory = [...get().inventory, newItem];
    await get().pushState(token, { inventory });
  },

  deleteInventoryItem: async (token, id) => {
    const inventory = get().inventory.filter(i => i.id !== id);
    await get().pushState(token, { inventory });
  },
}));
