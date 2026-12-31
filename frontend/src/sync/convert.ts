import {
  CATEGORIES,
  DEFAULT_VARIANT_LABELS,
  MENU,
  MENU_REVISION,
  RESTAURANT,
  plainName,
  variantLabel,
  variantsOf,
  type CategoryId,
  type ListPrices,
  type MenuItem,
  type OrderKind,
  type Price,
  type RestaurantDetails,
  type SizeKey,
  type StyleKey,
  type VariantKey,
} from '../data/menu';
import { DEFAULT_AC_CHARGE, DEFAULT_TABLE_SETUP, MAX_TABLES_PER_AREA, type AcCharge, type TableSetup } from '../data/tables';
import type { CashEntry } from '../store/cashStore';
import type { CartLine, Customer, NewLine, Order, OrderStatus, OrderType } from '../store/orderStore';
import type {
  Charge,
  PosData,
  Profile,
  ServerBillSettings,
  ServerCashMove,
  ServerDish,
  ServerExpense,
  ServerLine,
  ServerOrder,
  ServerTableSetup,
  ServerVariant,
} from './types';
import { LEGACY_POS_MENU_IDS } from '../data/legacyMenuIds';

/* ------------------------------------------------------------------
 * Between the saved data (`types.ts`) and the shapes the screens use.
 * ------------------------------------------------------------------ */

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const text = (v: unknown): string => (v == null ? '' : String(v));
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Converts each saved object once. They are replaced when they change, so an unchanged one keeps its result. */
function memo<S extends object, T>(convert: (s: S) => T): (s: S) => T {
  const cache = new WeakMap<S, T>();
  return (s) => {
    let out = cache.get(s);
    if (out === undefined) {
      out = convert(s);
      cache.set(s, out);
    }
    return out;
  };
}

/* ---------------- menu ---------------- */

const toVariant = (key: unknown): VariantKey => {
  const k = text(key).toLowerCase();
  if (k === 'chicken' || k === 'nonveg' || k === 'non-veg') return 'nonveg';
  return k === 'veg' || k === 'egg' ? k : 'regular';
};
const fromVariant = (v: VariantKey): string => (v === 'nonveg' ? 'chicken' : v);

const DIET: Record<VariantKey, string> = { veg: 'Veg', egg: 'Egg', nonveg: 'Non-Veg', regular: 'Veg' };

const toCategory = (name: unknown): CategoryId => {
  const label = text(name).trim() || 'Dishes';
  return CATEGORIES.find((c) => c.label.toLowerCase() === label.toLowerCase())?.id ?? label;
};
const fromCategory = (id: CategoryId): string => CATEGORIES.find((c) => c.id === id)?.label ?? id;

const CHANNEL: Record<OrderKind, string> = { dinein: 'Dine-in', takeaway: 'Takeaway', delivery: 'Delivery' };
const KINDS = Object.keys(CHANNEL) as OrderKind[];

/** Very old dishes have no types, only a price: they become a dish with one type. */
function serverVariants(d: ServerDish): ServerVariant[] {
  if (Array.isArray(d.variants) && d.variants.length > 0) return d.variants;
  const diet = d.diet === 'Veg' || d.diet === 'Egg' ? d.diet : 'Non-Veg';
  return [
    {
      key: diet === 'Veg' ? 'veg' : diet === 'Egg' ? 'egg' : 'chicken',
      diet,
      half: d.prices?.half ?? null,
      full: d.prices?.full ?? null,
      price: d.prices ? null : num(d.price),
    },
  ];
}

const price = (full: unknown, half: unknown): Price => {
  if (full == null) return { full: num(half) };
  return half == null ? { full: num(full) } : { full: num(full), half: num(half) };
};

/** A dish without its own AC price costs the same at an AC table. */
const toPrices = (v: ServerVariant): ListPrices => ({
  std: price(v.full ?? v.price, v.half),
  ac: price(v.acFull ?? v.acPrice ?? v.full ?? v.price, v.half == null ? null : (v.acHalf ?? v.half)),
});

