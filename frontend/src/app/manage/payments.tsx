import { withManagementLock } from '../../components/ManagementLock';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, View } from 'react-native';

import { api, messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { Chip, ChipRow, EmptyText, ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { CancelledChip, PaidChip } from '../../components/PaidToggle';
import { PopCard } from '../../components/PopCard';
import { Segmented } from '../../components/Segmented';
import { Txt } from '../../components/Txt';
import { isOwner, useProfile } from '../../store/access';
import { currentToken } from '../../store/authStore';
import { dueOf, orderPlace, useOrderStore, type Order } from '../../store/orderStore';
import { showToast } from '../../store/toastStore';
import { useDocStore } from '../../sync/docStore';
import { colors, themedStyles } from '../../theme';
import { formatDate, formatRupees, formatTime } from '../../utils/format';

type Filter = 'all' | 'due' | 'paid' | 'cancelled';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'due', label: 'Not paid' },
  { key: 'paid', label: 'Paid' },
  { key: 'cancelled', label: 'Cancelled' },
];
const PER_PAGE = 30;

/** An open table pays at checkout, not here. */
const canPay = (o: Order) => dueOf(o) > 0 && (o.status === 'closed' || (o.status === 'active' && o.type !== 'dinein'));
/** An old split bill without its parts cannot be corrected: nobody knows which amount was which. */
const canChange = (o: Order) => o.status !== 'cancelled' && o.amountPaid > 0 && (o.parts.length > 0 || o.method !== 'Split');

const matches = (o: Order, f: Filter) =>
  f === 'all' ||
  (f === 'cancelled' ? o.status === 'cancelled' : o.status !== 'cancelled' && (f === 'paid' ? o.paid : canPay(o)));

