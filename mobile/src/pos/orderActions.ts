import { choiceDialog } from './AppDialog';
import { usePos } from './store';
import { clearPayFlags, findOrderByNo, getOrders, orderNoOf, isOrderPaid, money, orderStatusOf, orderTableNo, orderTypeKey, type Order } from './helpers';

// Pops back to the home screen (website goHome()).
export function goHome(router: any) {
  if (typeof router.dismissTo === 'function') router.dismissTo('/');
  else router.replace('/');
}

// Where the counter goes once a bill is finished: the tables for dine-in, Home for takeaway / delivery.
export function leaveBill(router: any, o: Order) {
  if (orderTypeKey(o) === 'dinein') router.dismissTo({ pathname: '/orders', params: { tab: 'dinein' } });
  else goHome(router);
}

// Done on the Waiting list: the customer has the parcel, so the order closes. Money still due stays in the Not paid list.
export async function finishWaitingOrder(orderNo: number) {
  const pos = usePos.getState();
  const cur = findOrderByNo(pos.data, orderNo);
  if (!cur) return;
  const due = isOrderPaid(cur) ? '' : ` · ${money(cur.total)} still in Not paid`;
  await pos.commit((d) => {
    const o = findOrderByNo(d, orderNo);
    if (!o) return;
    const paid = isOrderPaid(o);
    clearPayFlags(o);
    if (!paid) o.unpaidClosed = true;
    o.posStatus = 'closed';
    o.status = orderTypeKey(o) === 'delivery' ? 'Delivered' : 'Served';
    o.closedAt = new Date().toISOString();
  });
  pos.showToast(`Order #${orderNo} done${due}`);
}

// Same as the website's showConfirmModal: resolves true when the primary button is pressed.
// Shown as an in-app dialog in the POS look (AppDialog), not the Android system alert.
export function confirmDialog(o: { title: string; body: string; confirmLabel: string; cancelLabel: string }): Promise<boolean> {
  return choiceDialog(o).then((c) => c === 'confirm');
}

// Port of confirmCancelOrder(): empty active orders are dropped silently, others are cancelled after confirming.
// afterCancel(removed) runs once the change is saved.
export async function confirmCancelOrder(orderNo: number, afterCancel?: (removed: boolean) => void) {
  const pos = usePos.getState();
  const o = findOrderByNo(pos.data, orderNo);
  if (!o) return;
  const st = orderStatusOf(o);
  const tk = orderTypeKey(o);

  if (st === 'active' && (o.items || []).length === 0) {
    await pos.commit((d) => {
      d.orders = getOrders(d).filter((x) => orderNoOf(x) !== orderNo);
    });
    afterCancel?.(true);
    return;
  }

  let body = "It won't count in today's total.";
  if (st === 'active' && tk === 'dinein') {
    body = `Its place on Table ${orderTableNo(o)} is freed and it is not billed. It won't count in today's total.`;
  } else if (st === 'active') {
    body = `It leaves the active orders and is not ${tk === 'delivery' ? 'delivered' : 'handed over'}. It won't count in today's total.`;
  } else if (st === 'closed') {
    body = "It stays in Closed orders marked Cancelled and won't count in today's total.";
  }
  if (isOrderPaid(o) && Number(o.total) > 0) body += ` Return ${money(o.total)} to the customer.`;

  const ok = await confirmDialog({ title: `Cancel order #${orderNo}?`, body, confirmLabel: 'Cancel order', cancelLabel: 'Keep order' });
  if (!ok) return;
  await pos.commit((d) => {
    const cur = findOrderByNo(d, orderNo);
    if (!cur) return;
    cur.posStatus = 'cancelled';
    cur.status = 'Cancelled';
    cur.closedAt = new Date().toISOString();
  });
  usePos.getState().openOrderPopup(null);
  afterCancel?.(false);
}