export const toItem = memo((d: ServerDish): MenuItem => {
  const variants = serverVariants(d);
  const prices: MenuItem['prices'] = {};
  const labels: NonNullable<MenuItem['labels']> = {};
  for (const v of variants) {
    const key = toVariant(v.key);
    prices[key] = toPrices(v);
    if (key !== 'regular' && v.label && v.label !== DEFAULT_VARIANT_LABELS[key]) labels[key] = v.label;
  }
  const sizeLabels: NonNullable<MenuItem['sizeLabels']> = {};
  for (const v of variants) {
    if (v.halfLabel) sizeLabels.half = v.halfLabel;
    if (v.fullLabel) sizeLabels.full = v.fullLabel;
  }
  const soldFor = Array.isArray(d.channels) ? KINDS.filter((k) => d.channels!.includes(CHANNEL[k])) : [];
  const item: MenuItem = { id: text(d.id), name: text(d.name), category: toCategory(d.category), prices };
  if (d.description) item.description = text(d.description);
  if (Array.isArray(d.addOns) && d.addOns.length) item.addOns = d.addOns;
  if (sizeLabels.half || sizeLabels.full) item.sizeLabels = sizeLabels;
  if (Object.keys(labels).length > 0) item.labels = labels;
  if (d.styles) item.styles = true;
  if (d.priceTitle) item.priceTitle = true;
  const oldDish = !Array.isArray(d.variants) || d.variants.length === 0;
  if ((d.hideVariantSelector || oldDish) && prices.regular == null) item.hideType = true;
  if (d.available === false) item.soldOut = true;
  if (d.favorite) item.favorite = true;
  if (d.shortCode) item.shortCode = text(d.shortCode);
  if (soldFor.length > 0 && soldFor.length < KINDS.length) item.soldFor = soldFor;
  if (d.billName) item.billName = text(d.billName);
  else if (d.priceTitle) item.billName = plainName(item);
  if (d.image) item.image = { uri: text(d.image) };
  return item;
});

/** One size only, e.g. spring rolls: saved as one price, not as a full plate. */
const isSized = (p: ListPrices) => p.std.half != null || p.ac.half != null;

/** The dish to save. `old` keeps the fields this app does not show (recipe, stock unit, tax…). */
export function fromItem(item: MenuItem, old?: ServerDish): ServerDish {
  const keys = variantsOf(item);
  const oldVariants = new Map(old?.variants?.map((v) => [toVariant(v.key), v]));
  const variants = keys.map((v): ServerVariant => {
    const { std, ac } = item.prices[v]!;
    const sized = isSized(item.prices[v]!);
    return {
      ...oldVariants.get(v),
      key: fromVariant(v),
      label: v === 'regular' ? '' : variantLabel(item, v),
      diet: DIET[v],
      half: std.half ?? null,
      full: sized ? std.full : null,
      price: sized ? null : std.full,
      halfLabel: item.sizeLabels?.half,
      fullLabel: item.sizeLabels?.full,
      acHalf: ac.half ?? null,
      acFull: sized ? ac.full : null,
      acPrice: sized ? null : ac.full,
    };
  });
  const lowest = (list: 'std' | 'ac') => Math.min(...keys.map((v) => item.prices[v]![list].half ?? item.prices[v]![list].full));
  const only = variants.length === 1 && variants[0].full != null ? variants[0] : null;
  const photo = item.image as { uri?: string } | undefined;
  const dish: ServerDish = {
    ...old,
    id: item.id,
    name: item.name,
    category: fromCategory(item.category),
    description: item.description ?? old?.description,
    addOns: item.addOns ?? old?.addOns,
    diet: keys.every((v) => DIET[v] === 'Veg') ? 'Veg' : 'Non-Veg',
    price: lowest('std'),
    acPrice: lowest('ac'),
    prices: only ? { half: only.half, full: only.full } : null,
    variants,
    available: !item.soldOut,
    styles: item.styles || undefined,
    hideVariantSelector: item.hideType || item.priceTitle || keys.every((v) => v === 'regular') || undefined,
    priceTitle: item.priceTitle || undefined,
    favorite: item.favorite || undefined,
    shortCode: item.shortCode || undefined,
    channels: item.soldFor?.map((k) => CHANNEL[k]),
    image: photo?.uri,
    menuRev: MENU_REVISION,
  };
  // Left out instead of saved as "undefined", so an unchanged dish stays exactly the same.
  for (const k of Object.keys(dish)) if (dish[k] === undefined) delete dish[k];
  return dish;
}

