import { Share } from 'react-native';
import { billItems, billPlainText, type BillOrder } from '../../../frontend/src/print/billFormat';
import { getBillFormat, getBillSettings, toBillShop } from './billSettings';
import { formatPhone } from './data';
import { isOrderPaid, lineDisplayName, lineQty, orderNoOf, orderStatusOf, orderTableNo, orderTypeKey, type Order } from './helpers';

export function toBillOrder(order: Order, total = Number(order.total || 0)): BillOrder {
  const kind = orderTypeKey(order);
  const table = orderTableNo(order);
  const parts: { method: string; amount: number }[] = Array.isArray(order.paymentParts) ? order.paymentParts : [];
  const payment = orderStatusOf(order) === 'cancelled' ? 'Cancelled'
    : !isOrderPaid(order) ? 'Not Paid' : parts.length > 1 ? 'Split' : order.paymentMethod || 'Paid';
  const items = billItems((order.items || []).map((line: Record<string, any>) => {
    const name = lineDisplayName(line);
    const style = String(line.styleLabel || '');
    return {
      qty: lineQty(line),
      name: style && !name.endsWith(` ${style}`) ? `${name} ${style}` : name,
      size: line.sizeLabel || (line.size === 'half' || line.size === 'full' ? line.size : ''),
      unitPrice: Number(line.price) || 0,
      addOns: Array.isArray(line.addOns) ? line.addOns.map((extra) => ({ name: String(extra.name), price: Number(extra.price) || 0 })) : [],
    };
  }));
  const charges: BillOrder['charges'] = Array.isArray(order.extraCharges)
    ? order.extraCharges.filter((charge) => Number(charge.amount) > 0).map(({ label, amount }) => ({ label: label || 'Extra', amount: Number(amount) }))
    : [];
  if (Number(order.taxAmount) > 0) {
    charges.push({ label: Number(order.taxRate) ? `Tax (${order.taxRate}%)` : 'Tax', amount: Number(order.taxAmount) });
  }
  const discount = Math.round((items.reduce((sum, item) => sum + item.amount, 0)
    + charges.reduce((sum, charge) => sum + charge.amount, 0) - total) * 100) / 100;
  if (discount > 0.01) charges.push({ label: 'Discount', amount: -discount });
  return {
    no: orderNoOf(order),
    date: new Date(order.createdAt || order.time || Date.now()),
    type: kind === 'dinein' ? (table ? `Table ${table}` : 'Dine In') : kind === 'delivery' ? 'Delivery' : 'Takeaway',
    customer: kind === 'delivery' ? {
      name: order.customer,
      phone: order.customerPhone ? formatPhone(order.customerPhone) : '',
      address: order.address,
    } : undefined,
    items,
    charges,
    payment,
    breakdown: payment === 'Split' ? parts.map(({ method, amount }) => ({ label: method, amount: Number(amount) || 0 })) : undefined,
    total,
  };
}

export async function shareReceipt(order: Order) {
  try {
    const message = billPlainText(toBillOrder(order), toBillShop(getBillSettings()), getBillFormat());
    await Share.share({ message, title: `Bill #${orderNoOf(order)}` });
  } catch {
    // The user dismissed the share sheet.
  }
}
