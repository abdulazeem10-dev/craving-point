import { create } from 'zustand';

import { toExpense, toMove } from '../sync/convert';
import { commit, useDocStore } from '../sync/docStore';
import type { PosData } from '../sync/types';
import { toISODay } from '../utils/dates';

/** in = money put in (opening cash); out = money taken out (bank deposit); expense = money spent. */
export type CashKind = 'in' | 'out' | 'expense';

export const CASH_KIND_LABEL: Record<CashKind, string> = { in: 'Money in', out: 'Money out', expense: 'Expense' };

export interface CashEntry {
  id: string;
  kind: CashKind;
  amount: number;
  note: string;
  /** Cash or UPI. Money in and out of the drawer is always cash. */
  method: string;
  at: number;
}

interface CashState {
  /** Newest first. */
  entries: CashEntry[];
  addEntry: (entry: Pick<CashEntry, 'kind' | 'amount' | 'note' | 'method'>) => void;
  removeEntry: (entry: CashEntry) => void;
}

const fromDoc = (d: PosData) => [...(d.cashMovements ?? []).map(toMove), ...d.expenses.map(toExpense)].sort((a, b) => b.at - a.at);

/** Money that moves without an order: added, taken out or spent. Order payments come from the order store. */
export const useCashStore = create<CashState>()(() => ({
  entries: fromDoc(useDocStore.getState().data),
  addEntry: ({ kind, amount, note, method }) =>
    commit((d) => {
      const now = new Date();
      const date = toISODay(now.getTime());
      const createdAt = now.toISOString();
      if (kind === 'expense') {
        const id = `EXP${now.getTime()}`;
        return { expenses: [{ id, amount, description: note, paymentMethod: method, date, createdAt }, ...d.expenses] };
      }
      const id = `CASH${now.getTime()}`;
      return {
        cashMovements: [{ id, kind: kind === 'in' ? 'topup' : 'withdrawal', amount, note, date, createdAt }, ...(d.cashMovements ?? [])],
      };
    }),
  removeEntry: ({ id, kind }) =>
    commit((d) =>
      kind === 'expense'
        ? { expenses: d.expenses.filter((e) => e.id !== id) }
        : { cashMovements: (d.cashMovements ?? []).filter((m) => m.id !== id) },
    ),
}));

useDocStore.subscribe((s, before) => {
  if (s.data.expenses !== before.data.expenses || s.data.cashMovements !== before.data.cashMovements) {
    useCashStore.setState({ entries: fromDoc(s.data) });
  }
});
