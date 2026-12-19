import type { PriceList } from '../data/menu';
import { areaIn } from '../data/tables';
import { useOrderStore } from '../store/orderStore';
import { useSettingsStore } from '../store/settingsStore';
import type { OrderTarget } from './useOrderTarget';

/**
 * AC tables use the AC price list; Non-AC tables, takeaway and delivery use the standard one.
 * With an AC charge set in Settings, AC tables also use the standard list: the charge is added to the bill instead.
 * Prices are copied onto each dish line when it is added, so changing this never reprices a placed order.
 */
export function usePriceList(target: OrderTarget): PriceList {
  const tables = useSettingsStore((s) => s.tables);
  const charged = useSettingsStore((s) => s.acCharge.value > 0);
  const table = useOrderStore((s) =>
    target.kind === 'order'
      ? s.orders.find((o) => o.no === target.no)?.table
      : target.kind === 'table'
        ? target.table
        : undefined,
  );
  return table != null && !charged && areaIn(tables, table) === 'ac' ? 'ac' : 'std';
}
