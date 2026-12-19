/* ------------------------------------------------------------------
 * Dining room layout. The number of tables is changed in Settings;
 * the counts here are what a new install starts with.
 * Table numbers are unique across both rooms so bills never mix them up.
 * ------------------------------------------------------------------ */

export type Area = 'nonac' | 'ac';

export const AREAS: { id: Area; label: string }[] = [
  { id: 'nonac', label: 'Non-AC' },
  { id: 'ac', label: 'AC' },
];

export const AREA_LABEL: Record<Area, string> = { nonac: 'Non-AC', ac: 'AC' };

export interface TableDef {
  no: number;
  area: Area;
}

/** How many tables each room has. Non-AC tables are numbered first, AC tables carry on after them. */
export type TableSetup = Record<Area, number>;

export const DEFAULT_TABLE_SETUP: TableSetup = { nonac: 4, ac: 6 };

export const MAX_TABLES_PER_AREA = 60;

/**
 * Extra added to a bill opened at an AC table, as a share of the bill or a fixed amount.
 * With a charge set, AC tables pay the normal prices plus the charge; with 0 they pay the AC prices of the menu.
 */
export interface AcCharge {
  type: 'percent' | 'amount';
  value: number;
}

export const DEFAULT_AC_CHARGE: AcCharge = { type: 'percent', value: 0 };

/** Which room a table is in, or undefined when there is no such table. */
export function areaIn(setup: TableSetup, table: number): Area | undefined {
  if (table < 1 || table > setup.nonac + setup.ac) return undefined;
  return table <= setup.nonac ? 'nonac' : 'ac';
}

export function buildTables(setup: TableSetup): TableDef[] {
  return Array.from({ length: setup.nonac + setup.ac }, (_, i) => ({
    no: i + 1,
    area: i < setup.nonac ? 'nonac' : 'ac',
  }));
}

/** A table can be shared by up to this many separate orders (Order 1–4). */
export const MAX_ORDERS_PER_TABLE = 4;