/** Price-only dishes carry the price in their saved name, so a report or an old bill can tell them apart. */
const savedName = (m: MenuItem): MenuItem =>
  m.priceTitle ? { ...m, name: `${m.name} (₹${m.prices.regular?.std.full ?? 0})` } : m;

/** Website menu (`data/menu.ts`), used when a new restaurant starts or upgrades its catalog. */
export const websiteMenu = (): ServerDish[] => MENU.map((m) => fromItem(savedName(m)));

const matchKey = (d: ServerDish) => {
  const category = toCategory(d.category);
  const canonicalCategory = category === 'combo-offers' ? 'combos' : category;
  return `${canonicalCategory}|${d.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
};

export const isLegacySeedDish = (d: ServerDish): boolean =>
  LEGACY_POS_MENU_IDS.has(String(d.id)) || /^(?:AF|CP|HG)\d+$/i.test(String(d.id));

export interface WebsiteMenuPlan {
  menu: ServerDish[];
  /** Same dish, new prices or types. */
  changed: number;
  added: number;
  /** On the saved menu but not on the printed one: left as they are. */
  kept: number;
  removed: number;
}

/**
 * Brings the saved menu to the website catalog. Matching dishes keep their IDs, photos, stars, codes and availability;
 * obsolete built-in dishes are removed, and custom dishes stay.
 */
export function planWebsiteMenu(menu: ServerDish[]): WebsiteMenuPlan {
  const dishes = websiteMenu();
  const printedById = new Map(dishes.map((d) => [d.id, d]));
  const printed = new Map(dishes.map((d) => [matchKey(d), d]));
  let changed = 0;
  let kept = 0;
  let removed = 0;
  const next = menu.flatMap((old) => {
    const key = matchKey(old);
    const fresh = printedById.get(String(old.id)) ?? printed.get(key);
    if (!fresh) {
      if (isLegacySeedDish(old)) {
        removed++;
        return [];
      }
      kept++;
      return [old];
    }
    printedById.delete(fresh.id);
    printed.delete(matchKey(fresh));
    const was = toItem(old);
    const target = toItem(fresh);
    const same = JSON.stringify([was.name, was.category, was.description, was.prices, was.labels, was.sizeLabels, was.addOns, !!was.styles]) ===
      JSON.stringify([target.name, target.category, target.description, target.prices, target.labels, target.sizeLabels, target.addOns, !!target.styles]);
    if (!same || old.menuRev !== MENU_REVISION) changed++;
    return [fromItem({
      ...was,
      name: target.name,
      category: target.category,
      description: target.description,
      addOns: target.addOns,
      prices: target.prices,
      labels: target.labels,
      sizeLabels: target.sizeLabels,
      styles: target.styles,
      hideType: target.hideType,
      image: was.image ?? target.image,
      favorite: was.favorite ?? target.favorite,
      soldOut: was.soldOut ?? target.soldOut,
    }, old)];
  });
  const missing = dishes.filter((d) => printedById.has(d.id));
  return { menu: [...next, ...missing], changed, added: missing.length, kept, removed };
}

/* ---------------- orders ---------------- */

export const orderNoOf = (o: ServerOrder): number => num(o.no) || num(/\d+/.exec(text(o.id))?.[0]);

const toType = (type: unknown): OrderType => {
  const t = text(type).toLowerCase();
  if (t.includes('dine')) return 'dinein';
  return t.includes('deliv') ? 'delivery' : 'takeaway';
};

const isPaid = (o: ServerOrder) => Boolean(o.paid) || o.payment === 'Paid';

function toStatus(o: ServerOrder): OrderStatus {
  if (o.posStatus === 'cancelled' || o.status === 'Cancelled') return 'cancelled';
  const paid = isPaid(o);
  // Orders from before `posStatus`: paid or served means finished.
  if (!o.posStatus) return paid || o.status === 'Served' || o.status === 'Delivered' ? 'closed' : 'active';
  if (o.posStatus === 'closed') return paid || o.unpaidClosed ? 'closed' : 'active';
  return paid && !o.paidOpen ? 'closed' : 'active';
}

const toTime = (v: unknown): number | undefined => {
  const t = v ? new Date(v as string | number).getTime() : NaN;
  return Number.isFinite(t) ? t : undefined;
};

const qtyOf = (l: ServerLine) => num(l.quantity ?? l.qty ?? 1);

/** Same dish, type, size, style and extras: one line with a higher quantity. */
export const serverLineKey = (l: Pick<ServerLine, 'menuItemId' | 'variant' | 'size' | 'style' | 'name' | 'addOns'>) =>
  `${l.menuItemId ?? l.name}|${toVariant(l.variant)}|${l.size === 'half' ? 'half' : 'full'}${l.style ? `|${l.style}` : ''}|${(l.addOns ?? []).map((x) => x.id).sort().join(',')}`;

function toLine(l: ServerLine, key: string): CartLine {
  const name = text(l.name) || 'Item';
  const style = text(l.styleLabel);
  let bill = text(l.billName) || name;
  if (style && bill.endsWith(` ${style}`)) bill = bill.slice(0, -style.length - 1);
  const size: SizeKey = l.size === 'half' ? 'half' : 'full';
  const sized = l.size === 'half' || l.size === 'full';
  return {
    key,
    itemId: text(l.menuItemId),
    name,
    billName: bill,
    variant: toVariant(l.variant),
    variantLabel: text(l.variantLabel),
    size,
    sizeLabel: text(l.sizeLabel) || (sized ? (size === 'half' ? 'Half' : 'Full') : ''),
    ...(style ? { style: text(l.style) as StyleKey, styleLabel: style } : null),
    ...(Array.isArray(l.addOns) && l.addOns.length ? { addOns: l.addOns } : null),
    unitPrice: num(l.price),
    qty: qtyOf(l),
  };
}

function toLines(items: ServerLine[]): CartLine[] {
  const seen = new Set<string>();
  return items.map((l, i) => {
    let key = serverLineKey(l);
    if (seen.has(key)) key = `${key}#${i}`;
    seen.add(key);
    return toLine(l, key);
  });
}

