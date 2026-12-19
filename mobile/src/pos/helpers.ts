// Pure helpers ported from frontend/pos-app.js. Orders/lines are the website's JSON shape, so they stay loosely typed.
import { MAX_ORDERS_PER_TABLE, phoneKey, type Variant } from './data';

export type Order = Record<string, any>;
export type Line = Record<string, any>;
export type TypeKey = 'dinein' | 'takeaway' | 'delivery';
export type Area = 'ac' | 'non-ac';

export const money = (n: any) => '₹' + Number(n || 0).toLocaleString('en-IN');

export function orderNoOf(o: Order): number {
  if (Number.isFinite(Number(o.no)) && Number(o.no) > 0) return Number(o.no);
  const m = String(o.id || '').match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

export function orderStatusOf(o: Order): 'active' | 'closed' | 'cancelled' {
  if (o.posStatus === 'cancelled' || o.status === 'Cancelled') return 'cancelled';
  if (o.posStatus === 'closed' || (!o.posStatus && (o.payment === 'Paid' || ['Served', 'Delivered'].includes(o.status)))) {
    return 'closed';
  }
  return 'active';
}

export function orderTypeKey(o: Order): TypeKey {
  const t = String(o.type || '').toLowerCase();
  if (t.includes('dine')) return 'dinein';
  if (t.includes('deliv')) return 'delivery';
  return 'takeaway';
}

export function orderTypeLabel(o: Order) {
  const k = orderTypeKey(o);
  return k === 'dinein' ? 'Dine In' : k === 'delivery' ? 'Delivery' : 'Takeaway';
}

export const isOrderPaid = (o: Order) => Boolean(o.paid || o.payment === 'Paid');

export function orderTableNo(o: Order): number {
  if (Number.isFinite(Number(o.tableNo)) && Number(o.tableNo) > 0) return Number(o.tableNo);
  const m = String(o.table || '').match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

// ---- Tables: how many Non-AC and AC tables, and the AC charge (Settings → Tables) ----
// Same rules as frontend/pos-app.js. Saved in the shared state as data.tableSetup, so the app and website match.
// Non-AC tables are numbered first (1..nonAc), then AC tables (nonAc+1..nonAc+ac).
export type TableSetup = { nonAc: number; ac: number; acChargeType: 'percent' | 'amount'; acChargeValue: number };
export const DEFAULT_TABLE_SETUP: TableSetup = { nonAc: 4, ac: 6, acChargeType: 'percent', acChargeValue: 0 };
const whole = (v: any, min: number, max: number, d: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
export function cleanTableSetup(s: any): TableSetup {
  const D = DEFAULT_TABLE_SETUP;
  const nonAc = whole(s?.nonAc, 0, 60, D.nonAc);
  let ac = whole(s?.ac, 0, 60, D.ac);
  if (nonAc + ac < 1) ac = 1;
  const acChargeType = s?.acChargeType === 'amount' ? 'amount' : 'percent';
  const raw = Number(s?.acChargeValue);
  const max = acChargeType === 'percent' ? 100 : 100000;
  const acChargeValue = Number.isFinite(raw) ? Math.min(max, Math.max(0, Math.round(raw * 100) / 100)) : 0;
  return { nonAc, ac, acChargeType, acChargeValue };
}
export const tableSetupOf = (data: any) => cleanTableSetup(data?.tableSetup);
export function tablesOf(data: any) {
  const s = tableSetupOf(data);
  const out: { no: number; label: string; area: Area; areaLabel: string }[] = [];
  for (let i = 1; i <= s.nonAc + s.ac; i++) {
    const area: Area = i <= s.nonAc ? 'non-ac' : 'ac';
    out.push({ no: i, label: `Table ${i}`, area, areaLabel: area === 'ac' ? 'AC' : 'Non-AC' });
  }
  return out;
}
export const tableAreaOf = (data: any, tableNo: number): Area => (Number(tableNo) <= tableSetupOf(data).nonAc ? 'non-ac' : 'ac');
export const tableAreaLabel = (data: any, tableNo: number) => (tableAreaOf(data, tableNo) === 'non-ac' ? 'Non-AC' : 'AC');
export const acChargeText = (s: TableSetup) =>
  s.acChargeValue > 0 ? (s.acChargeType === 'percent' ? `${s.acChargeValue}% of the bill` : `₹${s.acChargeValue} per bill`) : 'No extra charge';

// The AC charge is copied onto the order when it is opened at an AC table, so changing the setting later does not
// change bills already running. recalcOrderTotals turns it into a bill line.
function acChargeLine(o: Order, sub: number) {
  const c = o.acCharge;
  const v = Number(c?.value || 0);
  if (!c || !(v > 0) || !(sub > 0)) return null;
  const amount = c.type === 'amount' ? v : Math.round((sub * v) / 100);
  return { label: c.type === 'amount' ? 'AC charge' : `AC charge (${v}%)`, amount, kind: 'ac' };
}

// AC and non-AC tables pay the same price (separate AC prices were removed).
export function variantPrices(variant: Variant, _area?: Area) {
  return { half: variant.half, full: variant.full, price: variant.price };
}

export const lineQty = (l: Line) => Number(l.quantity ?? l.qty ?? 1);
export const lineTotal = (l: Line) => Number(l.price || 0) * lineQty(l);
export const orderItemCount = (lines?: Line[]) => (lines || []).reduce((s, l) => s + lineQty(l), 0);
export const orderSubtotal = (lines?: Line[]) => (lines || []).reduce((s, l) => s + lineTotal(l), 0);

export function lineDisplayName(l: Line): string {
  if (l.billName) return l.billName;
  let variant = l.variantLabel || '';
  if (variant === 'Chicken') variant = 'Ch.';
  if (variant && !String(l.name || '').toLowerCase().includes(String(l.variantLabel || '').toLowerCase())) {
    return `${variant} ${l.name}`;
  }
  return l.name || 'Item';
}

export function lineSubLabel(l: Line): string {
  const parts: string[] = [];
  if (l.variantLabel) parts.push(l.variantLabel);
  if (l.styleLabel) parts.push(l.styleLabel);
  if (l.sizeLabel) parts.push(l.sizeLabel);
  else if (l.size && l.size !== 'regular') parts.push(l.size[0].toUpperCase() + l.size.slice(1));
  if (Array.isArray(l.addOns) && l.addOns.length) parts.push(`+ ${l.addOns.map((x: any) => x.name).join(', ')}`);
  parts.push(`${money(l.price)} each`);
  return parts.join(' · ');
}

export const orderLinesSummary = (o: Order) => (o.items || []).map((l: Line) => lineDisplayName(l)).join(', ') || 'No items';

export function formatClock(ts?: any) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function formatElapsed(ts?: any) {
  if (!ts) return 'just now';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin} min`;
  const hrs = Math.floor(diffMin / 60);
  const rem = diffMin % 60;
  return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function isSameDay(ts: any, ref = new Date()) {
  if (!ts) return false;
  const d = new Date(ts);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
}

export function recalcOrderTotals(o: Order) {
  const sub = orderSubtotal(o.items);
  const others = Array.isArray(o.extraCharges) ? o.extraCharges.filter((c: any) => c?.kind !== 'ac') : [];
  const ac = acChargeLine(o, sub);
  if (ac || Array.isArray(o.extraCharges)) o.extraCharges = ac ? [...others, ac] : others;
  const extras = (o.extraCharges || []).reduce((s: number, c: any) => s + Number(c.amount || 0), 0);
  o.subtotal = sub;
  o.discount = 0;
  o.discountType = 'amount';
  o.taxRate = 0;
  o.taxAmount = 0;
  o.total = sub + extras;
  o.amountPaid = isOrderPaid(o) ? o.total : 0;
}

export function mergeCartLine(lines: Line[], newLine: Line) {
  const existing = lines.find(
    (l) =>
      l.menuItemId === newLine.menuItemId &&
      String(l.variant || '') === String(newLine.variant || '') &&
      String(l.size || '') === String(newLine.size || '') &&
      String(l.style || '') === String(newLine.style || '') &&
      (l.addOns || []).map((x: any) => x.id).sort().join(',') === (newLine.addOns || []).map((x: any) => x.id).sort().join(',')
  );
  if (existing) {
    const next = Math.min(99, lineQty(existing) + lineQty(newLine));
    existing.quantity = next;
    existing.qty = next;
  } else {
    lines.push({ ...newLine });
  }
}

// ---- helpers that read the shared state object ({ orders, menu, nextOrderNo, ... }) ----

export function getOrders(data: any): Order[] {
  const orders: Order[] = Array.isArray(data?.orders) ? data.orders : [];
  for (const o of orders) {
    // unpaidClosed: handed over but the money is still due (listed under Not paid on Home)
    // paidOpen: marked paid (P) but not handed over yet, so it stays in the active orders
    if (!isOrderPaid(o) && o.posStatus === 'closed' && !o.unpaidClosed) o.posStatus = 'active';
    if (isOrderPaid(o) && o.posStatus === 'active' && !o.paidOpen) o.posStatus = 'closed';
  }
  return orders;
}

export const getMenu = (data: any) => (Array.isArray(data?.menu) ? data.menu : []).filter((m: any) => m.available !== false);

export function nextOrderNumber(data: any) {
  const maxNo = getOrders(data).reduce((m, o) => Math.max(m, orderNoOf(o)), 0);
  return Math.max(Number(data?.nextOrderNo) || 1, maxNo + 1);
}

export function findOrderByNo(data: any, no: number | string) {
  return getOrders(data).find((o) => orderNoOf(o) === Number(no)) || null;
}

// The same order inside another copy of the data (screens hold on to objects from an older copy).
export function sameOrder(data: any, o: any) {
  if (!o) return null;
  const orders = getOrders(data);
  return (o.id != null && orders.find((x) => x.id === o.id)) || findOrderByNo(data, orderNoOf(o));
}

export function activeOrdersOfType(data: any, typeKey: TypeKey) {
  return getOrders(data)
    .filter((o) => orderStatusOf(o) === 'active' && orderTypeKey(o) === typeKey)
    .sort((a, b) => +new Date(a.createdAt || a.time) - +new Date(b.createdAt || b.time));
}

export function tableOrders(data: any, tableNo: number | string) {
  return getOrders(data)
    .filter((o) => orderStatusOf(o) === 'active' && orderTypeKey(o) === 'dinein' && orderTableNo(o) === Number(tableNo))
    .sort((a, b) => (Number(a.seat) || 1) - (Number(b.seat) || 1));
}

export function freeSeat(data: any, tableNo: number | string): number | null {
  const used = new Set(tableOrders(data, tableNo).map((o) => Number(o.seat) || 1));
  for (let s = 1; s <= MAX_ORDERS_PER_TABLE; s++) if (!used.has(s)) return s;
  return null;
}

export function busyTablesCount(data: any, area: Area | null = null) {
  const all = tablesOf(data);
  const tables = area ? all.filter((t) => t.area === area) : all;
  return tables.filter((t) => tableOrders(data, t.no).length > 0).length;
}

export function closedTodayOrders(data: any) {
  return getOrders(data)
    .filter((o) => orderStatusOf(o) !== 'active' && isSameDay(o.closedAt || o.createdAt || o.time))
    .sort((a, b) => +new Date(b.closedAt || b.createdAt || b.time) - +new Date(a.closedAt || a.createdAt || a.time));
}

// The Not paid list, newest first (any day):
//   unpaidClosed: handed over / delivered / dine-in bill closed without payment
//   payLater: takeaway / delivery marked "Not paid" at checkout, still waiting to be handed over
export function notPaidOrders(data: any) {
  return getOrders(data)
    .filter((o) => {
      if (isOrderPaid(o)) return false;
      const st = orderStatusOf(o);
      return (o.unpaidClosed && st === 'closed') || (o.payLater && st === 'active');
    })
    .sort((a, b) => +new Date(b.closedAt || b.createdAt || b.time) - +new Date(a.closedAt || a.createdAt || a.time));
}

// The Waiting list: takeaway / delivery orders the customer has not received yet, paid or not. Oldest first.
export function waitingOrders(data: any) {
  return getOrders(data)
    .filter((o) => orderStatusOf(o) === 'active' && orderTypeKey(o) !== 'dinein')
    .sort((a, b) => +new Date(a.createdAt || a.time) - +new Date(b.createdAt || b.time));
}

// Drop the "paid but open" / "closed but unpaid" / "pay later" markers once an order's state is set for good.
export function clearPayFlags(o: Order) {
  delete o.paidOpen;
  delete o.unpaidClosed;
  delete o.payLater;
}

export function returningCustomerFor(data: any, phone: string) {
  const key = phoneKey(phone);
  if (key.length < 10) return null;
  const matches = getOrders(data)
    .filter((o) => orderTypeKey(o) === 'delivery' && phoneKey(o.customerPhone) === key)
    .sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0));
  if (!matches.length) return null;
  const latest = matches[0];
  return { name: latest.customer || '', phone: latest.customerPhone || phone, address: latest.address || '' };
}

// Mutates data.nextOrderNo, like the website does when it builds an order.
export function buildOrderObject(
  data: any,
  p: { typeKey: TypeKey; tableNo?: number; seat?: number; items: Line[]; customer?: { name?: string; phone?: string; address?: string }; paymentMethod?: string }
): Order {
  const no = nextOrderNumber(data);
  data.nextOrderNo = no + 1;
  const sub = orderSubtotal(p.items);
  const type = p.typeKey === 'dinein' ? 'Dine-in' : p.typeKey === 'delivery' ? 'Delivery' : 'Takeaway';
  const dine = p.typeKey === 'dinein';
  const deliv = p.typeKey === 'delivery';
  const setup = tableSetupOf(data);
  const acCharge =
    dine && tableAreaOf(data, Number(p.tableNo)) === 'ac' && setup.acChargeValue > 0 ? { type: setup.acChargeType, value: setup.acChargeValue } : null;
  const o: Order = {
    id: `#${no}`,
    no,
    type,
    status: 'Received',
    posStatus: 'active',
    paid: false,
    payment: 'Pending',
    paymentMethod: p.paymentMethod || 'Cash',
    amountPaid: 0,
    table: dine ? `Table ${p.tableNo}` : '',
    tableNo: dine ? Number(p.tableNo) : null,
    seat: dine ? Number(p.seat) : null,
    customer: deliv ? String(p.customer?.name || '').trim() : '',
    customerPhone: deliv ? String(p.customer?.phone || '').trim() : '',
    address: deliv ? String(p.customer?.address || '').trim() : '',
    items: p.items.map((x) => ({ ...x })),
    subtotal: sub,
    discount: 0,
    discountType: 'amount',
    taxRate: 0,
    taxAmount: 0,
    costOfGoods: 0,
    recipeCostComplete: false,
    total: sub,
    createdAt: new Date().toISOString(),
    closedAt: null,
    ...(acCharge ? { acCharge } : {}),
  };
  recalcOrderTotals(o);
  return o;
}
