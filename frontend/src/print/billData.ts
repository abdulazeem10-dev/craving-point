import type { RestaurantDetails } from '../data/menu';
import type { Order } from '../store/orderStore';
import { formatPhone } from '../utils/phone';
import { billItems, type BillOrder, type BillShop } from './billFormat';

export function billShop(shop: RestaurantDetails): BillShop {
  return { name: shop.name, subtitle: shop.subtitle, address: shop.addressLine, phone: shop.phone, gst: shop.gstNo };
}

export function billOrder(order: Order): BillOrder {
  const type = order.type === 'dinein'
    ? (order.table ? `Table ${order.table}` : 'Dine In')
    : order.type === 'delivery' ? 'Delivery' : 'Takeaway';
  const customer = order.customer;
  const payment = order.status === 'cancelled' ? 'Cancelled'
    : !order.paid ? 'Not Paid' : order.parts.length > 1 ? 'Split' : order.method || 'Paid';

  return {
    no: order.no,
    date: new Date(order.createdAt),
    type,
    customer: customer && { ...customer, phone: customer.phone ? formatPhone(customer.phone) : '' },
    items: billItems(order.lines.map((line) => ({
      qty: line.qty,
      name: [line.billName, line.styleLabel].filter(Boolean).join(' '),
      size: line.sizeLabel ?? '',
      unitPrice: line.unitPrice,
      addOns: line.addOns ?? [],
    }))),
    charges: [
      ...order.charges.map(({ label, amount }) => ({ label, amount })),
      ...(order.discount > 0 ? [{ label: 'Discount', amount: -order.discount }] : []),
    ],
    payment,
    breakdown: payment === 'Split' ? order.parts.map(({ method, amount }) => ({ label: method, amount })) : undefined,
    total: order.total,
  };
}
