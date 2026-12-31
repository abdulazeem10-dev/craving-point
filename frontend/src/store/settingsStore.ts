import { useMemo } from 'react';
import { create } from 'zustand';

import type { RestaurantDetails } from '../data/menu';
import { areaIn, buildTables, type AcCharge, type Area, type TableSetup } from '../data/tables';
import { readBillFormat, type BillFormat } from '../print/billFormat';
import { readCharges, readPrinting, type BillCharges, type PrintSettings } from '../print/printSettings';
import { fromRestaurant, fromTableSetup, toAcCharge, toRestaurant, toTableSetup } from '../sync/convert';
import { commit, useDocStore } from '../sync/docStore';
import type { PosData, Profile, ServerBillSettings, ServerTableSetup } from '../sync/types';

interface SettingsState {
  /** Name, address and the other lines printed on the bill. */
  restaurant: RestaurantDetails;
  billFormat: BillFormat;
  /** How many tables each room has. */
  tables: TableSetup;
  acCharge: AcCharge;
  /** Delivery and packaging charges. */
  charges: BillCharges;
  /** Printing on or off, delivery copy and kitchen tickets. */
  printing: PrintSettings;
  setRestaurant: (restaurant: RestaurantDetails) => void;
  setBillFormat: (format: BillFormat) => void;
  setTables: (tables: TableSetup, acCharge: AcCharge) => void;
  setCharges: (charges: BillCharges) => void;
  setPrinting: (printing: PrintSettings) => void;
}

// One object each, so "nothing saved yet" converts to the same result every time.
const NO_BILL: ServerBillSettings = {};
const NO_TABLES: ServerTableSetup = {};

function fromDoc(data: PosData, profile: Profile) {
  const setup = data.tableSetup ?? NO_TABLES;
  const bill = data.billSettings ?? NO_BILL;
  return {
    restaurant: toRestaurant(bill, profile),
    billFormat: readBillFormat(bill.format, bill.footer),
    tables: toTableSetup(setup),
    acCharge: toAcCharge(setup),
    charges: readCharges(bill.charges),
    printing: readPrinting(bill.printing),
  };
}

/** Changed in Admin, shared by every device. Starts from `data/menu.ts` and `data/tables.ts`. */
export const useSettingsStore = create<SettingsState>()(() => ({
  ...fromDoc(useDocStore.getState().data, useDocStore.getState().profile),
  setRestaurant: (restaurant) => commit((d) => ({ billSettings: fromRestaurant(restaurant, d.billSettings) })),
  setBillFormat: (format) => commit((d) => ({ billSettings: { ...d.billSettings, format, footer: format.lastLine } })),
  setTables: (tables, acCharge) =>
    // The total is also kept in `tableCount`, which older versions of the app read.
    commit(() => ({ tableSetup: fromTableSetup(tables, acCharge), tableCount: tables.nonac + tables.ac })),
  setCharges: (charges) => commit((d) => ({ billSettings: { ...d.billSettings, charges } })),
  setPrinting: (printing) => commit((d) => ({ billSettings: { ...d.billSettings, printing } })),
}));

useDocStore.subscribe((s, before) => {
  if (s.data.tableSetup !== before.data.tableSetup || s.data.billSettings !== before.data.billSettings || s.profile !== before.profile) {
    useSettingsStore.setState(fromDoc(s.data, s.profile));
  }
});

export const useRestaurant = () => useSettingsStore((s) => s.restaurant);

export function useTables() {
  const setup = useSettingsStore((s) => s.tables);
  return useMemo(() => buildTables(setup), [setup]);
}

export const areaOf = (table: number): Area => areaIn(useSettingsStore.getState().tables, table) ?? 'nonac';

export const tableExists = (table: number) => areaIn(useSettingsStore.getState().tables, table) != null;
