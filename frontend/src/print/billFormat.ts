export const billLooks = ['Standard', 'Compact', 'Large'] as const;
export type BillLook = (typeof billLooks)[number];
export type BillPaper = 58 | 80;

export interface BillFormat {
  look: BillLook;
  showType: boolean;
  showAddress: boolean;
  showPhone: boolean;
  showGst: boolean;
  lastLine: string;
}

export interface BillShop {
  name: string;
  subtitle: string;
  address: string;
  phone: string;
  gst: string;
}

interface BillRow { label: string; amount: number; indent?: boolean }
export interface BillOrder {
  no: number | string;
  date: Date;
  type: string;
  customer?: { name?: string; phone?: string; address?: string };
  items: BillRow[];
  charges: BillRow[];
  payment: string;
  breakdown?: BillRow[];
  total: number;
}

export function readBillFormat(value: unknown, lastLine = ''): BillFormat {
  const format = (value && typeof value === 'object' ? value : {}) as Partial<BillFormat>;
  return {
    look: billLooks.find((look) => look === format.look) ?? 'Standard',
    showType: format.showType !== false,
    showAddress: format.showAddress === true,
    showPhone: format.showPhone === true,
    showGst: format.showGst === true,
    lastLine: typeof format.lastLine === 'string' ? format.lastLine : lastLine,
  };
}

export const billHints: Record<BillLook, string> = {
  Standard: 'The number beside the name.',
  Compact: 'Uses the least paper.',
  Large: 'Big letters, easy to read.',
};

export const billFields = [
  { key: 'showType', label: 'Table or order type', shopKey: null },
  { key: 'showAddress', label: 'Address', shopKey: 'address' },
  { key: 'showPhone', label: 'Phone number', shopKey: 'phone' },
  { key: 'showGst', label: 'GST number', shopKey: 'gst' },
] as const;

export const billSample: BillOrder = {
  no: 12,
  date: new Date(2026, 11, 27, 13),
  type: 'Table 3',
  items: [
    { label: '2 Half C. Fried Rice', amount: 220 },
    { label: '+ 1 Cheese', amount: 30, indent: true },
    { label: '1 Half C. Chilly', amount: 160 },
    { label: '2 Cold Drink', amount: 40 },
  ],
  charges: [],
  payment: 'Cash',
  total: 450,
};

export const billAmount = (amount: number) =>
  amount.toLocaleString('en-IN', { useGrouping: false, maximumFractionDigits: 2 });

interface BillItem {
  qty: number;
  name: string;
  size: string;
  unitPrice: number;
  addOns: { name: string; price: number }[];
}

export function billItems(items: BillItem[]): BillRow[] {
  const groups = new Map<string, { label: string; qty: number; amount: number; extras: Map<string, BillItem['addOns'][number] & { qty: number }> }>();
  for (const { qty, name, size, unitPrice, addOns } of items) {
    const suffix = name.match(/\s*\((half|full)\)\s*$/i);
    const portion = size || suffix?.[1] || '';
    const item = (suffix ? name.slice(0, suffix.index) : name).replace(/^Ch\.\s+/i, 'C. ');
    const label = [portion, item].filter(Boolean).join(' ');
    const base = unitPrice - addOns.reduce((sum, extra) => sum + extra.price, 0);
    const key = JSON.stringify([label.toUpperCase(), Math.round(base * 100)]);
    const group = groups.get(key) ?? { label, qty: 0, amount: 0, extras: new Map() };
    group.qty += qty;
    group.amount += base * qty;
    for (const extra of addOns) {
      const extraKey = JSON.stringify([extra.name, extra.price]);
      const row = group.extras.get(extraKey) ?? { ...extra, qty: 0 };
      row.qty += qty;
      group.extras.set(extraKey, row);
    }
    groups.set(key, group);
  }
  return Array.from(groups.values()).flatMap(({ label, qty, amount, extras }) => [
    { label: `${qty} ${label}`, amount },
    ...Array.from(extras.values()).map((extra) => ({
      label: `+ ${extra.qty} ${extra.name}`,
      amount: extra.price * extra.qty,
      indent: true,
    })),
  ]);
}

const two = (n: number) => String(n).padStart(2, '0');
function billDate(date: Date) {
  return `${two(date.getDate())}-${two(date.getMonth() + 1)}-${two(date.getFullYear() % 100)}`;
}

export function billTime(date: Date) {
  const hour = date.getHours();
  return `${two(hour % 12 || 12)}:${two(date.getMinutes())} ${hour < 12 ? 'AM' : 'PM'}`;
}

