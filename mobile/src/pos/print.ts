// Receipt building + sharing for a bill. Mirrors printThermalBill() in frontend/pos-app.js.
import { Share } from 'react-native';
import { formatPhone } from './data';
import { getBillSettings } from './billSettings';
import {
  type Order,
  lineDisplayName,
  lineQty,
  lineTotal,
  orderNoOf,
  orderSubtotal,
  orderTableNo,
  orderTypeKey,
} from './helpers';

export function receiptDateString(o: Order) {
  return new Date(o.createdAt || Date.now()).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function receiptTypeBadge(o: Order) {
  const k = orderTypeKey(o);
  return k === 'dinein' ? `DINE IN · TABLE ${orderTableNo(o)}` : k === 'delivery' ? 'DELIVERY' : 'TAKEAWAY';
}

const center = (t: string, w: number) => ' '.repeat(Math.max(0, Math.floor((w - t.length) / 2))) + t;
// left text + right text on one line of exactly w characters; a long left part is cut so the amount never wraps
const leftRight = (l: string, r: string, w: number) => {
  const room = Math.max(1, w - r.length - 1);
  const left = l.length > room ? l.slice(0, room) : l;
  return left + ' '.repeat(Math.max(1, w - left.length - r.length)) + r;
};

// Thermal printers use an old code page: plain ASCII only (₹ -> Rs., fancy dashes -> -).
export function toPrinterText(text: string) {
  return text
    .replace(/₹\s?/g, 'Rs.')
    .replace(/[·•]/g, '-')
    .replace(/[×]/g, 'x')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E\n]/g, '');
}

function wrap(text: string, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (let word of words) {
    while (word.length > width) {
      if (cur) {
        lines.push(cur);
        cur = '';
      }
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    if (!word) continue;
    if (!cur) cur = word;
    else if ((cur + ' ' + word).length <= width) cur += ' ' + word;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

// Plain-text bill, 32 characters wide (58mm thermal paper); also what "Share" sends.
// forPrinter: lays the bill out in printer-safe ASCII ("Rs." instead of ₹) so every line is measured
// exactly as it prints, and no amount spills onto the next line.
export function buildReceiptText(o: Order, width = 32, forPrinter = false): string {
  const settings = getBillSettings();
  const T = (s: any) => (forPrinter ? toPrinterText(String(s ?? '')) : String(s ?? ''));
  const cur = forPrinter ? 'Rs.' : '₹';
  const dash = '-'.repeat(width);
  const out: string[] = [];
  const centered = (s: string) => wrap(T(s), width).map((x) => center(x, width));
  out.push(...centered(settings.shopName));
  if (settings.shopSub) out.push(...centered(settings.shopSub));
  if (settings.billTitle) out.push(...centered(settings.billTitle));
  if (settings.billSubtitle) out.push(...centered(`GST No: ${settings.billSubtitle}`));
  out.push(dash);
  out.push(`Order #${orderNoOf(o)}`);
  out.push(T(receiptDateString(o)));
  out.push(T(receiptTypeBadge(o)));
  if (orderTypeKey(o) === 'delivery' && (o.customer || o.customerPhone || o.address)) {
    out.push(dash);
    out.push('DELIVER TO');
    if (o.customer) out.push(...wrap(T(o.customer), width));
    if (o.customerPhone) out.push(T(`Ph: ${formatPhone(o.customerPhone)}`));
    if (o.address) out.push(...wrap(T(o.address), width));
  }
  out.push(dash);
  out.push(leftRight('QTY ITEM', 'AMT', width));
  for (const l of o.items || []) {
    const extras = Array.isArray(l.addOns) && l.addOns.length ? ` + ${l.addOns.map((x: any) => x.name).join(', ')}` : '';
    const name = T(lineDisplayName(l) + (l.sizeLabel ? ` (${l.sizeLabel})` : '') + extras);
    const amt = String(Number(lineTotal(l)));
    const qty = String(lineQty(l));
    const nameWidth = width - qty.length - 1 - amt.length - 1;
    const parts = wrap(name, Math.max(8, nameWidth));
    out.push(leftRight(`${qty} ${parts[0]}`, amt, width));
    for (const p of parts.slice(1)) out.push('  ' + p);
  }
  const extras: { label: string; amount: number }[] = Array.isArray(o.extraCharges) ? o.extraCharges : [];
  if (extras.length) {
    out.push(dash);
    out.push('EXTRAS');
    for (const c of extras) out.push(leftRight(T(c.label), `${cur}${Number(c.amount)}`, width));
    out.push(leftRight('Subtotal', `${cur}${orderSubtotal(o.items)}`, width));
  }
  out.push(dash);
  out.push(leftRight('TOTAL', `${cur}${Number(o.total || 0).toLocaleString('en-IN')}`, width));
  out.push(dash);
  if ((o.paid || o.payment === 'Paid') && o.paymentMethod) out.push(...centered(`Paid via ${o.paymentMethod}`));
  if (settings.footer) out.push(...centered(settings.footer));
  return out.join('\n');
}

export async function shareReceipt(o: Order) {
  try {
    await Share.share({ message: buildReceiptText(o), title: `Bill #${orderNoOf(o)}` });
  } catch {
    // user dismissed the share sheet
  }
}
