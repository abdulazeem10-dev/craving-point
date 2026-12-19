export type Cell = string | number;

function csvCell(v: Cell): string {
  if (typeof v === 'number') return String(v);
  // A typed name starting with = + - @ would run as a formula in Excel: the quote keeps it text.
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Spreadsheet text for Excel / Google Sheets. The leading mark makes Excel read names correctly. */
export const toCsv = (rows: Cell[][]) => `\uFEFF${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
