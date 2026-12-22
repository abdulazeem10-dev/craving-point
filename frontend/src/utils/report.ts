import { dueOf, type Order, type OrderType } from '../store/orderStore';
import type { DaySummary } from '../sync/types';
import { inRange, startOfDay, toISODay, type DayRange } from './dates';
import { phoneKey } from './phone';

/** The day an order belongs to: when it was finished, as in Closed orders, or placed while it is still open. */
export const orderDay = (o: Order) => o.closedAt ?? o.createdAt;

export interface Tally {
  orders: number;
  amount: number;
}

export interface DishSales {
  name: string;
  qty: number;
  amount: number;
}

/** Money received, by how it was paid. */
export interface Received {
  cash: number;
  upi: number;
  /** Card and bank payments on older orders. */
  other: number;
}

/** Days the server has folded into totals: their orders are no longer stored one by one. */
export interface StoredDays {
  days?: Record<string, DaySummary>;
}

export interface Report {
  /** Every order that counts (not cancelled, has dishes), newest first. */
  orders: Order[];
  total: Tally;
  /** Amount = money received, part payments included. */
  paid: Tally;
  /** Amount = money still due. */
  unpaid: Tally;
  received: Received;
  cancelled: Tally;
  byType: Record<OrderType, Tally>;
  /** Newest day first. */
  days: ({ day: number } & Tally)[];
  /** Best seller first. */
  dishes: DishSales[];
  /** True when some of the days are totals only: they are not in `orders` and `dishes`. */
  hasStored: boolean;
}

const tally = (): Tally => ({ orders: 0, amount: 0 });

function add(t: Tally, amount: number, orders = 1) {
  t.orders += orders;
  t.amount += amount;
}

function receive(r: Received, method: string, amount: number) {
  const m = method.toLowerCase();
  r[m === 'cash' || m === 'upi' ? m : 'other'] += amount;
}

export function buildReport(all: Order[], range: DayRange, stored: StoredDays = {}): Report {
  const r: Report = {
    orders: [],
    total: tally(),
    paid: tally(),
    unpaid: tally(),
    received: { cash: 0, upi: 0, other: 0 },
    cancelled: tally(),
    byType: { dinein: tally(), takeaway: tally(), delivery: tally() },
    days: [],
    dishes: [],
    hasStored: false,
  };
  const days = new Map<number, Tally>();
  const dishes = new Map<string, DishSales>();

  const onDay = (day: number, amount: number, orders = 1) => {
    const t = days.get(day) ?? tally();
    add(t, amount, orders);
    days.set(day, t);
  };

  for (const [date, d] of Object.entries(stored.days ?? {})) {
    const [y, m, dd] = date.split('-').map(Number);
    const day = new Date(y, m - 1, dd).getTime();
    if (!inRange(day, range)) continue;
    r.hasStored = true;
    for (const k of ['total', 'paid', 'cancelled'] as const) add(r[k], d[k].amount, d[k].orders);
    for (const k of ['dinein', 'takeaway', 'delivery'] as const) add(r.byType[k], d[k].amount, d[k].orders);
    for (const [method, amount] of Object.entries(d.payments ?? {})) receive(r.received, method, amount);
    onDay(day, d.total.amount, d.total.orders);
  }

  for (const o of all) {
    if (o.lines.length === 0 || !inRange(orderDay(o), range)) continue;
    // An old order that was not paid when its day was folded: the sale is in that day's total already, so only
    // the money counts here.
    const oldDay = stored.days?.[toISODay(o.createdAt)];
    const counted = oldDay != null && oldDay.archiveVersion !== 2;
    if (o.status === 'cancelled') {
      if (!counted) add(r.cancelled, o.total);
      continue;
    }
    r.orders.push(o);
    const due = dueOf(o);
    const got = o.total - due;
    if (o.paid) add(r.paid, got);
    else {
      add(r.unpaid, due);
      r.paid.amount += got;
    }
    if (got > 0) {
      for (const p of o.parts.length > 0 ? o.parts : [{ method: o.method, amount: got }]) receive(r.received, p.method, p.amount);
    }
    if (counted) continue;
    add(r.total, o.total);
    add(r.byType[o.type], o.total);
    onDay(startOfDay(orderDay(o)), o.total);

    for (const l of o.lines) {
      const dish = dishes.get(l.billName) ?? { name: l.billName, qty: 0, amount: 0 };
      dish.qty += l.qty;
      dish.amount += l.unitPrice * l.qty;
      dishes.set(l.billName, dish);
    }
  }

  r.orders.sort((a, b) => orderDay(b) - orderDay(a));
  r.days = [...days].map(([day, t]) => ({ day, ...t })).sort((a, b) => b.day - a.day);
  r.dishes = [...dishes.values()].sort((a, b) => b.qty - a.qty || b.amount - a.amount);
  return r;
}

export interface CustomerSummary {
  key: string;
  name: string;
  phone: string;
  address: string;
  orders: number;
  /** Total of every order, paid or not. */
  total: number;
  due: number;
  lastAt: number;
}

/** Delivery customers, one per phone number, most recent first. Cancelled orders are left out. */
export function buildCustomers(all: Order[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();
  for (const o of all) {
    if (!o.customer || o.status === 'cancelled') continue;
    const key = phoneKey(o.customer.phone);
    const c = map.get(key) ?? { key, name: '', phone: '', address: '', orders: 0, total: 0, due: 0, lastAt: -1 };
    c.orders += 1;
    c.total += o.total;
    c.due += dueOf(o);
    const newer = o.createdAt > c.lastAt;
    // The name is optional: keep the last one given.
    if (o.customer.name && (newer || !c.name)) c.name = o.customer.name;
    if (newer) {
      c.lastAt = o.createdAt;
      c.phone = o.customer.phone;
      c.address = o.customer.address;
    }
    map.set(key, c);
  }
  return [...map.values()].sort((a, b) => b.lastAt - a.lastAt);
}
