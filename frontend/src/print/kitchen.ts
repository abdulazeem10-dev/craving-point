import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { messageOf } from '../api/client';
import { orderPlace, useOrderStore, type CartLine, type Order } from '../store/orderStore';
import { useSettingsStore } from '../store/settingsStore';
import { showToast } from '../store/toastStore';
import { billHtml, billItems } from './billFormat';
import { hasBluetooth, printBillLayoutOn } from './bluetooth';
import { layoutKitchenTicket } from './kitchenTicket';
import { printHtml } from './printHtml';
import { kitchenTarget, usePrinterStore } from './printerStore';

/* ------------------------------------------------------------------
 * Kitchen tickets. Each device remembers which dishes it has sent to the
 * kitchen, so a table's second ticket only has what was added since.
 * ------------------------------------------------------------------ */

interface KitchenState {
  /** Order → line → quantity already on a kitchen ticket. */
  sent: Record<string, Record<string, number>>;
}

export const useKitchenStore = create<KitchenState>()(
  persist(() => ({ sent: {} as KitchenState['sent'] }), {
    name: 'alfarooq-pos/kitchen',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

/** The order number can come back after a restore, so the time it was made is part of the key. */
const orderKey = (o: Order) => `${o.no}@${o.createdAt}`;

/** Dishes, or more of a dish, not on a kitchen ticket yet. */
export function newForKitchen(order: Order, sent = useKitchenStore.getState().sent): CartLine[] {
  const done = sent[orderKey(order)] ?? {};
  return order.lines.flatMap((l) => {
    const qty = l.qty - (done[l.key] ?? 0);
    return qty > 0 ? [{ ...l, qty }] : [];
  });
}

/** How many dishes the kitchen does not have yet. */
export const useNewForKitchen = (order: Order | undefined) =>
  useKitchenStore((s) => (order ? newForKitchen(order, s.sent).reduce((n, l) => n + l.qty, 0) : 0));

function markSent(order: Order) {
  const active = new Set(useOrderStore.getState().orders.filter((o) => o.status === 'active').map(orderKey));
  useKitchenStore.setState((s) => {
    // Finished orders are forgotten, so the list does not grow for ever.
    const sent = Object.fromEntries(Object.entries(s.sent).filter(([key]) => active.has(key)));
    sent[orderKey(order)] = Object.fromEntries(order.lines.map((l) => [l.key, l.qty]));
    return { sent };
  });
}

/** A sample ticket on the kitchen printer of this device, to check it. */
export async function printTestTicket(): Promise<string> {
  const { paper } = usePrinterStore.getState();
  const target = kitchenTarget(usePrinterStore.getState());
  const layout = layoutKitchenTicket({
    no: 12,
    place: 'Table 3',
    date: new Date(),
    added: false,
    rows: [{ label: '2 Half C. Fried Rice' }, { label: '+ 1 Cheese', indent: true }, { label: '1 Half C. Chilly' }],
  }, paper);
  if (hasBluetooth && target) {
    await printBillLayoutOn(target.address, layout, paper, target.transport);
    return `Test ticket printed on ${target.name}.`;
  }
  await printHtml(billHtml(layout, paper, 1, 'Kitchen ticket'));
  return 'Test ticket sent to the print dialog.';
}

/**
 * Prints a kitchen ticket with the dishes the kitchen does not have yet.
 * `auto`: after checkout. It then says nothing when kitchen tickets are off for this order type.
 * Returns true when a ticket was printed.
 */
export async function sendToKitchen(order: Order, { auto = false } = {}): Promise<boolean> {
  const { printing } = useSettingsStore.getState();
  if (!printing.kitchen[order.type]) {
    if (!auto) showToast('Kitchen tickets are off for this order type. Turn them on in Admin.');
    return false;
  }
  if (!printing.enabled) {
    showToast('Printing is off. Turn it on in Admin → Printing.');
    return false;
  }
  const lines = newForKitchen(order);
  if (!lines.length) {
    if (!auto) showToast('The kitchen already has every dish of this order.');
    return false;
  }
  const added = Object.values(useKitchenStore.getState().sent[orderKey(order)] ?? {}).some((qty) => qty > 0);
  const rows = billItems(lines.map((l) => ({
    qty: l.qty,
    name: [l.billName, l.styleLabel].filter(Boolean).join(' '),
    size: l.sizeLabel ?? '',
    unitPrice: l.unitPrice,
    addOns: l.addOns ?? [],
  })));
  const { paper } = usePrinterStore.getState();
  const target = kitchenTarget(usePrinterStore.getState());
  const layout = layoutKitchenTicket({ no: order.no, place: orderPlace(order), date: new Date(), added, rows }, paper);
  try {
    if (hasBluetooth && target) {
      await printBillLayoutOn(target.address, layout, paper, target.transport);
      showToast(`Kitchen ticket printed on ${target.name}`);
    } else {
      await printHtml(billHtml(layout, paper, 1, 'Kitchen ticket'));
    }
    markSent(order);
    return true;
  } catch (e) {
    showToast(messageOf(e, 'Could not print the kitchen ticket.'));
    return false;
  }
}
