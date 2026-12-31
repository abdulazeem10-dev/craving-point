import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';

import { chargeLines } from '../print/printSettings';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SizeKey, StyleKey, VariantKey } from '../data/menu';
import { MAX_ORDERS_PER_TABLE, type Area } from '../data/tables';
import { isSameDay } from '../utils/format';
import { isValidPhone, phoneKey } from '../utils/phone';
import { can, type Permission } from './access';
import { validSession } from '../api/client';
import { currentToken } from './authStore';
import { commit, useDocStore } from '../sync/docStore';
import {
  addPayment,
  cancel,
  close,
  fromLine,
  newOrder,
  nextNo,
  orderNoOf,
  qtyOf,
  reopen,
  serverLineKey,
  setMethods,
  setPaid,
  setUnpaid,
  toOrder,
  withItems,
  withQty,
  type Tender,
} from '../sync/convert';
import { newUid } from '../sync/syncCore';
import type { PosData, ServerLine, ServerOrder } from '../sync/types';
import { areaOf, tableExists, useSettingsStore } from './settingsStore';

export type OrderType = 'dinein' | 'takeaway' | 'delivery';

/** Orders built in the counter cart and then waiting in an active list: takeaway and delivery. */
export type CounterType = Exclude<OrderType, 'dinein'>;

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  dinein: 'Dine In',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
};

/**
 * active = still being served or waiting for pickup; closed = finished; cancelled = called off
 * (kept as a record, not counted in the day's total). Closed and cancelled orders can be resumed.
 */
export type OrderStatus = 'active' | 'closed' | 'cancelled';

/** Which top tab the Orders screen shows. */
export type Hub = OrderType;

export interface CartLine {
  /** itemId|variant|size(|style). Adding the same combination again merges the quantity. */
  key: string;
  itemId: string;
  name: string;
  billName: string;
  variant: VariantKey;
  /** '' when the item has no type choice. */
  variantLabel: string;
  size: SizeKey;
  /** '' when the item has no half/full choice. */
  sizeLabel: string;
  /** Dry / Gravy, for dishes that offer it. Absent otherwise (and on lines saved before it existed). */
  style?: StyleKey;
  styleLabel?: string;
  /** Paid extras selected for this dish. */
  addOns?: { id: string; name: string; price: number }[];
  /** Price at the moment it was added (AC or standard list), so later menu changes never reprice an order. */
  unitPrice: number;
  qty: number;
}

/** Who a delivery goes to. Phone and address are needed; the name is optional. */
export interface Customer {
  name: string;
  phone: string;
  address: string;
}

export interface Order {
  no: number;
  type: OrderType;
  lines: CartLine[];
  /** The dishes alone. */
  subtotal: number;
  /** Added to the bill: the AC charge, or tax on an older order. */
  charges: { label: string; amount: number }[];
  /** Only on older orders: this app gives no discounts. */
  discount: number;
  total: number;
  createdAt: number;
  status: OrderStatus;
  /** P (paid) or NP (to collect). Dine-in orders are paid when billed, or closed as not paid. */
  paid: boolean;
  /** Cash, UPI, or Split. Only means something once money was received. */
  method: string;
  /** Each payment, when the bill was paid in parts. */
  parts: { method: string; amount: number }[];
  /** Received so far. Less than the total for a part payment. */
  amountPaid: number;
  /** Marked "Not paid" at checkout. */
  payLater: boolean;
  /** When it was closed or cancelled. */
  closedAt?: number;
  /** Dine-in only: table number (unique across Non-AC and AC). */
  table?: number;
  /** Dine-in only: 1–4, i.e. "Order 2" on a shared table. */
  seat?: number;
  /** Delivery only. */
  customer?: Customer;
}

export type NewLine = Omit<CartLine, 'key' | 'qty'>;

/** How the customer pays. Null = not paid yet: the order goes to the Not paid list. */
export type PayMethod = 'Cash' | 'UPI';
export type Payment = PayMethod | 'Split' | null;
export type SplitPayment = { cash: number; upi: number };

export type ResumeResult = 'ok' | 'table-full' | 'table-removed' | 'missing';

interface SavedCart {
  cart: CartLine[];
  cartType: CounterType;
  cartCustomer: Customer | null;
  hub: Hub;
  tableArea: Area;
}