const capitals = [
  0.67, 0.67, 0.72, 0.72, 0.67, 0.61, 0.78, 0.72, 0.29, 0.50, 0.67, 0.56, 0.84,
  0.72, 0.78, 0.67, 0.78, 0.72, 0.67, 0.61, 0.72, 0.67, 0.95, 0.67, 0.67, 0.61,
];
export const textWidth = (value: string, size: number) =>
  Array.from(value).reduce((width, char) => {
    const uppercase = capitals[char.charCodeAt(0) - 65];
    if (uppercase != null) return width + uppercase;
    if (/[0-9]/.test(char)) return width + 0.62;
    if (/[il .,'!:|]/.test(char)) return width + 0.30;
    if (/[mw@%]/.test(char)) return width + 0.88;
    return width + 0.57;
  }, 0) * size;

export function wrap(value: string, size: number, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of value.split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (textWidth(joined, size) <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (line && textWidth(line + char, size) > maxWidth) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export type Anchor = 'start' | 'middle' | 'end';
export type Mark =
  | { text: string; x: number; y: number; size: number; weight: number; anchor: Anchor; opacity?: number }
  | { x: number; y: number; width: number; height: number };
export interface BillLayout { width: number; height: number; marks: Mark[] }

const sizes = {
  Standard: { no: 80, name: 30, type: 24, item: 26, extra: 22, total: 38, leading: 1.28 },
  Compact: { no: 47, name: 27, type: 21, item: 25, extra: 20, total: 32, leading: 1.13 },
  Large: { no: 89, name: 34, type: 52, item: 32, extra: 28, total: 46, leading: 1.34 },
};

export function layoutBill(order: BillOrder, shop: BillShop, format: BillFormat, paper: BillPaper): BillLayout {
  const width = 480;
  const left = 6;
  const right = width - left;
  const content = right - left;
  const { look } = format;
  const metrics = sizes[look];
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
  const block = (value: string, size: number, weight = 500, align: Anchor = 'start') => {
    const x = align === 'middle' ? width / 2 : left;
    for (const line of wrap(value, size, content)) {
      text(line, x, y + size, size, weight, align);
      y += size * metrics.leading;
    }
  };
  const pair = (label: string, amount: number, size: number, indent = 0, weight = 700, labelWidth = content) => {
    const value = billAmount(amount);
    const valueSize = Math.min(size, content * 0.4 / Math.max(1, textWidth(value, 1)));
    const available = Math.min(labelWidth, content - indent - textWidth(value, valueSize) - 13);
    const lines = wrap(label, size, available);
    text(value, right, y + size, valueSize, 900, 'end');
    lines.forEach((line, index) => {
      text(line, left + indent + (index ? 8 : 0), y + size, size, weight);
      y += size * metrics.leading;
    });
    if (!lines.length) y += size * metrics.leading;
  };
  const no = String(order.no);
  const noSize = Math.min(metrics.no * scale, content * 0.37 / Math.max(1, textWidth(no, 1)));
  const shopName = [shop.name, shop.subtitle].filter(Boolean).join(' ').toUpperCase();
  const type = format.showType ? order.type.toUpperCase() : '';
  const splitHeading = (title: string, titleSize: number, titleLines?: string[]) => {
    const divider = left + textWidth(no, noSize) + 15;
    const titleWidth = right - divider - 13;
    const lines = titleLines ?? wrap(title, titleSize, titleWidth);
    const lineHeight = titleSize * 1.16;
    const height = Math.max(noSize, lines.length * lineHeight);
    text(no, left, y + (height + noSize * 0.75) / 2, noSize, 900);
    if (title) {
      marks.push({ x: divider, y: y + height * 0.06, width: 4, height: height * 0.88 });
      const center = (divider + 10 + right) / 2;
      lines.forEach((line, index) => {
        text(line, center, y + (height - lines.length * lineHeight) / 2 + titleSize * 0.94 + index * lineHeight, titleSize, 900, 'middle');
      });
    }
    y += height;
  };

  if (look === 'Large') {
    const nameSize = Math.min(metrics.name * scale, (content - 16) / Math.max(1, textWidth(shopName, 1)));
    block(shopName, Math.max(22 * scale, nameSize), 900, 'middle');
    rule(2, 2);
    splitHeading(type, metrics.type * scale);
  } else if (look === 'Standard') {
    const parts = shop.subtitle ? [shop.name.toUpperCase(), shop.subtitle.toUpperCase()] : [];
    const available = content - textWidth(no, noSize) - 27;
    const lines = parts.length ? parts.flatMap((part) => wrap(part, metrics.name * scale, available)) : undefined;
    splitHeading(shopName, metrics.name * scale, lines);
  } else {
    const available = content - textWidth(no, noSize) - 27;
    const nameSize = Math.min(metrics.name * scale, available / Math.max(1, textWidth(shopName, 1)));
    splitHeading(shopName, Math.max(18 * scale, nameSize));
  }
  rule(2, 3);
  const metaSize = metrics.type * (look === 'Large' ? 0.57 : 1) * scale;
  text(billDate(order.date), left, y + metaSize, metaSize);
  if (look !== 'Large') {
    const typeSize = Math.min(metaSize, content * 0.31 / Math.max(1, textWidth(type, 1)));
    text(type, width / 2, y + metaSize, typeSize, 900, 'middle');
  }
  text(billTime(order.date), right, y + metaSize, metaSize, 700, 'end');
  y += metaSize * 1.12;
  rule(2, 3);

  const details = [
    format.showAddress && shop.address,
    format.showPhone && shop.phone && `Phone: ${shop.phone}`,
    format.showGst && shop.gst && `GSTIN: ${shop.gst}`,
  ].filter((value): value is string => Boolean(value));
  if (details.length) {
    details.forEach((value) => block(value, metrics.extra * scale));
    rule(2, 3);
  }
  const customer = order.customer;
  if (customer && (customer.name || customer.phone || customer.address)) {
    block(customer.name?.toUpperCase() ?? '', metrics.item * scale, 900);
    block(customer.phone ?? '', metrics.item * scale, 900);
    block(customer.address ?? '', metrics.extra * scale);
    rule(2, 3);
  }

  order.items.forEach((row) => pair(
    row.label.toUpperCase(), row.amount, (row.indent ? metrics.extra : metrics.item) * scale, row.indent ? 23 : 0, 700,
    look === 'Large' ? 394 * scale : content,
  ));
  rule(4, 3);
  if (order.charges.length) {
    order.charges.forEach((row) => pair(row.label.toUpperCase(), row.amount, metrics.extra * scale));
    rule(2, 3);
  }
  pair(order.payment.toUpperCase(), order.total, metrics.total * scale, 0, 900);
  order.breakdown?.forEach((row) => pair(row.label.toUpperCase(), row.amount, metrics.extra * scale));
  if (format.lastLine.trim()) {
    rule(2, 2);
    block(format.lastLine, metrics.extra * scale, 700, 'middle');
  }
  rule(3, 1);
  rule(3, 1);
  if (shop.name.trim()) {
    const name = shop.name.trim().toUpperCase();
    marks.unshift({
      text: name,
      x: width / 2,
      y: Math.round(y * 0.56),
      size: Math.max(8, Math.min(68, (content - 28) / Math.max(1, textWidth(name, 1)))),
      weight: 900,
      anchor: 'middle',
      opacity: 0.12,
    });
  }
  return { width, height: Math.ceil(y + 2), marks };
}

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function billSvg({ width, height, marks }: BillLayout) {
  const drawn = marks.map((mark) => 'text' in mark
    ? `<text x="${mark.x}" y="${mark.y}" font-family="Arial, sans-serif" font-size="${mark.size}" font-weight="${mark.weight}" text-anchor="${mark.anchor}"${mark.opacity == null ? '' : ` opacity="${mark.opacity}"`}>${escapeXml(mark.text)}</text>`
    : `<rect x="${mark.x}" y="${mark.y}" width="${mark.width}" height="${mark.height}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#fff"/>${drawn}</svg>`;
}

/** One print job. With `copies` above 1, each copy starts on its own page (or cut, on a roll). */
export function billHtml(layout: BillLayout, paper: BillPaper, copies = 1, title = 'Bill') {
  const svg = billSvg(layout);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeXml(title)}</title><style>
    @page { margin: 3mm; }
    body { margin: 0; }
    svg { display: block; width: ${paper - 6}mm; max-width: 100%; height: auto; margin: 0 auto; }
    .copy + .copy { break-before: page; page-break-before: always; }
  </style></head><body>${Array.from({ length: Math.max(1, copies) }, () => `<div class="copy">${svg}</div>`).join('')}</body></html>`;
}

export function billPlainText(order: BillOrder, shop: BillShop, format: BillFormat) {
  const textRow = (row: BillRow) => `${row.indent ? '  ' : ''}${row.label.toUpperCase()}  ${billAmount(row.amount)}`;
  return [
    `${order.no} | ${shop.name} ${shop.subtitle}`.trim().toUpperCase(),
    [billDate(order.date), format.showType && order.type.toUpperCase(), billTime(order.date)].filter(Boolean).join('  '),
    format.showAddress && shop.address,
    format.showPhone && shop.phone && `Phone: ${shop.phone}`,
    format.showGst && shop.gst && `GSTIN: ${shop.gst}`,
    order.customer?.name?.toUpperCase(), order.customer?.phone, order.customer?.address,
    ...order.items.map(textRow),
    ...order.charges.map(textRow),
    `${order.payment.toUpperCase()}  ${billAmount(order.total)}`,
    ...(order.breakdown ?? []).map(textRow),
    format.lastLine.trim(),
  ].filter(Boolean).join('\n');
}
