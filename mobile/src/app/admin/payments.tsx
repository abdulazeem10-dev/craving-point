import { useState } from 'react';
import { View, Text, TextInput, ScrollView, TextInputProps } from 'react-native';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { money, orderLinesSummary, formatClock, sameOrder } from '../../pos/helpers';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Chip, Empty, Sheet } from '../../pos/ui';
import { useShallow } from 'zustand/react/shallow';

const STATUSES = ['Held', 'Received', 'Preparing', 'Ready', 'Served', 'Delivered', 'Cancelled'];

function Field({ label, value, onChangeText, ...rest }: { label: string; value: string; onChangeText: (t: string) => void } & TextInputProps) {
  const C = usePosTheme();
  return (
    <View style={{ marginBottom: 12, flex: 1 }}>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted, marginBottom: 4 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={C.muted}
        style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, backgroundColor: C.bg, borderColor: C.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}
        {...rest}
      />
    </View>
  );
}

const featureEnabled = (profile: any, k: string) => !profile?.features || profile.features[k] !== false;
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function AdminPayments() {
  const C = usePosTheme();
  const { data, profile, commit, req, showToast, rev } = usePos(useShallow((st) => ({ data: st.data, profile: st.profile, commit: st.commit, req: st.req, showToast: st.showToast, rev: st.rev })));
  void rev;
  const isStaff = profile?.role === 'restaurant_staff';
  const canManage = (k: string) => !isStaff || profile?.permissions?.includes(k);
  const canPay = featureEnabled(profile, 'payments') && canManage('payments');
  const orders: any[] = (Array.isArray(data.orders) ? data.orders : []).slice().sort((a: any, b: any) => +new Date(b.createdAt || b.time) - +new Date(a.createdAt || a.time));

  const [upiId, setUpiId] = useState<string>(profile?.upiId || '');
  const [upiName, setUpiName] = useState<string>(profile?.upiName || '');
  const [savingUpi, setSavingUpi] = useState(false);
  const [search, setSearch] = useState('');

  const [settle, setSettle] = useState<any | null>(null);
  const [method, setMethod] = useState<'Cash' | 'UPI' | 'Split (Cash + UPI)'>('Cash');
  const [amount, setAmount] = useState('');
  const [splitCash, setSplitCash] = useState('0');
  const [splitUpi, setSplitUpi] = useState('0');
  const [settleError, setSettleError] = useState('');

  const [change, setChange] = useState<any | null>(null);
  const [changeMethods, setChangeMethods] = useState<string[]>([]);
  const [statusOrder, setStatusOrder] = useState<any | null>(null);

  const list = orders.filter(
    (o) => !search || `${o.id} ${o.externalOrderId || ''} ${o.source || 'POS'} ${o.customer || ''} ${o.customerPhone || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  const saveUpi = async () => {
    setSavingUpi(true);
    try {
      const saved = await req('/payment-settings', { method: 'PUT', body: JSON.stringify({ upiId: upiId.trim(), upiName: upiName.trim() }) });
      usePos.setState((st) => ({ profile: { ...st.profile, upiId: saved.upiId, upiName: saved.upiName } }));
      showToast('UPI details saved.');
    } catch (e: any) {
      showToast(e.message);
    } finally {
      setSavingUpi(false);
    }
  };

  const dueOf = (o: any) => Math.max(0, Number(o.total || 0) - Number(o.amountPaid || 0));

  const openSettle = (o: any) => {
    if (dueOf(o) <= 0) { commit((d) => { const cur = sameOrder(d, o); if (cur) cur.payment = 'Paid'; }); return; }
    setSettle(o); setMethod('Cash'); setAmount(String(dueOf(o))); setSplitCash('0'); setSplitUpi('0'); setSettleError('');
  };

  const isSplit = method === 'Split (Cash + UPI)';
  const received = isSplit ? Math.max(0, Number(splitCash) || 0) + Math.max(0, Number(splitUpi) || 0) : Math.max(0, Number(amount) || 0);
  const due = settle ? dueOf(settle) : 0;
  const balance = Math.max(0, due - received);
  const changeBack = Math.max(0, received - due);

  const recordPayment = async () => {
    const o = settle;
    if (!o) return;
    const tenders = (isSplit
      ? [{ method: 'Cash', amount: round2(Number(splitCash) || 0) }, { method: 'UPI', amount: round2(Number(splitUpi) || 0) }]
      : [{ method, amount: round2(Number(amount) || 0) }]
    ).filter((t) => t.amount > 0);
    const got = tenders.reduce((n, t) => n + t.amount, 0);
    if (got <= 0) { setSettleError('Enter an amount greater than zero.'); return; }
    const nonCash = tenders.filter((t) => t.method !== 'Cash').reduce((n, t) => n + t.amount, 0);
    if (nonCash > due) { setSettleError('Non-cash payments cannot exceed the balance due.'); return; }
    tenders.sort((a, b) => Number(a.method === 'Cash') - Number(b.method === 'Cash'));
    setSettle(null); // close first so a second tap cannot record the payment twice
    const ok = await commit((d) => {
      const o = sameOrder(d, settle);
      if (!o) return;
      const due = dueOf(o);
      let remaining = due;
      let totalChange = 0;
      o.paymentParts = o.paymentParts || [];
      for (const t of tenders) {
        const applied = Math.min(t.amount, remaining);
        const ch = t.method === 'Cash' ? Math.max(0, t.amount - applied) : 0;
        remaining -= applied;
        totalChange += ch;
        o.paymentParts.push({ amount: applied, method: t.method, change: ch, createdAt: new Date().toISOString() });
      }
      const applied = Math.min(got, due);
      o.amountPaid = Math.min(Number(o.total || 0), Number(o.amountPaid || 0) + applied);
      const bal = Math.max(0, Number(o.total || 0) - o.amountPaid);
      o.payment = bal <= 0.01 ? 'Paid' : 'Partial';
      if (o.payment === 'Paid') { o.paid = true; o.posStatus = 'closed'; o.closedAt = o.closedAt || new Date().toISOString(); delete o.paidOpen; delete o.unpaidClosed; }
      o.change = totalChange;
      const methods = [...new Set(o.paymentParts.map((x: any) => x.method))];
      o.paymentMethod = methods.length > 1 ? 'Split' : methods[0];
    });
    if (ok) {
      setSettle(null);
      showToast(balance ? `Partial payment recorded · ${money(balance)} due` : changeBack ? `Paid · return ${money(changeBack)}` : 'Bill settled');
    }
  };

  const openChange = (o: any) => {
    const parts: any[] = Array.isArray(o.paymentParts) ? o.paymentParts : [];
    if (o.paymentMethod === 'Split' && !parts.length) { showToast('This older split bill has no tender details to edit.'); return; }
    const p = parts.length ? parts : [{ amount: Number(o.amountPaid ?? o.total) || 0, method: o.paymentMethod || 'Cash' }];
    if (!p.length || p.some((x) => !Number(x.amount))) { showToast('This bill has no recorded payment amount to edit.'); return; }
    setChange(o);
    setChangeMethods(p.map((x) => String(x.method || o.paymentMethod || 'Cash')));
  };

  const saveChange = async () => {
    const o = change;
    if (!o) return;
    setChange(null);
    const ok = await commit((d) => {
      const o = sameOrder(d, change);
      if (!o) return;
      const parts: any[] = Array.isArray(o.paymentParts) && o.paymentParts.length
        ? o.paymentParts
        : [{ amount: Number(o.amountPaid ?? o.total) || 0, method: o.paymentMethod || 'Cash', createdAt: o.createdAt }];
      parts.forEach((p, i) => { p.method = changeMethods[i] || p.method; });
      o.paymentParts = parts;
      const methods = [...new Set(parts.map((x) => x.method))];
      o.paymentMethod = methods.length > 1 ? 'Split' : methods[0];
    });
    if (ok) showToast('Payment method updated');
  };

  const setStatus = async (target: any, status: string) => {
    const ok = await commit((d) => {
      const o = sameOrder(d, target);
      if (!o) return;
      const wasCancelled = o.status === 'Cancelled' || o.posStatus === 'cancelled';
      o.status = status;
      if (status === 'Cancelled') { o.posStatus = 'cancelled'; o.closedAt = o.closedAt || new Date().toISOString(); }
      else if (wasCancelled) {
        // brought back from Cancelled: paid bills go to Closed, unpaid ones back to the active orders
        const paid = o.paid === true || o.payment === 'Paid';
        o.posStatus = paid ? 'closed' : 'active';
        o.closedAt = paid ? o.closedAt || new Date().toISOString() : null;
        delete o.paidOpen;
        delete o.unpaidClosed;
      }
    });
    if (ok) setStatusOrder(null);
  };

  const changeParts = change ? (Array.isArray(change.paymentParts) && change.paymentParts.length ? change.paymentParts : [{ amount: Number(change.amountPaid ?? change.total) || 0 }]) : [];

  return (
    <Screen>
      <Header title="Payments & bills" subtitle="Track paid and outstanding bills." />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 12 }} keyboardShouldPersistTaps="handled">
        {profile?.role === 'restaurant_admin' && (
          <Card>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink }}>UPI payment requests</Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 4, marginBottom: 12 }}>
              Save this restaurant’s UPI details to generate a QR for the exact bill amount. Payment must be confirmed in your UPI app; no gateway is connected.
            </Text>
            <View style={{ flexDirection: 'row' }}>
              <Field label="Restaurant UPI ID" value={upiId} onChangeText={setUpiId} placeholder="restaurant@bank" autoCapitalize="none" autoCorrect={false} />
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Field label="Payee name shown to customer" value={upiName} onChangeText={setUpiName} placeholder="Restaurant name" maxLength={80} />
            </View>
            <PrimaryButton label={savingUpi ? 'Saving…' : 'Save UPI details'} disabled={savingUpi} onPress={saveUpi} />
          </Card>
        )}

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search bill, customer or channel ID…"
          placeholderTextColor={C.muted}
          style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 }}
        />

        {list.length === 0 ? (
          <Empty title="No orders yet." />
        ) : (
          list.map((o) => {
            const paid = o.payment === 'Paid';
            const paidAmt = Number(o.amountPaid || (paid ? o.total : 0));
            return (
              <Card key={o.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{o.id}{o.source && o.source !== 'POS' ? `  · ${o.source}` : ''}</Text>
                    <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>
                      {o.type}{o.table ? ` / ${o.table}` : ''} · {formatClock(o.createdAt || o.time)}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink }}>{money(o.total)}</Text>
                </View>
                <Text numberOfLines={2} style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, marginTop: 6 }}>{orderLinesSummary(o)}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
                  <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: paid ? C.greenSoft : '#fef3c7' }}>
                    <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: paid ? C.green : '#b45309' }}>{o.payment}</Text>
                  </View>
                  <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: o.status === 'Ready' ? C.greenSoft : C.redSoft }}>
                    <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: o.status === 'Ready' ? C.green : C.red }}>{o.status}</Text>
                  </View>
                  {paidAmt > 0 && !paid ? <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted }}>Paid {money(paidAmt)}</Text> : null}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {!paid && canPay ? <PrimaryButton label="Settle" onPress={() => openSettle(o)} style={{ paddingVertical: 8, paddingHorizontal: 16 }} /> : null}
                  {paidAmt > 0 && canPay ? <SecondaryButton label="Change method" onPress={() => openChange(o)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} /> : null}
                  {canManage('orders') ? <SecondaryButton label="Status" onPress={() => setStatusOrder(o)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} /> : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <Sheet visible={!!settle} onClose={() => setSettle(null)} title="Settle bill">
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 10 }}>Record a full or partial payment.</Text>
          <View style={{ backgroundColor: C.bg, borderRadius: 14, padding: 14, marginBottom: 14 }}>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>Balance due</Text>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 24, color: C.ink }}>{money(due)}</Text>
          </View>
          <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted, marginBottom: 6 }}>Payment method</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {(['Cash', 'UPI', 'Split (Cash + UPI)'] as const).map((m) => <Chip key={m} label={m} active={method === m} onPress={() => setMethod(m)} />)}
          </View>
          {isSplit ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Cash (₹)" value={splitCash} onChangeText={setSplitCash} keyboardType="decimal-pad" />
              <Field label="UPI / online (₹)" value={splitUpi} onChangeText={setSplitUpi} keyboardType="decimal-pad" />
            </View>
          ) : (
            <View style={{ flexDirection: 'row' }}>
              <Field label="Amount received (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
            </View>
          )}
          <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.ink }}>
            {changeBack ? `Change to return: ${money(changeBack)}` : `Remaining after payment: ${money(balance)}`}
          </Text>
          {settleError ? <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.red, marginTop: 6 }}>{settleError}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <SecondaryButton label="Close" onPress={() => setSettle(null)} style={{ flex: 1 }} />
            <PrimaryButton label="Record payment" onPress={recordPayment} style={{ flex: 1.5 }} />
          </View>
        </ScrollView>
      </Sheet>

      <Sheet visible={!!change} onClose={() => setChange(null)} title="Change payment method">
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 10 }}>Bill {change?.id} · amounts will stay the same.</Text>
        {changeParts.map((p: any, i: number) => (
          <View key={i} style={{ marginBottom: 12 }}>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted, marginBottom: 6 }}>Payment {changeParts.length > 1 ? i + 1 : ''} · {money(p.amount)}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['Cash', 'UPI'].map((m) => (
                <Chip key={m} label={m} active={changeMethods[i] === m} onPress={() => setChangeMethods((cur) => cur.map((x, j) => (j === i ? m : x)))} />
              ))}
            </View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          <SecondaryButton label="Cancel" onPress={() => setChange(null)} style={{ flex: 1 }} />
          <PrimaryButton label="Save" onPress={saveChange} style={{ flex: 1.5 }} />
        </View>
      </Sheet>

      <Sheet visible={!!statusOrder} onClose={() => setStatusOrder(null)} title={`Status · ${statusOrder?.id || ''}`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {STATUSES.map((st) => <Chip key={st} label={st} active={statusOrder?.status === st} onPress={() => statusOrder && setStatus(statusOrder, st)} />)}
        </View>
      </Sheet>
    </Screen>
  );
}