export const toOrder = memo((o: ServerOrder): Order => {
  const type = toType(o.type);
  const status = toStatus(o);
  const paid = isPaid(o);
  const createdAt = toTime(o.createdAt ?? o.time) ?? 0;
  const total = num(o.total);
  const charges = (o.extraCharges ?? []).filter((c) => num(c.amount) > 0).map((c) => ({ label: text(c.label) || 'Extra', amount: num(c.amount) }));
  if (num(o.taxAmount) > 0) charges.push({ label: `Tax${num(o.taxRate) ? ` (${num(o.taxRate)}%)` : ''}`, amount: num(o.taxAmount) });
  const lines = toLines(Array.isArray(o.items) ? o.items : []);
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const discount = round2(subtotal + charges.reduce((s, c) => s + c.amount, 0) - total);
  const phone = text(o.customerPhone);
  return {
    no: orderNoOf(o),
    type,
    lines,
    subtotal,
    charges,
    discount: discount > 0.01 ? discount : 0,
    total,
    createdAt,
    status,
    paid,
    method: text(o.paymentMethod) || 'Cash',
    parts: (o.paymentParts ?? []).map((p) => ({ method: text(p.method) || 'Cash', amount: num(p.amount) })),
    amountPaid: paid ? num(o.amountPaid) || (o.discountType === 'complimentary' ? 0 : total) : num(o.amountPaid),
    payLater: !paid && Boolean(o.payLater),
    ...(status === 'active' ? null : { closedAt: toTime(o.closedAt) ?? createdAt }),
    ...(type === 'dinein' ? { table: num(o.tableNo) || num(/\d+/.exec(text(o.table))?.[0]), seat: num(o.seat) || 1 } : null),
    ...(phone || o.address ? { customer: { name: text(o.customer), phone, address: text(o.address) } } : null),
  };
});

