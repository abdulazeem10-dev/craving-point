import type { RestaurantDetails } from '../data/menu';
import { lineTotal, type CartLine, type Order } from '../store/orderStore';
import { formatAmount, formatDate, formatTime } from '../utils/format';
import { formatPhone } from '../utils/phone';

/** Thermal printers know plain letters only: ₹ becomes Rs. and curly quotes and dashes become straight ones. */
export const printable = (text: string) =>
  text
    .replace(/₹\s?/g, 'Rs.')
    .replace(/[·•]/g, '-')
    .replace(/×/g, 'x')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\n]/g, '');

const center = (t: string, w: number) => ' '.repeat(Math.max(0, Math.floor((w - t.length) / 2))) + t;

/** Both texts on one line of exactly `w` characters. A long left text is cut, so the amount never wraps. */
function leftRight(l: string, r: string, w: number) {
  const left = l.slice(0, Math.max(1, w - r.length - 1));
  return left + ' '.repeat(Math.max(1, w - left.length - r.length)) + r;
}

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let rest = word;
    if (line && `${line} ${rest}`.length <= width) {
      line += ` ${rest}`;
      continue;
    }
    if (line) lines.push(line);
    while (rest.length > width) {
      lines.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
    line = rest;
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [''];
}

/** "Ch. Manchurian Gravy (Half)" */
export function lineName(l: CartLine): string {
  const base = l.styleLabel ? `${l.billName} ${l.styleLabel}` : l.billName;
  const sized = l.sizeLabel ? `${base} (${l.sizeLabel})` : base;
  const extras = (l.addOns ?? []).map((x) => x.name);
  return extras.length ? `${sized} + ${extras.join(', ')}` : sized;
}

/** "Paid by Cash", "Paid: Cash 200, UPI 150", "Not paid". Nothing while a table is still open. */
export function paymentText(o: Order): string {
  if (o.status === 'cancelled') return 'Cancelled';
  if (!o.paid) return o.status === 'active' && o.type === 'dinein' ? '' : 'Not paid';
  return o.parts.length > 1 ? `Paid: ${o.parts.map((p) => `${p.method} ${formatAmount(p.amount)}`).join(', ')}` : `Paid by ${o.method}`;
}

/** The bill as plain text, `width` characters wide: for the thermal printer and for sharing. */
export function receiptText(o: Order, shop: RestaurantDetails, width: number, plain: boolean): string[] {
  const t = (s: string) => (plain ? printable(s) : s);
  const rs = (n: number) => `${plain ? 'Rs.' : '₹'}${formatAmount(n)}`;
  const dash = '-'.repeat(width);
  const centered = (s: string) => wrap(t(s), width).map((x) => center(x, width));
  const out = [...centered(shop.name)];
  if (shop.subtitle) out.push(...centered(shop.subtitle));
  if (shop.addressLine) out.push(...centered(shop.addressLine));
  if (shop.phone) out.push(...centered(`Ph: ${shop.phone}`));
  if (shop.billTitle) out.push(...centered(shop.billTitle));
  if (shop.gstNo) out.push(...centered(`GST No: ${shop.gstNo}`));
  out.push(dash, `Order #${o.no}`, `${formatDate(o.createdAt)}, ${formatTime(o.createdAt)}`);
  out.push(o.type === 'dinein' ? `DINE IN - TABLE ${o.table}` : o.type === 'delivery' ? 'DELIVERY' : 'TAKEAWAY');
  if (o.customer) {
    out.push(dash, 'DELIVER TO');
    if (o.customer.name) out.push(...wrap(t(o.customer.name), width));
    out.push(t(`Ph: ${formatPhone(o.customer.phone)}`));
    out.push(...wrap(t(o.customer.address), width));
  }
  out.push(dash, leftRight('QTY ITEM', 'AMT', width));
  for (const l of o.lines) {
    const qty = String(l.qty);
    const amount = formatAmount(lineTotal(l));
    const [first, ...more] = wrap(t(lineName(l)), Math.max(8, width - qty.length - amount.length - 2));
    out.push(leftRight(`${qty} ${first}`, amount, width), ...more.map((m) => `  ${m}`));
  }
  out.push(dash);
  if (o.charges.length > 0 || o.discount > 0) {
    out.push(leftRight('Subtotal', rs(o.subtotal), width));
    for (const c of o.charges) out.push(leftRight(t(c.label), rs(c.amount), width));
    if (o.discount > 0) out.push(leftRight('Discount', `-${rs(o.discount)}`, width));
    out.push(dash);
  }
  out.push(leftRight('TOTAL', rs(o.total), width), dash);
  const paid = paymentText(o);
  if (paid) out.push(...centered(paid));
  if (shop.thankYou) out.push(...centered(shop.thankYou));
  const printed = Date.now();
  out.push(...centered(`Printed ${formatDate(printed)}, ${formatTime(printed)}`));
  return out;
}
