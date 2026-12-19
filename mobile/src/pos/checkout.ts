import { usePos } from './store';
import { buildOrderObject } from './helpers';

// commitCartCheckout() from pos-app.js: turn the cart into an order, clear the cart, return the new order number.
export function commitCartCheckout(): number {
  const { cart, cartType, cartCustomer, commit, clearCart } = usePos.getState();
  let no = 0;
  commit((d) => {
    const order = buildOrderObject(d, { typeKey: cartType, items: cart, customer: cartCustomer });
    order.payment = 'Pending';
    order.paid = false;
    order.posStatus = 'active';
    d.orders.unshift(order);
    no = order.no;
  });
  clearCart();
  return no;
}
