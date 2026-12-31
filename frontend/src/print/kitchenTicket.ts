import { billTime, textWidth, wrap, type Anchor, type BillLayout, type BillPaper, type Mark } from './billFormat';

export interface KitchenTicket {
  no: number | string;
  /** TABLE 3 · ORDER 2, TAKEAWAY or DELIVERY. */
  place: string;
  date: Date;
  /** More dishes for an order the kitchen already has. */
  added: boolean;
  /** "2 Half C. Fried Rice", with indented "+ 1 Cheese" rows under it. */
  rows: { label: string; indent?: boolean }[];
}

/** A kitchen ticket: big order number and place, then the dishes and their quantities. No prices. */
export function layoutKitchenTicket(ticket: KitchenTicket, paper: BillPaper): BillLayout {
  const width = 480;
  const left = 6;
  const right = width - left;
  const content = right - left;
  const scale = paper === 80 ? 0.88 : 1;
  const marks: Mark[] = [];
  let y = 4;
  const text = (value: string, x: number, baseline: number, size: number, weight = 700, anchor: Anchor = 'start') => {
    if (value) marks.push({ text: value, x, y: baseline, size, weight, anchor });
  };
  const rule = (height = 2, space = 5) => {
    marks.push({ x: left, y: y + space, width: content, height });
    y += 2 * space + height;
  };

  const title = ticket.added ? 'KITCHEN · ADDED' : 'KITCHEN';
  const titleSize = 28 * scale;
  text(title, width / 2, y + titleSize, titleSize, 900, 'middle');
  y += titleSize * 1.3;
  rule(2, 3);

  // Heavy letters are wider than the widths `textWidth` knows, so lines get some room to spare.
  const room = 0.86;
  const no = `#${ticket.no}`;
  const noSize = Math.min(60 * scale, (content * 0.5) / Math.max(1, textWidth(no, 1)));
  text(no, left, y + noSize * 0.9, noSize, 900);
  const meta = 24 * scale;
  text(billTime(ticket.date), right, y + noSize * 0.9, meta, 700, 'end');
  y += noSize * 1.08;
  const place = ticket.place.toUpperCase();
  const placeSize = Math.max(22 * scale, Math.min(40 * scale, (content * room) / Math.max(1, textWidth(place, 1))));
  for (const line of wrap(place, placeSize, content * room)) {
    text(line, width / 2, y + placeSize, placeSize, 900, 'middle');
    y += placeSize * 1.2;
  }
  rule(3, 3);

  for (const row of ticket.rows) {
    const size = (row.indent ? 28 : 34) * scale;
    const indent = row.indent ? 26 : 0;
    wrap(row.label.toUpperCase(), size, (content - indent) * room).forEach((line, index) => {
      text(line, left + indent + (index ? 10 : 0), y + size, size, row.indent ? 700 : 900);
      y += size * 1.3;
    });
  }
  rule(3, 2);
  rule(3, 1);
  return { width, height: Math.ceil(y + 2), marks };
}
