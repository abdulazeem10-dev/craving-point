import { useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet } from 'react-native';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { money } from '../../pos/helpers';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Chip, Empty } from '../../pos/ui';
import { useShallow } from 'zustand/react/shallow';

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
const isDateText = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(new Date(v + 'T00:00:00').getTime());

const METHODS = ['All', 'Cash', 'UPI', 'Other'];
const STATUSES = ['All', 'Paid', 'Part-paid', 'Unpaid', 'Top-up', 'Withdrawal', 'Expense'];

type Row = { date: string; bill: string; description: string; method: string; total: number; paid: number; due: number; status: string };

export default function CashFlowScreen() {
  const C = usePosTheme();
  const { data, commit, showToast } = usePos(useShallow((st) => ({ data: st.data, commit: st.commit, showToast: st.showToast })));

  const today = localDateInput(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [range, setRange] = useState({ from: today, to: today });
  const [method, setMethod] = useState('All');
  const [status, setStatus] = useState('All');
  const [error, setError] = useState('');

  const [kind, setKind] = useState<'topup' | 'withdrawal'>('topup');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const update = () => {
    if (!from || !to || !isDateText(from) || !isDateText(to)) return setError('Choose both start and end dates (YYYY-MM-DD).');
    if (from > to) return setError('The start date must be on or before the end date.');
    setError('');
    setRange({ from, to });
  };

  const c = useMemo(() => {
    const inRange = (v: any) => inDateRange(v, range.from, range.to);
    const orders: any[] = data.orders || [];
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const orderRange = activeOrders.filter((o) => inRange(o.createdAt || o.time));
    const movements: any[] = (data.cashMovements || []).filter((x: any) => inRange(x.date || x.createdAt));
    const expenses: any[] = (data.expenses || []).filter((x: any) => inRange(x.date || x.createdAt));

    const tenders: { order: any; amount: number; method: string }[] = [];
    for (const order of activeOrders) {
      const paid = Math.min(Number(order.total || 0), Math.max(0, Number(order.amountPaid ?? (order.payment === 'Paid' ? order.total : 0))));
      const parts =
        Array.isArray(order.paymentParts) && order.paymentParts.length
          ? order.paymentParts
          : paid > 0
          ? [{ amount: paid, method: order.paymentMethod || 'Cash', createdAt: order.createdAt || order.time }]
          : [];
      for (const part of parts) {
        if (inRange(part.createdAt || order.createdAt || order.time)) {
          tenders.push({ order, amount: Number(part.amount || 0), method: part.method || order.paymentMethod || 'Cash' });
        }
      }
    }
    const byMethod = (m: string) => tenders.filter((x) => String(x.method).toLowerCase() === m.toLowerCase()).reduce((n, x) => n + x.amount, 0);
    const cash = byMethod('Cash');
    const upi = byMethod('UPI');
    // Card is no longer offered; old card payments are counted under Other
    const other = tenders.filter((x) => !['cash', 'upi'].includes(String(x.method).toLowerCase())).reduce((n, x) => n + x.amount, 0);
    const totalCollected = cash + upi + other;
    const unpaid = orderRange.reduce((n, o) => n + Math.max(0, Number(o.total || 0) - Number(o.amountPaid ?? (o.payment === 'Paid' ? o.total : 0))), 0);
    const topups = movements.filter((x) => x.kind === 'topup').reduce((n, x) => n + Number(x.amount || 0), 0);
    const withdrawals = movements.filter((x) => x.kind === 'withdrawal').reduce((n, x) => n + Number(x.amount || 0), 0);
    const cashExpenses = expenses.filter((x) => String(x.paymentMethod || 'Cash').toLowerCase() === 'cash').reduce((n, x) => n + Number(x.amount || 0), 0);

    const rows: Row[] = orderRange.map((order) => {
      const paid = Math.min(Number(order.total || 0), Math.max(0, Number(order.amountPaid ?? (order.payment === 'Paid' ? order.total : 0))));
      const methods = [...new Set(tenders.filter((x) => x.order.id === order.id).map((x) => x.method))];
      const total = Number(order.total || 0);
      return {
        date: localDateInput(order.createdAt || order.time), bill: String(order.id), description: order.customer || 'Walk-in',
        method: methods.join(', ') || order.paymentMethod || 'Unpaid', total, paid, due: Math.max(0, total - paid),
        status: paid >= total && total > 0 ? 'Paid' : paid > 0 ? 'Part-paid' : 'Unpaid',
      };
    });
    for (const m of movements) {
      rows.push({ date: m.date || localDateInput(m.createdAt), bill: 'Cash movement', description: (m.kind === 'topup' ? 'Top-up · ' : 'Withdrawal · ') + (m.note || ''), method: 'Cash', total: 0, paid: Number(m.amount || 0), due: 0, status: m.kind === 'topup' ? 'Top-up' : 'Withdrawal' });
    }
    for (const e of expenses) {
      rows.push({ date: e.date || localDateInput(e.createdAt), bill: 'Expense', description: e.description || e.note || e.category || 'Cash expense', method: e.paymentMethod || 'Cash', total: 0, paid: Number(e.amount || 0), due: 0, status: 'Expense' });
    }
    const shown = rows
      .filter((row) => {
        const rowMethods = row.method.toLowerCase().split(', ');
        const methodMatch = method === 'All' || (method === 'Other' ? rowMethods.some((m) => !['cash', 'upi'].includes(m)) : rowMethods.includes(method.toLowerCase()));
        const statusMatch = status === 'All' || row.status === status;
        return methodMatch && statusMatch;
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    return { cash, upi, other, totalCollected, unpaid, topups, withdrawals, cashExpenses, shown };
  }, [data.orders, data.cashMovements, data.expenses, range, method, status]);

  const saveMovement = async () => {
    const amt = Number(amount);
    const reason = note.trim();
    if (!(amt > 0) || !reason) return showToast('Enter an amount and a reason.');
    const ok = await commit((d) => {
      d.cashMovements = d.cashMovements || [];
      d.cashMovements.push({ id: 'CASH' + Date.now(), kind, amount: amt, note: reason, date: localDateInput(new Date()), createdAt: new Date().toISOString() });
    });
    setAmount('');
    setNote('');
    showToast(ok ? 'Cash movement recorded.' : 'Cash movement saved on this phone.');
  };

  const metrics: [string, number][] = [
    ['Total collected', c.totalCollected], ['Cash received', c.cash], ['UPI received', c.upi], 
    ['Other received', c.other], ['Unpaid balance', c.unpaid], ['Cash top-ups', c.topups], ['Withdrawals', c.withdrawals],
    ['Cash expenses', c.cashExpenses], ['Drawer movement', c.cash + c.topups - c.withdrawals - c.cashExpenses],
  ];

  return (
    <Screen>
      <Header title="Cash flow" subtitle="Choose any dates to review collections and cash movements." />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Card>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={[s.label, { color: C.muted }]}>From</Text>
              <TextInput value={from} onChangeText={setFrom} placeholder="YYYY-MM-DD" placeholderTextColor={C.muted} style={[s.input, { color: C.ink, borderColor: C.border, backgroundColor: C.bg }]} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.label, { color: C.muted }]}>To</Text>
              <TextInput value={to} onChangeText={setTo} placeholder="YYYY-MM-DD" placeholderTextColor={C.muted} style={[s.input, { color: C.ink, borderColor: C.border, backgroundColor: C.bg }]} />
            </View>
          </View>
          <Text style={[s.label, { color: C.muted, marginTop: 12 }]}>Payment method</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {METHODS.map((m) => <Chip key={m} label={m} active={method === m} onPress={() => setMethod(m)} />)}
          </ScrollView>
          <Text style={[s.label, { color: C.muted, marginTop: 12 }]}>Payment status</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {STATUSES.map((m) => <Chip key={m} label={m} active={status === m} onPress={() => setStatus(m)} />)}
          </ScrollView>
          {error ? <Text style={{ color: C.red, fontFamily: Fonts.medium, fontSize: 12.5, marginTop: 8 }}>{error}</Text> : null}
          <PrimaryButton label="Update cash flow" onPress={update} style={{ marginTop: 12 }} />
        </Card>

        <View style={s.grid}>
          {metrics.map(([label, value]) => (
            <Card key={label} style={s.metric}>
              <Text style={[s.metricLabel, { color: C.muted }]}>{label}</Text>
              <Text style={[s.metricValue, { color: C.ink }]}>{money(value)}</Text>
            </Card>
          ))}
        </View>

        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Payments by method</Text>
          <Text style={[s.sub, { color: C.muted }]}>Payments received {range.from} through {range.to}</Text>
          {([['Cash', c.cash], ['UPI', c.upi], ['Other', c.other]] as [string, number][]).map(([name, value]) => (
            <View key={name} style={[s.line, { borderColor: C.border }]}>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, flex: 1 }}>{name}</Text>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{money(value)}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Transactions</Text>
          <Text style={[s.sub, { color: C.muted }]}>{c.shown.length} records · selected dates and filters</Text>
          {c.shown.length ? (
            c.shown.map((row, i) => {
              const good = row.status === 'Paid' || row.status === 'Top-up';
              return (
                <View key={row.bill + i} style={[s.txn, { borderColor: C.border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink, flex: 1 }}>{row.bill}</Text>
                    <View style={[s.badge, { backgroundColor: good ? C.greenSoft : C.redSoft }]}>
                      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: good ? C.green : C.red }}>{row.status}</Text>
                    </View>
                  </View>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, marginTop: 2 }}>{row.date} · {row.description} · {row.method}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 8 }}>
                    <Cell label="BILL TOTAL" value={row.total ? money(row.total) : '—'} />
                    <Cell label="PAID / MOVEMENT" value={money(row.paid)} />
                    <Cell label="UNPAID" value={row.total ? money(row.due) : '—'} />
                  </View>
                </View>
              );
            })
          ) : (
            <Empty title="No transactions match these dates and filters." />
          )}
        </Card>

        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Record cash movement</Text>
          <Text style={[s.label, { color: C.muted, marginTop: 8 }]}>Movement</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Cash top-up" active={kind === 'topup'} onPress={() => setKind('topup')} />
            <Chip label="Withdrawal" active={kind === 'withdrawal'} onPress={() => setKind('withdrawal')} />
          </View>
          <Text style={[s.label, { color: C.muted, marginTop: 12 }]}>Amount (₹)</Text>
          <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={C.muted} style={[s.input, { color: C.ink, borderColor: C.border, backgroundColor: C.bg }]} />
          <Text style={[s.label, { color: C.muted, marginTop: 12 }]}>Reason</Text>
          <TextInput value={note} onChangeText={setNote} maxLength={120} placeholder="e.g. Opening cash or bank deposit" placeholderTextColor={C.muted} style={[s.input, { color: C.ink, borderColor: C.border, backgroundColor: C.bg }]} />
          <PrimaryButton label="Save movement" onPress={saveMovement} style={{ marginTop: 14 }} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  const C = usePosTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 10, color: C.muted, letterSpacing: 0.4 }}>{label}</Text>
      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13.5, color: C.ink, marginTop: 1 }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: Fonts.medium, fontSize: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { width: '48%', flexGrow: 1 },
  metricLabel: { fontFamily: Fonts.regular, fontSize: 12 },
  metricValue: { fontFamily: Fonts.bold, fontSize: 19, marginTop: 4 },
  h2: { fontFamily: Fonts.bold, fontSize: 16 },
  sub: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 2, marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  txn: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