/** The line to save. The name and tax mark come from the saved dish, as the server checks them. */
export function fromLine(line: NewLine, qty: number, dish?: ServerDish): ServerLine {
  const v = dish && serverVariants(dish).find((x) => toVariant(x.key) === line.variant);
  const oneSize = v ? v.half == null && v.full == null : !line.sizeLabel;
  return {
    menuItemId: line.itemId,
    name: dish?.name ?? line.name,
    billName: line.styleLabel ? `${line.billName} ${line.styleLabel}` : line.billName,
    variant: v?.key ?? fromVariant(line.variant),
    variantLabel: line.variantLabel,
    diet: DIET[line.variant],
    size: oneSize ? 'regular' : line.size,
    sizeLabel: oneSize ? '' : line.sizeLabel || (line.size === 'half' ? 'Half' : 'Full'),
    style: line.style ?? '',
    styleLabel: line.styleLabel ?? '',
    ...(line.addOns?.length ? { addOns: line.addOns } : null),
    price: line.unitPrice,
    quantity: qty,
    qty,
    taxExempt: Boolean(dish?.taxExempt),
  };
}

export const withQty = (l: ServerLine, qty: number): ServerLine => ({ ...l, quantity: qty, qty });
export { qtyOf };

const acLine = (charge: ServerOrder['acCharge'], subtotal: number): Charge | null => {
  const value = num(charge?.value);
  if (!charge || value <= 0 || subtotal <= 0) return null;
  return charge.type === 'amount'
    ? { label: 'AC charge', amount: value, kind: 'ac' }
    : { label: `AC charge (${value}%)`, amount: Math.round((subtotal * value) / 100), kind: 'ac' };
};

/** Puts the dishes on the order and works its totals out again. */
export function withItems(o: ServerOrder, items: ServerLine[]): ServerOrder {
  const subtotal = items.reduce((s, l) => s + num(l.price) * qtyOf(l), 0);
  const ac = acLine(o.acCharge, subtotal);
  const others = (o.extraCharges ?? []).filter((c) => c.kind !== 'ac');
  const total = subtotal + [...others, ...(ac ? [ac] : [])].reduce((s, c) => s + num(c.amount), 0);
  const next: ServerOrder = {
    ...o,
    items,
    subtotal,
    discount: 0,
    discountType: 'amount',
    taxRate: 0,
    taxAmount: 0,
    total,
    amountPaid: isPaid(o) ? total : 0,
  };
  if (ac || o.extraCharges) next.extraCharges = ac ? [...others, ac] : others;
  return next;
}

export const nextNo = (data: PosData) => Math.max(num(data.nextOrderNo) || 1, data.orders.reduce((n, o) => Math.max(n, orderNoOf(o)), 0) + 1);

export function newOrder(input: {
  no: number;
  uid: string;
  type: OrderType;
  items: ServerLine[];
  table?: number;
  seat?: number;
  customer?: Customer | null;
  acCharge?: AcCharge | null;
  /** Delivery and packaging charges (`print/printSettings.ts`, chargeLines). */
  extraCharges?: Charge[];
}): ServerOrder {
  const { no, uid, type, items, table, seat, customer, acCharge, extraCharges } = input;
  const dine = type === 'dinein';
  return withItems(
    {
      id: `#${no}`,
      no,
      uid,
      type: CHANNEL[type],
      status: 'Received',
      posStatus: 'active',
      paid: false,
      payment: 'Pending',
      paymentMethod: 'Cash',
      amountPaid: 0,
      table: dine ? `Table ${table}` : '',
      tableNo: dine ? (table ?? null) : null,
      seat: dine ? (seat ?? 1) : null,
      customer: customer?.name.trim() ?? '',
      customerPhone: customer?.phone.trim() ?? '',
      address: customer?.address.trim() ?? '',
      items: [],
      costOfGoods: 0,
      recipeCostComplete: false,
      createdAt: new Date().toISOString(),
      closedAt: null,
      ...(acCharge && acCharge.value > 0 ? { acCharge } : null),
      ...(extraCharges?.length ? { extraCharges } : null),
    },
    items,
  );
}