interface OrderState {
  cartOwner: string | null;
  parkedCarts: Partial<Record<string, SavedCart>>;
  bindCart: (owner: string | null) => void;
  /** Takeaway or delivery order being built. */
  cart: CartLine[];
  /** What the cart becomes at checkout. */
  cartType: CounterType;
  /** Delivery: who it goes to. Needed before checkout. */
  cartCustomer: Customer | null;
  orders: Order[];
  nextOrderNo: number;
  hub: Hub;
  tableArea: Area;

  setHub: (hub: Hub) => void;
  setTableArea: (area: Area) => void;

  // Counter cart (takeaway / delivery)
  /** Empties the cart (and its customer) for a new takeaway (default) or delivery order. */
  startNewOrder: (type?: CounterType) => void;
  addLine: (line: NewLine, qty: number) => void;
  changeQty: (key: string, delta: number) => void;
  setCartCustomer: (customer: Customer) => void;
  /**
   * Saves the cart as an active takeaway or delivery order and empties the cart.
   * A delivery needs its customer first: returns null without one.
   */
  checkout: (payment: Payment, split?: SplitPayment, customer?: Customer) => Order | null;
  /** Corrects a delivery's customer details after checkout. */
  setOrderCustomer: (no: number, customer: Customer) => void;

  // Dine-in
  /** Starts a new order on a table at its first free seat. Returns the order number, or null when the table is full. */
  addToTable: (table: number, line: NewLine, qty: number) => number | null;
  addToOrder: (no: number, line: NewLine, qty: number) => void;
  changeOrderQty: (no: number, key: string, delta: number) => void;
  /**
   * Calls an order off (active or closed, takeaway or dine-in). It stays as a cancelled record and frees
   * its table. An order with no dishes leaves no record: it is removed completely.
   */
  cancelOrder: (no: number) => void;
  /** Dine-in checkout: closes the order, paid or not, frees its table and returns it for the bill. */
  billOrder: (no: number, payment: Payment, split?: SplitPayment, customer?: Customer) => Order | null;

  // Active / closed
  setPayment: (no: number, payment: Payment, split?: SplitPayment) => void;
  /** Takeaway handed over, or delivery delivered. `payment` also records the money as collected. */
  completeOrder: (no: number, payment?: Payment, split?: SplitPayment) => void;
  resumeOrder: (no: number) => ResumeResult;
  /** Payments page: money received in full, in part, or split over Cash and UPI. */
  recordPayment: (no: number, tenders: Tender[]) => void;
  /** Payments page: corrects how a bill was paid, one method per payment. */
  changeMethods: (no: number, methods: string[]) => void;
}

/** The whole bill, or what is still missing after a part payment. */
export const dueOf = (o: Order) => (o.paid ? 0 : Math.max(0, Math.round((o.total - o.amountPaid) * 100) / 100));

const MAX_QTY = 99;

export const lineKey = (l: Pick<CartLine, 'itemId' | 'variant' | 'size' | 'style' | 'addOns'>) =>
  `${l.itemId}|${l.variant}|${l.size}${l.style ? `|${l.style}` : ''}|${(l.addOns ?? []).map((x) => x.id).sort().join(',')}`;

export const lineTotal = (l: CartLine) => l.unitPrice * l.qty;

export const sumLines = (lines: CartLine[]) => lines.reduce((sum, l) => sum + lineTotal(l), 0);

export const countLines = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.qty, 0);

function mergeLine(lines: CartLine[], line: NewLine, qty: number): CartLine[] {
  const key = lineKey(line);
  if (lines.some((l) => l.key === key)) {
    return lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l));
  }
  return [...lines, { ...line, key, qty: Math.min(MAX_QTY, qty) }];
}

function bumpQty(lines: CartLine[], key: string, delta: number): CartLine[] {
  return lines
    .map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + delta) } : l))
    .filter((l) => l.qty > 0);
}

/* ---------------- read helpers (pure, usable in selectors) ---------------- */

/** Active orders sitting on one table, Order 1 first. */
export function tableOrders(orders: Order[], table: number): Order[] {
  return orders
    .filter((o) => o.status === 'active' && o.type === 'dinein' && o.table === table)
    .sort((a, b) => (a.seat ?? 1) - (b.seat ?? 1));
}

