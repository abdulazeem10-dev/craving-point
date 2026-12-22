import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

/**
 * What the menu and the item pop-up add dishes to, read from the route:
 * - no params: the counter cart (a takeaway or delivery order being built, see `cartType` in the store)
 * - ?order=21: an existing dine-in order
 * - ?table=3: a new order on table 3 (created when the first dish is added)
 */
export type OrderTarget = { kind: 'cart' } | { kind: 'order'; no: number } | { kind: 'table'; table: number };

export function useOrderTarget(): OrderTarget {
  const { order, table } = useLocalSearchParams<{ order?: string; table?: string }>();
  return useMemo(() => {
    if (order) return { kind: 'order', no: Number(order) };
    if (table) return { kind: 'table', table: Number(table) };
    return { kind: 'cart' };
  }, [order, table]);
}

/** Route params that carry a target on to the next screen. */
export function targetParams(t: OrderTarget): Record<string, string> {
  if (t.kind === 'order') return { order: String(t.no) };
  if (t.kind === 'table') return { table: String(t.table) };
  return {};
}
