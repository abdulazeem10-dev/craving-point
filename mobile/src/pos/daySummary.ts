// Day totals: same rules as backend/lib/dailySummary.js.
// Old finished orders are removed from the server each night (after the backup email) and kept only as one
// small total per day in data.dailySummaries["YYYY-MM-DD"]. data.archivedBefore is the first day that still has
// full orders. Reports read the stored totals for older days and count orders for newer days.

export type Bucket = { orders: number; amount: number };
export type DaySummary = {
  date: string;
  dinein: Bucket;
  takeaway: Bucket;
  delivery: Bucket;
  total: Bucket;
  paid: Bucket;
  notPaid: Bucket;
  cancelled: Bucket;
  payments: Record<string, number>;
  items: Record<string, number>;
};

/** YYYY-MM-DD in the phone's own time zone (the same day the reports use). */
export function localDay(value: any): string {
  const d = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function typeKey(o: any): 'dinein' | 'takeaway' | 'delivery' {
  const t = String(o?.type || '').toLowerCase();
  if (t.includes('dine')) return 'dinein';
  if (t.includes('deliv')) return 'delivery';
  return 'takeaway';
}
const isCancelled = (o: any) => o?.posStatus === 'cancelled' || o?.status === 'Cancelled';
const isSettled = (o: any) =>
  Boolean(o?.paid) || o?.payment === 'Paid' || (Number(o?.total || 0) > 0 && Number(o?.amountPaid || 0) >= Number(o.total) - 0.009);
const blank = (): Bucket => ({ orders: 0, amount: 0 });
const r2 = (n: number) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** One day's totals from that day's orders. */
export function summarize(day: string, orders: any[]): DaySummary {
  const s: DaySummary = {
    date: day, dinein: blank(), takeaway: blank(), delivery: blank(), total: blank(),
    paid: blank(), notPaid: blank(), cancelled: blank(), payments: {}, items: {},
  };
  for (const o of orders) {
    const amount = Number(o.total || 0) || 0;
    if (isCancelled(o)) {
      s.cancelled.orders++;
      s.cancelled.amount += amount;
      continue;
    }
    const k = typeKey(o);
    s[k].orders++;
    s[k].amount += amount;
    s.total.orders++;
    s.total.amount += amount;
    if (isSettled(o)) {
      s.paid.orders++;
      s.paid.amount += amount;
    } else {
      s.notPaid.orders++;
      s.notPaid.amount += Math.max(0, amount - Number(o.amountPaid || 0));
    }
  }
  for (const k of ['dinein', 'takeaway', 'delivery', 'total', 'paid', 'notPaid', 'cancelled'] as const) s[k].amount = r2(s[k].amount);
  return s;
}

/** True when this order's day has been folded into a stored day total. */
export const isArchivedDay = (day: string, archivedBefore?: string) => Boolean(archivedBefore && day && day < archivedBefore);

/** Stored day totals between from and to (inclusive), oldest first. */
export function storedDays(data: any, from: string, to: string): DaySummary[] {
  const all = data?.dailySummaries && typeof data.dailySummaries === 'object' ? data.dailySummaries : {};
  const cut = String(data?.archivedBefore || '');
  return Object.keys(all)
    .filter((d) => d >= from && d <= to && (!cut || d < cut))
    .sort()
    .map((d) => all[d])
    .filter(Boolean);
}

/** Day-by-day rows for a date range: stored totals for old days, counted from orders for newer days. Newest first. */
export function dayRows(data: any, orders: any[], from: string, to: string): DaySummary[] {
  const byDay = new Map<string, any[]>();
  for (const o of orders) {
    const d = localDay(o.createdAt || o.time);
    if (!d || d < from || d > to) continue;
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d)!.push(o);
  }
  const rows = [...byDay.entries()].map(([d, list]) => summarize(d, list));
  return [...storedDays(data, from, to), ...rows].sort((a, b) => (a.date < b.date ? 1 : -1));
}