/** `paidOpen`, `unpaidClosed` and `payLater` only describe the moment before: cleared whenever the state is set anew. */
function withoutFlags(o: ServerOrder): ServerOrder {
  const next = { ...o };
  delete next.paidOpen;
  delete next.unpaidClosed;
  delete next.payLater;
  return next;
}

const methodOf = (parts: { method: string }[]) => {
  const methods = new Set(parts.map((p) => p.method));
  return methods.size > 1 ? 'Split' : (parts[0]?.method ?? 'Cash');
};

/** Open orders that are paid wait in the active list; finished orders that are not paid wait in Not paid. */
function withFlags(o: ServerOrder, status: OrderStatus, payLater = false): ServerOrder {
  const next = withoutFlags(o);
  const paid = isPaid(o);
  next.posStatus = status;
  if (status === 'active') {
    next.closedAt = null;
    if (paid) next.paidOpen = true;
    else if (payLater) next.payLater = true;
  } else {
    next.closedAt = o.closedAt || new Date().toISOString();
    next.status = status === 'cancelled' ? 'Cancelled' : toType(o.type) === 'delivery' ? 'Delivered' : 'Served';
    if (status === 'closed' && !paid) next.unpaidClosed = true;
  }
  return next;
}

/** Takes the whole bill, or what is left of it. */
export function setPaid(o: ServerOrder, method: string): ServerOrder {
  const before = num(o.amountPaid);
  const total = num(o.total);
  const parts = o.paymentParts ?? [];
  const next: ServerOrder = { ...o, paid: true, payment: 'Paid', paymentMethod: method, amountPaid: total };
  if (parts.length > 0 && before < total) {
    next.paymentParts = [...parts, { amount: round2(total - before), method, change: 0, createdAt: new Date().toISOString() }];
    next.paymentMethod = methodOf(next.paymentParts);
  }
  return withFlags(next, toStatus(o));
}

export function setUnpaid(o: ServerOrder, payLater = true): ServerOrder {
  const status = toStatus(o);
  const next: ServerOrder = { ...o, paid: false, payment: 'Pending', amountPaid: 0 };
  delete next.paymentParts;
  delete next.change;
  return withFlags(next, status, payLater);
}

export const close = (o: ServerOrder): ServerOrder => withFlags(o, 'closed');
export const cancel = (o: ServerOrder): ServerOrder => withFlags({ ...o, closedAt: new Date().toISOString() }, 'cancelled');

/** Back to an open order. Dine-in is billed again at the end; a parcel keeps its payment. */
export function reopen(o: ServerOrder, seat?: number): ServerOrder {
  const base: ServerOrder = { ...o, reopenedFrom: toStatus(o), status: 'Received' };
  if (toType(o.type) === 'dinein') {
    base.seat = seat ?? o.seat;
    return withFlags({ ...setUnpaid(base), status: 'Received' }, 'active');
  }
  return withFlags(base, 'active', !isPaid(o));
}

export interface Tender {
  method: string;
  amount: number;
}

/** Records money received, in full or in part. Cash given beyond the bill is returned as change. */
export function addPayment(o: ServerOrder, tenders: Tender[]): ServerOrder {
  const total = num(o.total);
  let left = Math.max(0, total - num(o.amountPaid));
  let change = 0;
  // Cash last: only cash can be more than what is due.
  const sorted = tenders.filter((t) => t.amount > 0).sort((a, b) => Number(a.method === 'Cash') - Number(b.method === 'Cash'));
  const parts = [...(o.paymentParts ?? [])];
  for (const t of sorted) {
    const applied = round2(Math.min(t.amount, left));
    const back = t.method === 'Cash' ? round2(t.amount - applied) : 0;
    left = round2(left - applied);
    change += back;
    if (applied > 0) parts.push({ amount: applied, method: t.method, change: back, createdAt: new Date().toISOString() });
  }
  const paid = left <= 0.01;
  const next: ServerOrder = {
    ...o,
    paymentParts: parts,
    amountPaid: paid ? total : round2(total - left),
    payment: paid ? 'Paid' : 'Partial',
    paid,
    change,
    paymentMethod: methodOf(parts),
  };
  // A dine-in bill paid in full is finished. A parcel still has to be handed over.
  const status = toStatus(o);
  return withFlags(next, paid && status === 'active' && toType(o.type) === 'dinein' ? 'closed' : status, true);
}