/** Lowest free seat on a table, or null when 4 orders already share it. */
export function freeSeat(orders: Order[], table: number, prefer?: number): number | null {
  const used = new Set(tableOrders(orders, table).map((o) => o.seat ?? 1));
  if (used.size >= MAX_ORDERS_PER_TABLE) return null;
  if (prefer != null && !used.has(prefer)) return prefer;
  for (let seat = 1; seat <= MAX_ORDERS_PER_TABLE; seat++) if (!used.has(seat)) return seat;
  return null;
}

/** Tables that have at least one active order. */
export function busyTables(orders: Order[]): Set<number> {
  const set = new Set<number>();
  for (const o of orders) if (o.status === 'active' && o.type === 'dinein' && o.table != null) set.add(o.table);
  return set;
}

/** Active takeaway or delivery orders, oldest first. */
export const activeOfType = (orders: Order[], type: CounterType) =>
  orders.filter((o) => o.status === 'active' && o.type === type).sort((a, b) => a.no - b.no);

/**
 * The details from this phone number's latest delivery, to fill in a returning customer.
 * `skipNo` leaves out the order being edited.
 */
export function lastCustomerFor(orders: Order[], phone: string, skipNo?: number): Customer | null {
  const key = phoneKey(phone);
  if (key.length < 10) return null;
  let latest: Order | undefined;
  for (const o of orders) {
    if (o.no === skipNo || o.type !== 'delivery' || !o.customer) continue;
    if (phoneKey(o.customer.phone) !== key) continue;
    if (!latest || o.createdAt > latest.createdAt) latest = o;
  }
  return latest?.customer ?? null;
}

/** "Table 3 · Order 2", or "Takeaway" / "Delivery". Order number on the table only when it is shared. */
export function orderPlace(o: Order, shared?: boolean): string {
  if (o.type !== 'dinein' || o.table == null) return ORDER_TYPE_LABEL[o.type];
  const seat = (shared ?? (o.seat ?? 1) > 1) ? ` · Order ${o.seat ?? 1}` : '';
  return `Table ${o.table}${seat}`;
}

/** Parcels the customer has not received yet, paid or not. Oldest first. */
export const waitingOrders = (orders: Order[]) =>
  orders.filter((o) => o.status === 'active' && o.type !== 'dinein').sort((a, b) => a.createdAt - b.createdAt);

/**
 * Money still to collect, newest first: bills closed without payment, and parcels that are not paid yet.
 * Open tables are not in it, they pay at the end.
 */
export const unpaidOrders = (orders: Order[]) =>
  orders
    .filter((o) => !o.paid && o.total > 0 && (o.status === 'closed' || (o.status === 'active' && o.type !== 'dinein')))
    .sort((a, b) => (b.closedAt ?? b.createdAt) - (a.closedAt ?? a.createdAt));

const dishOf = (data: PosData, id: string) => data.menu.find((m) => m.id === id);

function addServerLine(data: PosData, items: ServerLine[], line: NewLine, qty: number): ServerLine[] {
  const key = lineKey(line);
  const at = items.findIndex((l) => serverLineKey(l) === key);
  if (at < 0) return [...items, fromLine(line, Math.min(MAX_QTY, qty), dishOf(data, line.itemId))];
  return items.map((l, i) => (i === at ? withQty(l, Math.min(MAX_QTY, qtyOf(l) + qty)) : l));
}

const saveOrder = (no: number, fn: (o: ServerOrder, data: PosData) => ServerOrder) =>
  commit((d) => ({ orders: d.orders.map((o) => (orderNoOf(o) === no ? fn(o, d) : o)) }));

const addOrder = (order: ServerOrder, no: number) =>
  commit((d) => ({ orders: [order, ...d.orders], nextOrderNo: no + 1 }));

const paidAs = (o: ServerOrder, payment: Payment) => (payment ? setPaid(o, payment) : setUnpaid(o));
const may = (...permissions: Permission[]) => {
  const { loaded, profile, syncBlocked } = useDocStore.getState();
  return loaded && validSession(currentToken()) && syncBlocked?.kind !== 'auth' && permissions.some(permission => can(profile, permission));
};

/**
 * The counter. `orders` follows the restaurant's data (`sync/docStore.ts`); the cart and the open tab belong to
 * this device.
 */
