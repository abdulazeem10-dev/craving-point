import { View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import type { RestaurantDetails } from '../data/menu';
import { lineName, paymentText } from '../print/receiptText';
import type { Paper } from '../print/printerStore';
import { hasReceiptLogo, logoHeight, logoWidth, receiptWatermarkPath, watermarkOpacity } from '../print/receiptLogo';
import { ORDER_TYPE_LABEL, lineTotal, type Order } from '../store/orderStore';
import { useRestaurant, useSettingsStore } from '../store/settingsStore';
import { colors, themedStyles } from '../theme';
import { formatAmount, formatDate, formatRupees, formatTime } from '../utils/format';
import { formatPhone } from '../utils/phone';
import { Txt } from './Txt';

/** "Dine In · Table 3" or "Takeaway". */
const placeOf = (o: Order) =>
  o.type === 'dinein' && o.table != null ? `${ORDER_TYPE_LABEL.dinein} · Table ${o.table}` : ORDER_TYPE_LABEL[o.type];

function Dashed() {
  return (
    <Svg height={2} width="100%" style={styles.dashed}>
      <Line x1="0" y1="1" x2="100%" y2="1" stroke={colors.dash} strokeWidth={1.5} strokeDasharray="5 4" />
    </Svg>
  );
}

/** Torn-paper zigzag along the bottom of the slip. */
function Zigzag({ width }: { width: number }) {
  const tooth = 12;
  const n = Math.ceil(width / tooth);
  let d = `M0 0 H${width} V2`;
  for (let i = n; i > 0; i--) {
    const x = i * tooth;
    d += ` L${x - tooth / 2} 10 L${x - tooth} 2`;
  }
  d += ' Z';
  return (
    <Svg width={width} height={10} style={styles.zigzag}>
      <Path d={d} fill={colors.surface} />
    </Svg>
  );
}

/** The bill, drawn like a paper slip. `details` previews bill details that are not saved yet (Settings). */
export function Receipt({ order, width, details }: { order: Order; width: number; details?: RestaurantDetails }) {
  const saved = useRestaurant();
  const shop = details ?? saved;
  const payment = paymentText(order);
  const markHeight = Math.max(120, (width - 40) * 0.85 * logoHeight / logoWidth);
  return (
    <View style={{ width }}>
      <View style={styles.paper} accessibilityLabel={`Bill for order ${order.no}`}>
        {hasReceiptLogo(shop.name) ? (
          <View pointerEvents="none" accessible={false} style={[styles.watermark, { height: markHeight }]}>
            <Svg width="85%" height={markHeight} viewBox={`0 0 ${logoWidth} ${logoHeight}`}>
              <Path d={receiptWatermarkPath()} fill={colors.ink} opacity={watermarkOpacity} />
            </Svg>
          </View>
        ) : null}
        <Txt size={24} weight="bold" align="center" style={styles.brand}>
          {shop.name.toUpperCase()}
        </Txt>
        <Txt size={12} weight="medium" color={colors.muted} align="center" style={styles.sub}>
          {shop.subtitle.toUpperCase()}
        </Txt>
        {shop.addressLine ? (
          <Txt size={12} color={colors.muted} align="center">
            {shop.addressLine}
          </Txt>
        ) : null}
        {shop.phone ? (
          <Txt size={12} color={colors.muted} align="center">
            Ph: {shop.phone}
          </Txt>
        ) : null}
        {shop.billTitle ? (
          <Txt size={12} weight="semibold" align="center" style={styles.billTitle}>
            {shop.billTitle}
          </Txt>
        ) : null}
        {shop.gstNo ? (
          <Txt size={12} color={colors.muted} align="center">
            GST No: {shop.gstNo}
          </Txt>
        ) : null}

        <Dashed />

        <View style={styles.metaRow}>
          <Txt size={17} weight="semibold" tabular>
            Order #{order.no}
          </Txt>
          <View style={styles.typeChip}>
            <Txt size={11} weight="semibold" color={colors.red} style={styles.chipText}>
              {placeOf(order)}
            </Txt>
          </View>
        </View>
        <Txt size={12} color={colors.muted}>
          {formatDate(order.createdAt)} · {formatTime(order.createdAt)}
        </Txt>

        {/* Delivery: the rider goes by this. */}
        {order.customer ? (
          <>
            <Dashed />
            <Txt size={11} weight="semibold" color={colors.muted} style={styles.deliverLabel}>
              DELIVER TO
            </Txt>
            {order.customer.name ? (
              <Txt size={15} weight="semibold">
                {order.customer.name}
              </Txt>
            ) : null}
            <Txt size={14} tabular>
              Ph: {formatPhone(order.customer.phone)}
            </Txt>
            <Txt size={14}>{order.customer.address}</Txt>
          </>
        ) : null}

        <Dashed />

        <View style={styles.row}>
          <Txt size={11} weight="semibold" color={colors.muted} style={styles.qty}>
            QTY
          </Txt>
          <Txt size={11} weight="semibold" color={colors.muted} style={styles.item}>
            ITEM
          </Txt>
          <Txt size={11} weight="semibold" color={colors.muted} style={styles.amt}>
            AMT
          </Txt>
        </View>
        {order.lines.map((l) => (
          <View key={l.key} style={styles.row}>
            <Txt size={14} weight="medium" tabular style={styles.qty}>
              {l.qty}
            </Txt>
            <View style={styles.item}>
              <Txt size={14}>{lineName(l)}</Txt>
              {l.qty > 1 ? (
                <Txt size={11} color={colors.faint} tabular>
                  @ {formatAmount(l.unitPrice)}
                </Txt>
              ) : null}
            </View>
            <Txt size={14} weight="medium" tabular style={styles.amt}>
              {formatAmount(lineTotal(l))}
            </Txt>
          </View>
        ))}

        <Dashed />

        {order.charges.length > 0 || order.discount > 0 ? (
          <>
            <SumRow label="Subtotal" amount={order.subtotal} />
            {order.charges.map((c) => (
              <SumRow key={c.label} label={c.label} amount={c.amount} />
            ))}
            {order.discount > 0 ? <SumRow label="Discount" amount={-order.discount} /> : null}
            <Dashed />
          </>
        ) : null}

        <View style={styles.totalRow}>
          <Txt size={15} weight="semibold" style={styles.totalLabel}>
            TOTAL
          </Txt>
          <Txt size={30} weight="bold" tabular>
            {formatRupees(order.total)}
          </Txt>
        </View>

        <Dashed />

        {payment ? (
          <Txt size={13} weight="semibold" align="center">
            {payment}
          </Txt>
        ) : null}
        <Txt size={13} weight="medium" color={colors.muted} align="center" style={styles.thanks}>
          {shop.thankYou}
        </Txt>
      </View>
      <Zigzag width={width} />
    </View>
  );
}

function SumRow({ label, amount }: { label: string; amount: number }) {
  return (
    <View style={styles.totalRow}>
      <Txt size={14}>{label}</Txt>
      <Txt size={14} weight="medium" tabular>
        {formatRupees(amount)}
      </Txt>
    </View>
  );
}

/* ---------- Printable HTML (same content, for the print dialog / PDF) ---------- */

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** `paper` is the roll width in millimetres. Always black on white, also at night. */
export function receiptHtml(order: Order, paper: Paper): string {
  const printedAt = Date.now();
  const shop = useSettingsStore.getState().restaurant;
  const rows = order.lines
    .map(
      (l) =>
        `<tr><td class="q">${l.qty}</td><td>${esc(lineName(l))}${
          l.qty > 1 ? `<div class="at">@ ${formatAmount(l.unitPrice)}</div>` : ''
        }</td><td class="a">${formatAmount(lineTotal(l))}</td></tr>`,
    )
    .join('');
  const opt = (s: string, prefix = '') => (s ? `<div class="c small">${prefix}${esc(s)}</div>` : '');
  const sum = (label: string, amount: number) =>
    `<div class="sum"><span>${esc(label)}</span><span>${formatRupees(amount)}</span></div>`;
  const sums =
    order.charges.length > 0 || order.discount > 0
      ? `${sum('Subtotal', order.subtotal)}${order.charges.map((x) => sum(x.label, x.amount)).join('')}${
          order.discount > 0 ? sum('Discount', -order.discount) : ''
        }<hr />`
      : '';
  const payment = paymentText(order);
  const c = order.customer;
  const deliverTo = c
    ? `<hr /><div class="label">DELIVER TO</div>${c.name ? `<div class="cust">${esc(c.name)}</div>` : ''}<div>Ph: ${esc(
        formatPhone(c.phone),
      )}</div><div class="addr">${esc(c.address)}</div>`
    : '';
  return `<!doctype html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  @page { margin: 3mm; }
  body { font-family: -apple-system, Roboto, 'Segoe UI', Arial, sans-serif; color: #1E1E1E; margin: 0; }
  .slip { width: ${paper - 6}mm; margin: 0 auto; position: relative; }
  .content { position: relative; z-index: 1; }
  .c { text-align: center; }
  .watermark { position: absolute; width: 85%; height: auto; left: 50%; bottom: 8mm; transform: translateX(-50%); z-index: 0; pointer-events: none; }
  .brand { font-size: 20px; font-weight: 700; letter-spacing: 1px; }
  .small { font-size: 11px; color: #555; }
  .title { font-size: 12px; font-weight: 600; letter-spacing: 1px; margin-top: 2px; }
  .sum { display: flex; justify-content: space-between; font-size: 12px; padding: 2px 0; }
  .sub { font-size: 11px; letter-spacing: 2px; color: #555; }
  hr { border: 0; border-top: 1px dashed #999; margin: 8px 0; }
  .meta { display: flex; justify-content: space-between; font-size: 14px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-size: 10px; color: #666; font-weight: 600; padding-bottom: 4px; }
  td { padding: 3px 0; vertical-align: top; }
  .q { width: 28px; } .a, th.a { text-align: right; white-space: nowrap; }
  .at { font-size: 10px; color: #888; }
  .total { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700; }
  .total .v { font-size: 22px; }
  .label { font-size: 10px; color: #666; font-weight: 600; letter-spacing: 1px; }
  .cust { font-size: 14px; font-weight: 600; }
  .addr { font-size: 13px; white-space: pre-wrap; }
</style></head><body><div class="slip">
  ${hasReceiptLogo(shop.name) ? `<svg class="watermark" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${logoWidth} ${logoHeight}"><path d="${receiptWatermarkPath()}" fill="#000" opacity="${watermarkOpacity}"/></svg>` : ''}
  <div class="content">
  <div class="c brand">${esc(shop.name.toUpperCase())}</div>
  <div class="c sub">${esc(shop.subtitle.toUpperCase())}</div>
  ${opt(shop.addressLine)}${opt(shop.phone, 'Ph: ')}${shop.billTitle ? `<div class="c title">${esc(shop.billTitle)}</div>` : ''}${opt(shop.gstNo, 'GST No: ')}
  <hr />
  <div class="meta"><span>Order #${order.no}</span><span>${esc(placeOf(order))}</span></div>
  <div class="small">${formatDate(order.createdAt)} · ${formatTime(order.createdAt)}</div>
  ${deliverTo}
  <hr />
  <table><thead><tr><th class="q">QTY</th><th>ITEM</th><th class="a">AMT</th></tr></thead><tbody>${rows}</tbody></table>
  <hr />
  ${sums}<div class="total"><span>TOTAL</span><span class="v">₹${formatAmount(order.total)}</span></div>
  <hr />
  ${payment ? `<div class="c title">${esc(payment)}</div>` : ''}
  <div class="c small">${esc(shop.thankYou)}</div>
  <div class="c small">Printed ${formatDate(printedAt)} · ${formatTime(printedAt)}</div>
  </div>
</div></body></html>`;
}

const styles = themedStyles(() => ({
  paper: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 14,
  },
  zigzag: {
    marginTop: -0.5,
  },
  watermark: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    letterSpacing: 1.5,
  },
  sub: {
    letterSpacing: 2.5,
    marginTop: -2,
  },
  billTitle: {
    letterSpacing: 1.2,
    marginTop: 2,
  },
  dashed: {
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typeChip: {
    backgroundColor: colors.redTint,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  chipText: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  deliverLabel: {
    letterSpacing: 1.2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 3,
  },
  qty: {
    width: 34,
  },
  item: {
    flex: 1,
    paddingRight: 8,
  },
  amt: {
    minWidth: 56,
    textAlign: 'right',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    letterSpacing: 1.5,
  },
  thanks: {
    letterSpacing: 0.2,
  },
}));