/** The amounts stay, only how they were paid changes. */
export function setMethods(o: ServerOrder, methods: string[]): ServerOrder {
  if (!o.paymentParts?.length) return { ...o, paymentMethod: methods[0] };
  const parts = o.paymentParts.map((p, i) => ({ ...p, method: methods[i] ?? p.method }));
  return { ...o, paymentParts: parts, paymentMethod: methodOf(parts) };
}

/* ---------------- money in and out ---------------- */

export const toMove = memo((m: ServerCashMove): CashEntry => ({
  id: text(m.id),
  kind: m.kind === 'withdrawal' ? 'out' : 'in',
  amount: num(m.amount),
  note: text(m.note),
  method: 'Cash',
  at: toTime(m.createdAt) ?? toTime(m.date) ?? 0,
}));

export const toExpense = memo((e: ServerExpense): CashEntry => ({
  id: text(e.id),
  kind: 'expense',
  amount: num(e.amount),
  note: text(e.description || e.note || e.category),
  method: text(e.paymentMethod) || 'Cash',
  at: toTime(e.createdAt) ?? toTime(e.date) ?? 0,
}));

/* ---------------- settings ---------------- */

const tables = (v: unknown, start: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && v != null ? Math.min(MAX_TABLES_PER_AREA, Math.max(0, n)) : start;
};

export const toTableSetup = memo((s: ServerTableSetup): TableSetup => {
  const nonac = tables(s.nonAc, DEFAULT_TABLE_SETUP.nonac);
  const ac = tables(s.ac, DEFAULT_TABLE_SETUP.ac);
  return { nonac, ac: nonac + ac < 1 ? 1 : ac };
});

export const toAcCharge = memo((s: ServerTableSetup): AcCharge => {
  const type = s.acChargeType === 'amount' ? 'amount' : 'percent';
  const value = round2(Math.max(0, num(s.acChargeValue)));
  return value > 0 ? { type, value: type === 'percent' ? Math.min(100, value) : value } : { ...DEFAULT_AC_CHARGE, type };
});

export const fromTableSetup = (t: TableSetup, c: AcCharge): ServerTableSetup => ({
  nonAc: t.nonac,
  ac: t.ac,
  acChargeType: c.type,
  acChargeValue: c.value,
});

/** "GST Invoice" was a placeholder in the first version, and "GST No:" is printed by the bill itself. */
const gstOf = (v: unknown) => {
  const s = text(v).trim();
  return /^gst invoice$/i.test(s) ? '' : s.replace(/^gst\s*(no|number|in)?\s*[:.-]?\s*/i, '');
};

const orStart = (v: unknown, start: string) => (v == null ? start : text(v).trim());

export const toRestaurant = (b: ServerBillSettings, profile: Profile): RestaurantDetails => {
  const name = text(profile.name).trim() || 'Restaurant';
  return {
    name: orStart(b.shopName, name) || name,
    subtitle: orStart(b.shopSub, name === RESTAURANT.name ? RESTAURANT.subtitle : ''),
    addressLine: orStart(b.addressLine, text(profile.address)),
    phone: orStart(b.phone, text(profile.phone)),
    gstNo: gstOf(b.billSubtitle ?? profile.gstin),
    thankYou: orStart(b.footer, RESTAURANT.thankYou),
    billTitle: orStart(b.billTitle, RESTAURANT.billTitle),
  };
};

export const fromRestaurant = (r: RestaurantDetails, old?: ServerBillSettings): ServerBillSettings => ({
  ...old,
  shopName: r.name,
  shopSub: r.subtitle,
  addressLine: r.addressLine,
  phone: r.phone,
  billSubtitle: r.gstNo,
  footer: r.thankYou,
  billTitle: r.billTitle,
});