export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => {
      const find = (no: number) => get().orders.find((o) => o.no === no);

      return {
        cartOwner: null,
        parkedCarts: {},
        bindCart: (owner) => {
          // Keep the signed-out cart on this device. Only its owner can reuse it.
          if (!owner || owner === get().cartOwner) return;
          const state = get();
          const parkedCarts = { ...state.parkedCarts };
          if (state.cartOwner && (state.cart.length || state.cartCustomer)) {
            const { cart, cartType, cartCustomer, hub, tableArea } = state;
            parkedCarts[state.cartOwner] = { cart, cartType, cartCustomer, hub, tableArea };
          }
          const saved = parkedCarts[owner];
          delete parkedCarts[owner];
          set({ cartOwner: owner, parkedCarts, cart: [], cartCustomer: null, cartType: 'takeaway',
            hub: 'dinein', tableArea: 'nonac', ...saved });
        },
        cart: [],
        cartType: 'takeaway',
        cartCustomer: null,
        ...fromDoc(useDocStore.getState().data),
        hub: 'dinein',
        tableArea: 'nonac',

        setHub: (hub) => set({ hub }),
        setTableArea: (tableArea) => set({ tableArea }),

        startNewOrder: (type = 'takeaway') => set({ cart: [], cartType: type, cartCustomer: null }),

        setCartCustomer: (cartCustomer) => set({ cartCustomer }),

        setOrderCustomer: (no, c) => {
          if (may('billing', 'orders') && isValidPhone(c.phone) && c.address.trim()) {
            saveOrder(no, (o) => ({ ...o, customer: c.name.trim(), customerPhone: c.phone.trim(), address: c.address.trim() }));
          }
        },

        addLine: (line, qty) => set((s) => ({ cart: mergeLine(s.cart, line, qty) })),

        changeQty: (key, delta) => set((s) => ({ cart: bumpQty(s.cart, key, delta) })),

        checkout: (payment, split, customer) => {
          if (!may('billing')) return null;
          const { cart, cartType, cartCustomer } = get();
          if (cart.length === 0) return null;
          if (cartType === 'delivery' && (!cartCustomer || !isValidPhone(cartCustomer.phone) || !cartCustomer.address.trim())) return null;
          const { data } = useDocStore.getState();
          const no = nextNo(data);
          const order = newOrder({
            no,
            uid: newUid(),
            type: cartType,
            items: cart.map((l) => fromLine(l, l.qty, dishOf(data, l.itemId))),
            customer: customer ?? (cartType === 'delivery' ? cartCustomer : null),
            // Copied onto the order, so a later change in Admin does not change this bill.
            extraCharges: chargeLines(cartType, useSettingsStore.getState().charges),
          });
          const settled = payment === 'Split' && split
            ? addPayment(order, [{ method: 'UPI', amount: split.upi }, { method: 'Cash', amount: split.cash }])
            : paidAs(order, payment);
          addOrder(settled, no);
          set({ cart: [], cartCustomer: null });
          return find(no) ?? null;
        },

        addToTable: (table, line, qty) => {
          if (!may('billing')) return null;
          const seat = freeSeat(get().orders, table);
          if (seat == null) return null;
          const { data } = useDocStore.getState();
          const no = nextNo(data);
          const order = newOrder({
            no,
            uid: newUid(),
            type: 'dinein',
            items: addServerLine(data, [], line, qty),
            table,
            seat,
            // Copied onto the order, so a later change in Settings does not change bills already running.
            acCharge: areaOf(table) === 'ac' ? useSettingsStore.getState().acCharge : null,
          });
          addOrder(order, no);
          return no;
        },

        addToOrder: (no, line, qty) => {
          if (may('billing')) saveOrder(no, (o, d) => withItems(o, addServerLine(d, o.items ?? [], line, qty)));
        },

        changeOrderQty: (no, key, delta) => {
          if (!may('billing')) return;
          // By position: the screen shows the lines in the saved order.
          const at = find(no)?.lines.findIndex((l) => l.key === key) ?? -1;
          if (at < 0) return;
          saveOrder(no, (o) => {
            const items = (o.items ?? [])
              .map((l, i) => (i === at ? withQty(l, Math.min(MAX_QTY, qtyOf(l) + delta)) : l))
              .filter((l) => qtyOf(l) > 0);
            return withItems(o, items);
          });
        },

        cancelOrder: (no) => {
          if (!may('billing', 'orders')) return;
          const order = find(no);
          if (!order || order.status === 'cancelled') return;
          if (order.lines.length === 0) {
            commit((d) => ({ orders: d.orders.filter((o) => orderNoOf(o) !== no) }));
            return;
          }
          saveOrder(no, cancel);
        },

        billOrder: (no, payment, split, customer) => {
          if (!may('billing')) return null;
          const order = find(no);
          if (!order || order.lines.length === 0) return null;
          saveOrder(no, (o) => {
            const withCustomer = customer ? { ...o, customer: customer.name, customerPhone: customer.phone, address: customer.address } : o;
            return close(payment === 'Split' && split
              ? addPayment(withCustomer, [{ method: 'UPI', amount: split.upi }, { method: 'Cash', amount: split.cash }])
              : paidAs(withCustomer, payment));
          });
          return find(no) ?? null;
        },

        setPayment: (no, payment, split) => {
          if (may('billing', 'payments')) saveOrder(no, (o) => payment === 'Split' && split
            ? addPayment(o, [{ method: 'UPI', amount: split.upi }, { method: 'Cash', amount: split.cash }])
            : paidAs(o, payment));
        },

        completeOrder: (no, payment, split) => {
          if (may('billing', 'orders')) saveOrder(no, (o) => close(payment && may('billing', 'payments')
            ? payment === 'Split' && split
              ? addPayment(o, [{ method: 'UPI', amount: split.upi }, { method: 'Cash', amount: split.cash }])
              : setPaid(o, payment)
            : o));
        },

        resumeOrder: (no) => {
          if (!may('billing', 'orders')) return 'missing';
          const { orders } = get();
          const order = find(no);
          if (!order) return 'missing';
          if (order.type === 'dinein' && order.table) {
            if (!tableExists(order.table)) return 'table-removed';
            // Back on its table, in its old seat if that is still free.
            const seat = freeSeat(orders, order.table, order.seat);
            if (seat == null) return 'table-full';
            saveOrder(no, (o) => reopen(o, seat));
            return 'ok';
          }
          saveOrder(no, (o) => reopen(o));
          return 'ok';
        },

        recordPayment: (no, tenders) => {
          if (may('billing', 'payments')) saveOrder(no, (o) => addPayment(o, tenders));
        },

        changeMethods: (no, methods) => {
          if (may('billing', 'payments')) saveOrder(no, (o) => setMethods(o, methods));
        },
      };
    },
    {
      name: 'alfarooq-pos/counter',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        cartOwner: s.cartOwner,
        parkedCarts: s.parkedCarts,
        cart: s.cart,
        cartType: s.cartType,
        cartCustomer: s.cartCustomer,
        hub: s.hub,
        tableArea: s.tableArea,
      }),
    },
  ),
);

