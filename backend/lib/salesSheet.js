'use strict';
/**
 * The sales sheet in the restaurant's own Google Drive: one row per day, newest first. It is uploaded as CSV and
 * Google converts it to a Google Sheet, so it needs no extra Google permission beyond the Drive backup's.
 */

const dailySummary = require('./dailySummary');

const COLUMNS = ['Date', 'Bills', 'Dine In', 'Takeaway', 'Delivery', 'Total sales', 'Paid', 'Not paid', 'Cash', 'UPI', 'Other payments', 'Cancelled bills'];

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** Adds the totals of `b` to `a` (both in the shape `dailySummary.summarize` returns). */
function add(a, b) {
  const out = { ...a, payments: { ...(a.payments || {}) } };
  for (const k of ['dinein', 'takeaway', 'delivery', 'total', 'paid', 'notPaid', 'cancelled']) {
    const x = a[k] || { orders: 0, amount: 0 };
    const y = b[k] || { orders: 0, amount: 0 };
    out[k] = { orders: (Number(x.orders) || 0) + (Number(y.orders) || 0), amount: round2((Number(x.amount) || 0) + (Number(y.amount) || 0)) };
  }
  for (const [method, amount] of Object.entries(b.payments || {})) out.payments[method] = round2((out.payments[method] || 0) + (Number(amount) || 0));
  return out;
}

/** Each day's totals: the archived day total plus the bills still stored one by one. */
function salesDays(data) {
  const orders = Array.isArray(data && data.orders) ? data.orders : [];
  const byDay = new Map();
  for (const o of orders) {
    const day = dailySummary.orderDay(o);
    if (!day) continue;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(o);
  }
  const summaries = (data && data.dailySummaries) || {};
  const days = new Set([...byDay.keys(), ...Object.keys(summaries).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))]);
  return [...days].sort().reverse().map((day) => {
    const live = byDay.has(day) ? dailySummary.summarize(day, byDay.get(day)) : null;
    const archived = summaries[day];
    // Day totals from before version 2 already counted the bills that were still open then.
    if (archived && !(Number(archived.archiveVersion) >= 2)) return { ...archived, date: day };
    if (archived && live) return add({ ...archived, date: day }, live);
    return archived ? { ...archived, date: day } : live;
  });
}

const cell = (v) => {
  const s = String(v ?? '');
  // A value starting with = + - @ would be read as a formula by Sheets.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

function salesCsv(data) {
  const rows = salesDays(data).map((s) => {
    const payments = s.payments || {};
    const cash = Number(payments.Cash) || 0;
    const upi = Number(payments.UPI) || 0;
    const other = Object.entries(payments).reduce((n, [m, a]) => (m === 'Cash' || m === 'UPI' ? n : n + (Number(a) || 0)), 0);
    const n = (b) => (b && Number(b.orders)) || 0;
    const a = (b) => (b && Number(b.amount)) || 0;
    return [s.date, n(s.total), a(s.dinein), a(s.takeaway), a(s.delivery), a(s.total), a(s.paid), a(s.notPaid), round2(cash), round2(upi), round2(other), n(s.cancelled)];
  });
  return [COLUMNS, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

module.exports = { COLUMNS, salesDays, salesCsv };
