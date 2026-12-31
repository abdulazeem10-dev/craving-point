import type { Charge } from '../sync/types';

export type OrderKindKey = 'dinein' | 'takeaway' | 'delivery';

/** Admin → Charges, apart from the AC charge (kept with the tables). Saved in `billSettings.charges`. */
export interface BillCharges {
  /** Added to every delivery. 0 = none. */
  delivery: number;
  /** Packaging and cutlery. 0 = none. */
  packaging: number;
  /** Order types that pay the packaging charge. */
  packagingFor: Exclude<OrderKindKey, 'dinein'>[];
}

/** Admin → Printing and Kitchen tickets. Saved in `billSettings.printing`, the same on every device. */
export interface PrintSettings {
  /** Off: nothing prints at all, no bills and no kitchen tickets. */
  enabled: boolean;
  /** A second bill for the rider on delivery orders. */
  deliveryCopy: boolean;
  /** Order types that get a kitchen ticket. */
  kitchen: Record<OrderKindKey, boolean>;
}

const amount = (v: unknown) => {
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) && n > 0 && n <= 10000 ? n : 0;
};

export function readCharges(value: unknown): BillCharges {
  const c = (value && typeof value === 'object' ? value : {}) as Partial<BillCharges>;
  const packagingFor = Array.isArray(c.packagingFor)
    ? (['takeaway', 'delivery'] as const).filter((k) => c.packagingFor!.includes(k))
    : (['takeaway', 'delivery'] as BillCharges['packagingFor']);
  return { delivery: amount(c.delivery), packaging: amount(c.packaging), packagingFor };
}

export function readPrinting(value: unknown): PrintSettings {
  const p = (value && typeof value === 'object' ? value : {}) as Partial<PrintSettings>;
  const k = (p.kitchen && typeof p.kitchen === 'object' ? p.kitchen : {}) as Partial<PrintSettings['kitchen']>;
  return {
    enabled: p.enabled !== false,
    deliveryCopy: p.deliveryCopy === true,
    kitchen: { dinein: k.dinein === true, takeaway: k.takeaway === true, delivery: k.delivery === true },
  };
}

/**
 * The delivery and packaging charges an order of this type gets, as they are saved on the order. The server checks
 * them the same way (backend/lib/validators.js, billCharges), so labels and amounts must stay as they are.
 */
export function chargeLines(type: OrderKindKey, charges: BillCharges): Charge[] {
  const out: Charge[] = [];
  if (type === 'delivery' && charges.delivery > 0) out.push({ kind: 'delivery', label: 'Delivery', amount: charges.delivery });
  if (type !== 'dinein' && charges.packagingFor.includes(type) && charges.packaging > 0) {
    out.push({ kind: 'packaging', label: 'Packaging', amount: charges.packaging });
  }
  return out;
}

export const ORDER_KINDS: { key: OrderKindKey; label: string }[] = [
  { key: 'dinein', label: 'Dine In' },
  { key: 'takeaway', label: 'Takeaway' },
  { key: 'delivery', label: 'Delivery' },
];
