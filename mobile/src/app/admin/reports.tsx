import { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { money, orderNoOf } from '../../pos/helpers';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Chip, Empty } from '../../pos/ui';
import { useShallow } from 'zustand/react/shallow';
import { dayRows, isArchivedDay, storedDays } from '../../pos/daySummary';

// ---- same date helpers as the website (localDateInput / inDateRange) ----
function localDateInput(value: any): string {
  const d = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
const inDateRange = (value: any, from: string, to: string) => {
  const d = localDateInput(value);
  return Boolean(d && d >= from && d <= to);
};
const shiftDay = (v: string, days: number) => localDateInput(new Date(new Date(v + 'T00:00:00').getTime() + days * 86400000));
const prettyDay = (v: string) => new Date(v + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const isDateText = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(new Date(v + 'T00:00:00').getTime());

// website: isBillSettled
const isBillSettled = (o: any) => o?.payment === 'Paid' || (Number(o?.total || 0) > 0 && Number(o?.amountPaid || 0) >= Number(o.total) - 0.009);
const amountPaidOf = (o: any) => Math.min(Number(o.total || 0), Math.max(0, Number(o.amountPaid ?? (o.payment === 'Paid' ? o.total : 0))));
const r2 = (v: any) => Math.round((Number(v) || 0) * 100) / 100;

function itemSummary(o: any) {
  const grouped = new Map<string, any>();
  for (const x of o.items || []) {
    const name = String(x.name || 'Item');
    const size = x.size && x.size !== 'regular' ? String(x.size) : '';
    const cheese = x.cheese ? '+ cheese' : '';
    const key = [name, size, cheese].join('|');
    const e = grouped.get(key) || { name, size, cheese, quantity: 0 };
    e.quantity += Number(x.quantity || x.qty || 1);
    grouped.set(key, e);
  }
  return [...grouped.values()].map((x) => [x.name, x.size, '×' + x.quantity, x.cheese].filter(Boolean).join(' ')).join(', ') || 'No items';
}

const csvCell = (v: any) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const csvRows = (rows: any[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n');

export default function ReportsScreen() {
  const C = usePosTheme();
  const router = useRouter();
  const { data, profile } = usePos(useShallow((st) => ({ data: st.data, profile: st.profile })));

  const now = new Date();
  const monthStart = localDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
  const today = localDateInput(now);
  // opens on today's sale; any other range is picked below
  const [applied, setApplied] = useState({ from: today, to: today });
  const [preset, setPreset] = useState<'today' | 'yesterday' | '7' | 'month' | 'custom'>('today');
  const [fromText, setFromText] = useState(today);
  const [toText, setToText] = useState(today);
  const [error, setError] = useState('');
  const [openBill, setOpenBill] = useState<string | null>(null);
  const [section, setSection] = useState<'days' | 'top' | 'payments' | 'expenses' | 'bills' | null>(null);
  const [exporting, setExporting] = useState(false);

  const setRange = (from: string, to: string) => {
    setFromText(from);
    setToText(to);
    setError('');
    setApplied({ from, to });
  };
  const pickPreset = (k: typeof preset) => {
    setPreset(k);
    if (k === 'today') setRange(today, today);
    else if (k === 'yesterday') setRange(shiftDay(today, -1), shiftDay(today, -1));
    else if (k === '7') setRange(shiftDay(today, -6), today);
    else if (k === 'month') setRange(monthStart, today);
  };
  // custom range: typed dates apply as soon as both are valid
  const typeDate = (which: 'from' | 'to', v: string) => {
    const from = which === 'from' ? v : fromText;
    const to = which === 'to' ? v : toText;
    if (which === 'from') setFromText(v);
    else setToText(v);
    if (!isDateText(from) || !isDateText(to)) return setError('Type dates as YYYY-MM-DD, e.g. ' + today);
    if (from > to) return setError('The From date must be on or before the To date.');
    setError('');
    setApplied({ from, to });
  };
  const stepDate = (which: 'from' | 'to', days: number) => {
    let from = applied.from;
    let to = applied.to;
    if (which === 'from') from = shiftDay(from, days);
    else to = shiftDay(to, days);
    if (to > today) to = today;
    if (from > to) {
      if (which === 'from') from = to;
      else to = from;
    }
    setRange(from, to);
  };
  const rangeLabel =
    applied.from === applied.to
      ? applied.from === today
        ? 'Today'
        : prettyDay(applied.from)
      : `${prettyDay(applied.from)} – ${prettyDay(applied.to)}`;

  const r = useMemo(() => {
    const orders: any[] = data.orders || [];
    const expenses: any[] = data.expenses || [];
    // Days before archivedBefore are kept on the server only as day totals (data.dailySummaries); any of their
    // orders still on the phone (unpaid ones) are already inside those totals, so they are not counted again.
    const cut = String((data as any).archivedBefore || '');
    const rangeOrders = orders.filter(
      (o) => inDateRange(o.createdAt || o.time, applied.from, applied.to) && !isArchivedDay(localDateInput(o.createdAt || o.time), cut)
    );
    const stored = storedDays(data, applied.from, applied.to);
    const days = dayRows(data, rangeOrders, applied.from, applied.to);
    const active = rangeOrders.filter((o) => o.status !== 'Cancelled');
    const paid = active.filter(isBillSettled);
    const totalBills = active.reduce((n, o) => n + Number(o.total || 0), 0);
    const paidSales = paid.reduce((n, o) => n + Number(o.total || 0), 0);
    const received = active.reduce((n, o) => n + Math.max(0, Number(o.amountPaid ?? (isBillSettled(o) ? o.total : 0)) || 0), 0);
    const due = active.reduce((n, o) => n + Math.max(0, Number(o.total || 0) - Number(o.amountPaid ?? (isBillSettled(o) ? o.total : 0))), 0);
    const periodExpenses = expenses.filter((x) => {
      const date = String(x.date || '').slice(0, 10) || localDateInput(x.createdAt);
      return date && date >= applied.from && date <= applied.to;
    });
    const expenseTotal = periodExpenses.reduce((n, x) => n + Number(x.amount || 0), 0);
    const costsComplete = paid.every((o) => o.recipeCostComplete);
    const estimatedProfit = costsComplete
      ? paid.reduce((n, o) => n + Number(o.subtotal ?? o.total) - Number(o.discount || 0) - Number(o.costOfGoods || 0), 0) - expenseTotal
      : null;

    const items = new Map<string, number>();
    const payments = new Map<string, number>();
    for (const order of active) {
      for (const item of order.items || []) {
        const name = String(item.name || 'Item');
        items.set(name, (items.get(name) || 0) + Number(item.quantity || item.qty || 1));
      }
      const parts =
        Array.isArray(order.paymentParts) && order.paymentParts.length
          ? order.paymentParts
          : Number(order.amountPaid || 0) > 0 || isBillSettled(order)
          ? [{ amount: Number(order.amountPaid ?? order.total) || 0, method: order.paymentMethod || 'Cash' }]
          : [];
      for (const part of parts) {
        const method = part.method || order.paymentMethod || 'Cash';
        payments.set(method, (payments.get(method) || 0) + Number(part.amount || 0));
      }
    }
    for (const d of stored) {
      for (const [name, qty] of Object.entries(d.items || {})) items.set(name, (items.get(name) || 0) + Number(qty || 0));
      for (const [m, amt] of Object.entries(d.payments || {})) payments.set(m, (payments.get(m) || 0) + Number(amt || 0));
    }
    const sum = (f: (d: any) => number) => stored.reduce((n, d) => n + (Number(f(d)) || 0), 0);
    const orderCount = active.length + sum((d) => d.total?.orders);
    const paidCount = paid.length + sum((d) => d.paid?.orders);
    const allBills = totalBills + sum((d) => d.total?.amount);
    const allPaidSales = paidSales + sum((d) => d.paid?.amount);
    const allReceived = received + sum((d) => Object.values(d.payments || {}).reduce((n: number, v: any) => n + Number(v || 0), 0));
    const allDue = due + sum((d) => d.notPaid?.amount);
    const top = [...items.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const byCategory = new Map<string, number>();
    for (const e of periodExpenses) byCategory.set(e.category || 'Other', (byCategory.get(e.category || 'Other') || 0) + Number(e.amount || 0));
    const paidSorted = paid.slice().sort((a, b) => +new Date(b.createdAt || b.time) - +new Date(a.createdAt || a.time));

    return {
      rangeOrders, active, paid, periodExpenses, expenseTotal, estimatedProfit, top, payments, byCategory, paidSorted, days, stored,
      orderCount, paidCount, totalBills: allBills, paidSales: allPaidSales, received: allReceived, due: allDue,
    };
  }, [data, applied]);

  // Website exports an .xlsx; on the phone we share the same five sections as a CSV text file.
  const exportReport = async () => {
    const discount = r.active.reduce((n, o) => n + Number(o.discount || 0), 0);
    const tax = r.active.reduce((n, o) => n + Number(o.taxAmount || 0), 0);
    const gross = r.totalBills;
    const received = r.received;
    const due = r.due;
    const summary = [
      ['Restaurant sales report'], ['Restaurant', profile?.name || 'Restaurant'], ['From', applied.from], ['To', applied.to], [],
      ['Metric', 'Value'],
      ['Orders', r.orderCount], ['Paid bills', r.paidCount],
      ['Gross bill total (INR)', r2(gross)], ['Payments received (INR)', r2(received)], ['Outstanding (INR)', r2(due)],
      ['Discounts (INR)', r2(discount)], ['GST (INR)', r2(tax)], ['Expenses (INR)', r2(r.expenseTotal)],
      ['Estimated profit (INR)', r.estimatedProfit === null ? 'Recipe costs incomplete' : r2(r.estimatedProfit)],
      ['Collected after expenses (INR)', r2(received - r.expenseTotal)],
    ];
    const bills = [
      ['Date', 'Bill ID', 'Service', 'Table', 'Customer', 'Phone', 'Items', 'Subtotal (INR)', 'Discount (INR)', 'GST rate (%)', 'GST (INR)', 'Total (INR)', 'Paid (INR)', 'Due (INR)', 'Payment method', 'Payment status', 'Order status', 'Source', 'External order ID'],
      ...r.rangeOrders.map((o) => [
        localDateInput(o.createdAt || o.time), o.id, o.type, o.table || '', o.customer || 'Walk-in', o.customerPhone || '',
        (o.items || []).map((i: any) => `${i.name}${i.size && i.size !== 'regular' ? ' · ' + i.size : ''} ×${Number(i.quantity || i.qty || 1)}`).join('; '),
        Number(o.subtotal || 0), Number(o.discount || 0), Number(o.taxRate || 0), Number(o.taxAmount || 0), Number(o.total || 0),
        amountPaidOf(o), Math.max(0, Number(o.total || 0) - amountPaidOf(o)), o.paymentMethod || 'Cash', o.payment || 'Pending', o.status || '', o.source || 'POS', o.externalOrderId || '',
      ]),
    ];
    const productMap = new Map<string, any>();
    for (const o of r.active) {
      for (const item of o.items || []) {
        const key = `${item.name || 'Item'}|${item.size || ''}`;
        const x = productMap.get(key) || { name: item.name || 'Item', size: item.size || '', quantity: 0, total: 0 };
        const qty = Number(item.quantity || item.qty || 1);
        x.quantity += qty;
        x.total += Number(item.price || 0) * qty;
        productMap.set(key, x);
      }
    }
    const itemRows = [['Item', 'Portion', 'Quantity sold', 'Sales (INR)'], ...[...productMap.values()].sort((a, b) => b.quantity - a.quantity).map((x) => [x.name, x.size, x.quantity, r2(x.total)])];
    const paymentRows: any[][] = [['Date', 'Bill ID', 'Customer', 'Method', 'Amount (INR)']];
    for (const o of r.active) {
      const parts = Array.isArray(o.paymentParts) && o.paymentParts.length ? o.paymentParts : amountPaidOf(o) > 0 ? [{ amount: amountPaidOf(o), method: o.paymentMethod || 'Cash', createdAt: o.createdAt || o.time }] : [];
      for (const part of parts) paymentRows.push([localDateInput(part.createdAt || o.createdAt || o.time), o.id, o.customer || 'Walk-in', part.method || o.paymentMethod || 'Cash', Number(part.amount || 0)]);
    }
    const expenseRows = [['Date', 'Category', 'Description', 'Paid to', 'Payment method', 'Amount (INR)'], ...r.periodExpenses.map((x) => [localDateInput(x.date || x.createdAt), x.category || '', x.description || x.note || '', x.person || '', x.paymentMethod || '', Number(x.amount || 0)])];

    const csv = [
      `SUMMARY\n${csvRows(summary)}`,
      `DAY BY DAY\n${csvRows([['Date', 'Dine-in orders', 'Dine-in (INR)', 'Takeaway orders', 'Takeaway (INR)', 'Delivery orders', 'Delivery (INR)', 'Total orders', 'Total (INR)', 'Not paid (INR)', 'Detail'], ...r.days.map((d) => [d.date, d.dinein.orders, d.dinein.amount, d.takeaway.orders, d.takeaway.amount, d.delivery.orders, d.delivery.amount, d.total.orders, d.total.amount, d.notPaid.amount, r.stored.includes(d) ? 'Day total only (full bills are in the backup email)' : 'Full bills below'])])}`, `ORDERS\n${csvRows(bills)}`, `ITEM SALES\n${csvRows(itemRows)}`, `PAYMENTS\n${csvRows(paymentRows)}`, `EXPENSES\n${csvRows(expenseRows)}`,
    ].join('\n\n');
    // a real .csv file (opens in Excel / Google Sheets); the BOM makes Excel read ₹ and names correctly
    setExporting(true);
    try {
      const name = `sales-${applied.from}${applied.to !== applied.from ? '_to_' + applied.to : ''}.csv`;
      const f = new File(Paths.cache, name);
      if (f.exists) f.delete();
      f.create();
      await f.write('\uFEFF' + csv.replace(/\n/g, '\r\n'));
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this phone.');
      await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', dialogTitle: 'Save or send the sales report', UTI: 'public.comma-separated-values-text' });
    } catch (e: any) {
      usePos.getState().showToast(e?.message || 'Could not export the report');
    } finally {
      setExporting(false);
    }
  };

  const metrics: [string, string][] = [
    ['Orders', String(r.orderCount)],
    ['Paid bills', String(r.paidCount)],
    ['Received', money(r.received)],
    ['Not paid', money(r.due)],
  ];
  const SECTIONS: { key: NonNullable<typeof section>; label: string }[] = [
    { key: 'days', label: '📅 Day by day' },
    { key: 'top', label: '🔥 Top selling' },
    { key: 'payments', label: '💳 Payments' },
    { key: 'expenses', label: '🧾 Expenses' },
    { key: 'bills', label: '📄 Bill history' },
  ];
  const PRESETS: { key: typeof preset; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
    { key: '7', label: 'Last 7 days' },
    { key: 'month', label: 'This month' },
    { key: 'custom', label: 'From – To' },
  ];

  return (
    <Screen>
      <Header title="Sales report" subtitle={rangeLabel} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {PRESETS.map((p) => <Chip key={p.key} label={p.label} active={preset === p.key} onPress={() => pickPreset(p.key)} />)}
        </ScrollView>

        {preset === 'custom' ? (
          <Card>
            {(['from', 'to'] as const).map((w) => (
              <View key={w} style={{ marginBottom: w === 'from' ? 10 : 0 }}>
                <Text style={[s.label, { color: C.muted }]}>{w === 'from' ? 'From' : 'To'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TouchableOpacity onPress={() => stepDate(w, -1)} style={[s.step, { borderColor: C.border }]} accessibilityLabel={`${w} one day earlier`}>
                    <Text style={[s.stepText, { color: C.ink }]}>‹</Text>
                  </TouchableOpacity>
                  <TextInput
                    value={w === 'from' ? fromText : toText}
                    onChangeText={(v) => typeDate(w, v.trim())}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={C.muted}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                    style={[s.input, { flex: 1, textAlign: 'center', color: C.ink, borderColor: C.border, backgroundColor: C.bg }]}
                  />
                  <TouchableOpacity onPress={() => stepDate(w, 1)} style={[s.step, { borderColor: C.border }]} accessibilityLabel={`${w} one day later`}>
                    <Text style={[s.stepText, { color: C.ink }]}>›</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {error ? <Text style={{ color: C.red, fontFamily: Fonts.medium, fontSize: 12.5, marginTop: 8 }}>{error}</Text> : null}
          </Card>
        ) : null}

        <View style={[s.hero, { backgroundColor: C.red }]}>
          <Text style={s.heroLabel}>{applied.from === today && applied.to === today ? "TODAY'S SALE" : 'SALE · ' + rangeLabel.toUpperCase()}</Text>
          <Text style={s.heroValue}>{money(r.paidSales)}</Text>
          <Text style={s.heroSub}>
            {r.paidCount} paid {r.paidCount === 1 ? 'bill' : 'bills'}{r.due > 0 ? ` · ${money(r.due)} not paid` : ''}
          </Text>
        </View>

        <View style={s.grid}>
          {metrics.map(([label, value]) => (
            <Card key={label} style={s.metric}>
              <Text style={[s.metricLabel, { color: C.muted }]}>{label}</Text>
              <Text style={[s.metricValue, { color: label === 'Not paid' && r.due > 0 ? C.red : C.ink }]}>{value}</Text>
            </Card>
          ))}
        </View>

        <PrimaryButton label={exporting ? 'Preparing file…' : '⬇  Export to Excel (CSV)'} onPress={exportReport} disabled={exporting} />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SECTIONS.map((x) => (
            <Chip key={x.key} label={x.label} active={section === x.key} onPress={() => setSection(section === x.key ? null : x.key)} style={{ flexGrow: 1, alignItems: 'center' }} />
          ))}
        </View>

        {section === 'days' ? (
        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Day by day</Text>
          <Text style={[s.sub, { color: C.muted }]}>Dine-in, takeaway and delivery totals for each day</Text>
          {r.days.length ? (
            r.days.map((d) => (
              <View key={d.date} style={[s.billRow, { borderColor: C.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ flex: 1, fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{prettyDay(d.date)}</Text>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{money(d.total.amount)}</Text>
                </View>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 3 }}>
                  Dine-in {money(d.dinein.amount)} · Takeaway {money(d.takeaway.amount)} · Delivery {money(d.delivery.amount)}
                </Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 1 }}>
                  {d.total.orders} {d.total.orders === 1 ? 'order' : 'orders'}
                  {d.notPaid.amount > 0 ? ` · ${money(d.notPaid.amount)} not paid` : ''}
                  {r.stored.includes(d) ? ' · day total only' : ''}
                </Text>
              </View>
            ))
          ) : (
            <Empty title="No orders in this date range." />
          )}
          {r.stored.length ? (
            <Text style={[s.sub, { color: C.muted, marginTop: 8 }]}>Days marked “day total only” are older than 30 days. Their full bills are in the daily backup emails.</Text>
          ) : null}
        </Card>
        ) : null}

        {section === 'top' ? (
        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Bestselling items</Text>
          <Text style={[s.sub, { color: C.muted }]}>Quantities in the selected date range</Text>
          {r.top.length ? r.top.map(([name, qty], i) => <Line key={name} a={`${i + 1}. ${name}`} b={`${qty} sold`} />) : <Empty title="No orders in this date range." />}
        </Card>
        ) : null}

        {section === 'payments' ? (
        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Payment collection</Text>
          <Text style={[s.sub, { color: C.muted }]}>Payments received by method · selected dates</Text>
          {r.payments.size ? [...r.payments.entries()].sort((a, b) => b[1] - a[1]).map(([m, t]) => <Line key={m} a={m} b={money(t)} />) : <Empty title="No payments recorded in this date range." />}
          <Line a="Bill total" b={money(r.totalBills)} />
          <Line a="Recorded expenses" b={money(r.expenseTotal)} />
          <View style={[s.line, { borderColor: C.border }]}>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, flex: 1 }}>Estimated profit</Text>
            {r.estimatedProfit === null ? (
              <TouchableOpacity onPress={() => router.push('/admin/menu' as any)}>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12.5, color: C.red }}>Add recipe costs →</Text>
              </TouchableOpacity>
            ) : (
              <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{money(r.estimatedProfit)}</Text>
            )}
          </View>
          <Text style={[s.sub, { color: C.muted, marginTop: 8 }]}>Profit estimate = settled sales before GST − recipe costs − recorded expenses. Add recipe quantities to menu items to complete this estimate.</Text>
        </Card>
        ) : null}

        {section === 'expenses' ? (
        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Expenses by category</Text>
          <Text style={[s.sub, { color: C.muted }]}>{r.periodExpenses.length} expense records in the selected range</Text>
          {r.byCategory.size ? [...r.byCategory.entries()].map(([c, t]) => <Line key={c} a={c} b={money(t)} />) : <Empty title="No expenses recorded for these dates." />}
        </Card>
        ) : null}

        {section === 'bills' ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={[s.h2, { color: C.ink }]}>Paid bill history</Text>
              <Text style={[s.sub, { color: C.muted }]}>Settled bills stay here for reporting and reprints.</Text>
            </View>
            <View style={[s.badge, { backgroundColor: C.greenSoft }]}><Text style={{ color: C.green, fontFamily: Fonts.semiBold, fontSize: 12 }}>{r.paid.length} paid</Text></View>
          </View>
          {r.paidSorted.length ? (
            r.paidSorted.map((o) => {
              const open = openBill === String(o.id);
              const date = new Date(o.createdAt || o.time).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
              return (
                <View key={String(o.id)} style={[s.billRow, { borderColor: C.border }]}>
                  <TouchableOpacity activeOpacity={0.9} onPress={() => setOpenBill(open ? null : String(o.id))} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{o.id}</Text>
                      <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted }}>{date} · {o.type}{o.table ? ' / ' + o.table : ''}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{money(o.total)}</Text>
                      <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted }}>{o.paymentMethod || 'Cash'}</Text>
                    </View>
                    <Text style={{ color: C.muted, fontSize: 16, marginLeft: 8 }}>{open ? '⌃' : '⌄'}</Text>
                  </TouchableOpacity>
                  {open && (
                    <View style={{ marginTop: 10, gap: 8 }}>
                      <View><Text style={[s.small, { color: C.muted }]}>Customer</Text><Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink }}>{o.customer || 'Walk-in'}{o.customerPhone ? ' · ' + o.customerPhone : ''}</Text></View>
                      <View><Text style={[s.small, { color: C.muted }]}>Items</Text><Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>{itemSummary(o)}</Text></View>
                      <SecondaryButton label="Print bill" onPress={() => router.push({ pathname: '/bill/[orderNo]', params: { orderNo: String(orderNoOf(o)) } } as any)} />
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <Empty title="No paid bills in this date range." />
          )}
        </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Line({ a, b }: { a: string; b: string }) {
  const C = usePosTheme();
  return (
    <View style={[s.line, { borderColor: C.border }]}>
      <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, flex: 1 }}>{a}</Text>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{b}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: Fonts.medium, fontSize: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { width: '48%', flexGrow: 1 },
  metricLabel: { fontFamily: Fonts.regular, fontSize: 12 },
  metricValue: { fontFamily: Fonts.bold, fontSize: 20, marginTop: 4 },
  h2: { fontFamily: Fonts.bold, fontSize: 16 },
  sub: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 2, marginBottom: 6 },
  small: { fontFamily: Fonts.regular, fontSize: 11 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  step: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: Fonts.bold, fontSize: 20, marginTop: -2 },
  hero: { borderRadius: 20, paddingVertical: 20, paddingHorizontal: 18 },
  heroLabel: { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.85)' },
  heroValue: { fontFamily: Fonts.bold, fontSize: 34, color: '#fff', marginTop: 4 },
  heroSub: { fontFamily: Fonts.regular, fontSize: 12.5, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  billRow: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
