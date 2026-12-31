import type { Order } from '../store/orderStore';
import { formatAmount } from '../utils/format';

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

/** "Paid by Cash", "Paid: Cash 200, UPI 150", "Not paid". Nothing while a table is still open. */
export function paymentText(o: Order): string {
  if (o.status === 'cancelled') return 'Cancelled';
  if (!o.paid) return o.status === 'active' && o.type === 'dinein' ? '' : 'Not paid';
  return o.parts.length > 1 ? `Paid: ${o.parts.map((p) => `${p.method} ${formatAmount(p.amount)}`).join(', ')}` : `Paid by ${o.method}`;
}