function fromDoc(data: PosData) {
  return { orders: data.orders.map(toOrder), nextOrderNo: nextNo(data) };
}

useDocStore.subscribe((s, before) => {
  if (s.data.orders !== before.data.orders || s.data.nextOrderNo !== before.data.nextOrderNo) {
    useOrderStore.setState(fromDoc(s.data));
  }
});

/* Selectors that return plain numbers, so components only re-render when the value changes. */
export const useCartCount = () => useOrderStore((s) => countLines(s.cart));
/** Delivery and packaging charges the cart will get at checkout. None while it is empty. */
export function useCartCharges() {
  const charges = useSettingsStore((s) => s.charges);
  const type = useOrderStore((s) => s.cartType);
  const empty = useOrderStore((s) => s.cart.length === 0);
  return useMemo(() => (empty ? [] : chargeLines(type, charges)), [empty, type, charges]);
}
/** What the cart will cost at checkout, its charges included. */
export function useCartTotal() {
  const items = useOrderStore((s) => sumLines(s.cart));
  const charges = useCartCharges();
  return items + charges.reduce((sum, c) => sum + c.amount, 0);
}
export const useBusyTableCount = () => useOrderStore((s) => busyTables(s.orders).size);
/** Orders completed today (closed, not cancelled), across Dine In, Takeaway and Delivery. */
export const useClosedTodayCount = (now: number) =>
  useOrderStore((s) =>
    s.orders.reduce((n, o) => n + (o.status === 'closed' && isSameDay(o.closedAt ?? o.createdAt, now) ? 1 : 0), 0),
  );

/** Active takeaway or delivery orders. */
export const useActiveCount = (type: CounterType) =>
  useOrderStore((s) => s.orders.reduce((n, o) => n + (o.status === 'active' && o.type === type ? 1 : 0), 0));