/** Every bill, newest first: take a full, part or split payment, or correct how one was paid. And the UPI details. */
function PaymentsScreen() {
  const profile = useProfile();
  const orders = useOrderStore((s) => s.orders);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PER_PAGE);
  const [settling, setSettling] = useState<Order | null>(null);
  const [changing, setChanging] = useState<Order | null>(null);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, '');
    return orders
      .filter((o) => o.lines.length > 0 && matches(o, filter))
      .filter(
        (o) =>
          !q ||
          String(o.no).startsWith(q) ||
          `${o.customer?.name ?? ''} ${o.customer?.phone ?? ''} ${orderPlace(o)}`.toLowerCase().includes(q),
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [orders, filter, search]);

  return (
    <ManageScreen title="Payments & bills" subtitle="Paid and not paid bills">
      {isOwner(profile) ? <UpiDetails /> : null}

      <TextField
        label="Search bills"
        hideLabel
        icon="search"
        value={search}
        onChangeText={setSearch}
        placeholder="Order number, customer or table"
        autoCorrect={false}
      />
      <ChipRow label="Show">
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            selected={filter === f.key}
            onPress={() => {
              setFilter(f.key);
              setShown(PER_PAGE);
            }}
          />
        ))}
      </ChipRow>

      <Panel>
        {list.length === 0 ? <EmptyText>No bills here.</EmptyText> : null}
        <View>
          {list.slice(0, shown).map((o, i) => (
            <View key={o.no} style={[styles.bill, i > 0 && styles.divider]}>
              <Pressable
                onPress={() => router.push({ pathname: '/order/[no]', params: { no: String(o.no) } })}
                accessibilityRole="button"
                accessibilityLabel={`Order ${o.no}, ${orderPlace(o)}, ${formatRupees(o.total)}. Show the bill`}
                style={({ pressed }) => [styles.line, pressed && { backgroundColor: colors.redTint }]}
              >
                <View style={styles.flex}>
                  <Txt size={15} weight="semibold" numberOfLines={1} tabular>
                    #{o.no} · {[orderPlace(o), o.customer?.name].filter(Boolean).join(' · ')}
                  </Txt>
                  <Txt size={12} color={colors.muted} tabular>
                    {formatDate(o.createdAt)}, {formatTime(o.createdAt)}
                    {o.amountPaid > 0 ? ` · ${methodText(o)}` : ''}
                    {o.status === 'active' ? ' · still open' : ''}
                  </Txt>
                  {o.amountPaid > 0 && canPay(o) ? (
                    <Txt size={12} weight="medium" color={colors.amber} tabular>
                      {formatRupees(o.amountPaid)} paid, {formatRupees(dueOf(o))} due
                    </Txt>
                  ) : null}
                </View>
                {o.status === 'cancelled' ? <CancelledChip /> : <PaidChip paid={o.paid} />}
                <Txt size={15} weight="semibold" tabular>
                  {formatRupees(o.total)}
                </Txt>
              </Pressable>
              {canPay(o) || canChange(o) ? (
                <View style={styles.actions}>
                  {canPay(o) ? (
                    <AppButton label="Take payment" height={44} fontSize={14} onPress={() => setSettling(o)} style={styles.flex} />
                  ) : null}
                  {canChange(o) ? (
                    <AppButton
                      label="Change Cash / UPI"
                      variant="outline"
                      height={44}
                      fontSize={14}
                      onPress={() => setChanging(o)}
                      style={styles.flex}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          ))}
        </View>
        {list.length > shown ? (
          <AppButton
            label={`Show more (${list.length - shown} left)`}
            variant="light"
            height={46}
            fontSize={14}
            onPress={() => setShown((n) => n + PER_PAGE)}
          />
        ) : null}
      </Panel>

      {settling ? <SettleSheet order={settling} onClose={() => setSettling(null)} /> : null}
      {changing ? <MethodSheet order={changing} onClose={() => setChanging(null)} /> : null}
    </ManageScreen>
  );
}

const methodText = (o: Order) =>
  o.parts.length > 1 ? o.parts.map((p) => `${p.method} ${formatRupees(p.amount)}`).join(' + ') : o.method;

function UpiDetails() {
  const profile = useProfile();
  const [upiId, setUpiId] = useState(profile.upiId ?? '');
  const [upiName, setUpiName] = useState(profile.upiName ?? '');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);

  const save = async () => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setResult(null);
    try {
      const saved = await api<{ upiId: string; upiName: string }>('/payment-settings', {
        method: 'PUT',
        body: { upiId: upiId.trim(), upiName: upiName.trim() },
        token: currentToken(),
      });
      useDocStore.setState((s) => ({ profile: { ...s.profile, upiId: saved.upiId, upiName: saved.upiName } }));
      setResult({ text: saved.upiId ? 'Saved. Checkout shows a QR code for the exact amount.' : 'Saved. Checkout shows no QR code.' });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="UPI payments"
      note="Used for the QR code at checkout. The money goes straight to this UPI ID: check your UPI app before you confirm a payment."
    >
      <TextField
        label="UPI ID"
        value={upiId}
        onChangeText={setUpiId}
        placeholder="restaurant@bank"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        maxLength={100}
      />
      <TextField label="Name the customer sees" value={upiName} onChangeText={setUpiName} placeholder="Craving Point" maxLength={80} />
      {result ? <Notice {...result} /> : null}
      <AppButton label={busy ? 'Saving…' : 'Save UPI details'} variant="outline" onPress={save} disabled={busy} />
    </Panel>
  );
}

type How = 'Cash' | 'UPI' | 'Split';
const onlyMoney = (t: string) => t.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');

/** Money received for one bill: all of it, a part, or some in cash and some by UPI. */
function SettleSheet({ order, onClose }: { order: Order; onClose: () => void }) {
  const recordPayment = useOrderStore((s) => s.recordPayment);
  const due = dueOf(order);
  const [how, setHow] = useState<How>('Cash');
  const [amount, setAmount] = useState(String(due));
  const [cash, setCash] = useState('');
  const [upi, setUpi] = useState('');

  const tenders = (
    how === 'Split'
      ? [
          { method: 'Cash', amount: Number(cash) || 0 },
          { method: 'UPI', amount: Number(upi) || 0 },
        ]
      : [{ method: how, amount: Number(amount) || 0 }]
  ).filter((t) => t.amount > 0);
  const got = tenders.reduce((n, t) => n + t.amount, 0);
  const byUpi = tenders.reduce((n, t) => n + (t.method === 'UPI' ? t.amount : 0), 0);
  const left = Math.max(0, due - got);
  const change = Math.max(0, got - due);
  const error = got <= 0 ? 'Enter the amount received.' : byUpi > due ? 'UPI cannot be more than what is due.' : null;

  const field = (label: string, value: string, set: (v: string) => void) => (
    <TextField
      label={label}
      prefix="₹"
      value={value}
      onChangeText={(t) => set(onlyMoney(t))}
      keyboardType="decimal-pad"
      placeholder="0"
      maxLength={9}
      style={how === 'Split' ? styles.flex : undefined}
    />
  );

  return (
    <PopCard modal quick onDismiss={onClose} maxWidth={400}>
      {(close) => (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheet}>
          <View>
            <Txt size={18} weight="semibold">
              Order #{order.no}
            </Txt>
            <Txt size={14} color={colors.muted} tabular>
              {formatRupees(due)} due
            </Txt>
          </View>
          <Segmented
            options={(['Cash', 'UPI', 'Split'] as const).map((k) => ({ key: k, label: k === 'Split' ? 'Both' : k }))}
            value={how}
            onChange={setHow}
            accessibilityLabel="How it was paid"
          />
          {how === 'Split' ? (
            <View style={styles.actions}>
              {field('Cash', cash, setCash)}
              {field('UPI', upi, setUpi)}
            </View>
          ) : (
            field('Received', amount, setAmount)
          )}
          <Txt size={14} weight="medium" color={error ? colors.red : left > 0 ? colors.amber : colors.paid} tabular>
            {error ??
              (change > 0 ? `Give back ${formatRupees(change)}` : left > 0 ? `${formatRupees(left)} stays in Not paid` : 'Paid in full')}
          </Txt>
          <AppButton
            label="Save payment"
            disabled={error != null}
            onPress={() =>
              close(() => {
                recordPayment(order.no, tenders);
                showToast(left > 0 ? `${formatRupees(left)} still due` : `Order #${order.no} is paid`);
                onClose();
              })
            }
          />
          <AppButton label="Cancel" variant="light" onPress={() => close(onClose)} height={48} fontSize={15} />
        </ScrollView>
      )}
    </PopCard>
  );
}

