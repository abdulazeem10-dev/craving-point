import { useMemo } from 'react';

import { useOrderStore } from '../store/orderStore';
import { useDocStore } from '../sync/docStore';
import { buildReport, type Report } from '../utils/report';

/** Sales for the days chosen, old days that the server keeps only as totals included. */
export function useReport(from: number, to: number): Report {
  const orders = useOrderStore((s) => s.orders);
  const days = useDocStore((s) => s.data.dailySummaries);
  return useMemo(() => buildReport(orders, { from, to }, { days }), [orders, days, from, to]);
}