/** Corrects how a bill was paid, for each payment it has. The amounts stay. */
function MethodSheet({ order, onClose }: { order: Order; onClose: () => void }) {
  const changeMethods = useOrderStore((s) => s.changeMethods);
  const parts = order.parts.length > 0 ? order.parts : [{ method: order.method, amount: order.amountPaid }];
  const [methods, setMethods] = useState(parts.map((p) => p.method));
  return (
    <PopCard modal quick onDismiss={onClose} maxWidth={400}>
      {(close) => (
        <View style={styles.sheet}>
          <Txt size={18} weight="semibold">
            How was order #{order.no} paid?
          </Txt>
          {parts.map((p, i) => (
            <View key={i} style={styles.part}>
              <Txt size={14} weight="medium" tabular>
                {formatRupees(p.amount)}
              </Txt>
              <Segmented
                options={[
                  { key: 'Cash', label: 'Cash' },
                  { key: 'UPI', label: 'UPI' },
                ]}
                value={methods[i]}
                onChange={(m) => setMethods((list) => list.map((x, at) => (at === i ? m : x)))}
                accessibilityLabel={`Payment of ${formatRupees(p.amount)}`}
              />
            </View>
          ))}
          <AppButton
            label="Save"
            onPress={() =>
              close(() => {
                changeMethods(order.no, methods);
                showToast('Payment method changed');
                onClose();
              })
            }
          />
          <AppButton label="Cancel" variant="light" onPress={() => close(onClose)} height={48} fontSize={15} />
        </View>
      )}
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  bill: {
    paddingVertical: 8,
    gap: 6,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    borderRadius: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  part: {
    gap: 6,
  },
  sheet: {
    padding: 20,
    gap: 14,
  },
}));

export default withManagementLock(PaymentsScreen);
