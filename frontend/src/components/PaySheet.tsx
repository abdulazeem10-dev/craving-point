import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View } from 'react-native';

import { api, messageOf } from '../api/client';
import { currentToken } from '../store/authStore';
import type { Customer, PayMethod, Payment, SplitPayment } from '../store/orderStore';
import { useDocStore } from '../sync/docStore';
import { colors, radius, themedStyles } from '../theme';
import { formatRupees } from '../utils/format';
import { AppButton } from './AppButton';
import { Icon, type IconName } from './Icon';
import { PopCard } from './PopCard';
import { Txt } from './Txt';

const METHODS: { key: PayMethod; icon: IconName }[] = [
  { key: 'Cash', icon: 'cash' },
  { key: 'UPI', icon: 'phone' },
];
const OPTIONS = [...METHODS, { key: 'Split' as const, icon: 'receipt' as IconName }];

interface Props {
  /** "Order #21" or "Table 3". */
  title: string;
  amount: number;
  /** Goes into the customer's UPI payment, so it can be found again. */
  reference: string;
  confirmLabel?: string;
  /** Offers "Not paid": the order goes to the Not paid list. Left out where it is there already. */
  notPaid?: { label: string; onPress: () => void };
  onUnpaidCustomer?: (customer: Customer) => void;
  onPaid: (method: PayMethod | 'Split', split?: SplitPayment) => void;
  onCancel: () => void;
}

/** Checkout question: how does the customer pay? With UPI it shows a QR code for the exact amount. */
export function PaySheet({ title, amount, reference, confirmLabel = 'Payment received', notPaid, onUnpaidCustomer, onPaid, onCancel }: Props) {
  const [method, setMethod] = useState<PayMethod | 'Split'>('Cash');
  const [cash, setCash] = useState(String(Math.floor(amount / 2)));
  const [upi, setUpi] = useState(String(amount - Math.floor(amount / 2)));
  const [customerMode, setCustomerMode] = useState(false);
  const [customer, setCustomer] = useState<Customer>({ name: '', phone: '', address: '' });
  const [customerError, setCustomerError] = useState('');
  const split = { cash: Number(cash) || 0, upi: Number(upi) || 0 };
  const validSplit = split.cash >= 0 && split.upi >= 0 && Math.abs(split.cash + split.upi - amount) < 0.01;
  return (
    <PopCard modal quick onDismiss={onCancel} maxWidth={400}>
      {(close) => (
        <ScrollView contentContainerStyle={styles.body} bounces={false}>
          <View style={styles.head}>
            <Txt size={18} weight="semibold">
              {title}
            </Txt>
            <View style={styles.amount}>
              <Txt size={13} color={colors.muted}>
                Total to collect
              </Txt>
              <Txt size={30} weight="bold" tabular>
                {formatRupees(amount)}
              </Txt>
            </View>
          </View>

          <View style={styles.methods} accessibilityRole="radiogroup" accessibilityLabel="Payment method">
            {OPTIONS.map((m) => {
              const on = m.key === method;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => { setMethod(m.key); if (m.key === 'Split') setCustomerMode(false); }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={m.key}
                  style={({ pressed }) => [styles.method, on && styles.methodOn, pressed && !on && { backgroundColor: colors.redTint }]}
                >
                  <Icon name={m.icon} size={30} color={on ? '#FFFFFF' : colors.red} />
                  <Txt size={16} weight="semibold" color={on ? '#FFFFFF' : colors.ink}>
                    {m.key}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          {method === 'UPI' ? <UpiQr amount={amount} reference={reference} /> : null}
          {method === 'Split' ? (
            <View style={styles.splitBox}>
              <Txt size={13} weight="semibold">Enter both amounts · total {formatRupees(amount)}</Txt>
              <View style={styles.splitInputs}>
                <View style={styles.splitField}><Txt size={12} color={colors.muted}>Cash</Txt><TextInput value={cash} onChangeText={setCash} keyboardType="decimal-pad" accessibilityLabel="Cash amount" style={styles.input} /></View>
                <View style={styles.splitField}><Txt size={12} color={colors.muted}>UPI / online</Txt><TextInput value={upi} onChangeText={setUpi} keyboardType="decimal-pad" accessibilityLabel="UPI amount" style={styles.input} /></View>
              </View>
              {!validSplit ? <Txt size={12} color={colors.red}>The two amounts must add up to {formatRupees(amount)}.</Txt> : null}
            </View>
          ) : null}

          {customerMode ? (
            <View style={styles.splitBox}>
              <Txt size={14} weight="semibold">Customer details · payment due</Txt>
              <TextInput value={customer.name} onChangeText={(name) => setCustomer({ ...customer, name })} placeholder="Customer name" style={styles.input} accessibilityLabel="Customer name" />
              <TextInput value={customer.phone} onChangeText={(phone) => setCustomer({ ...customer, phone })} placeholder="Phone number" keyboardType="phone-pad" style={styles.input} accessibilityLabel="Customer phone number" />
              <TextInput value={customer.address} onChangeText={(address) => setCustomer({ ...customer, address })} placeholder="Address" style={styles.input} accessibilityLabel="Customer address" />
              {customerError ? <Txt size={12} color={colors.red}>{customerError}</Txt> : null}
              <AppButton label="Save customer · payment due" onPress={() => {
                if (customer.name.trim().length < 2 || customer.phone.replace(/\D/g, '').length < 10 || customer.address.trim().length < 3) { setCustomerError('Enter the customer name, 10-digit phone number and address.'); return; }
                close(() => onUnpaidCustomer?.({ name: customer.name.trim(), phone: customer.phone.trim(), address: customer.address.trim() }));
              }} height={50} />
            </View>
          ) : null}

          <AppButton label={confirmLabel} disabled={method === 'Split' && !validSplit} onPress={() => close(() => onPaid(method, method === 'Split' ? split : undefined))} height={54} />
          {notPaid && onUnpaidCustomer ? <AppButton label="Customer details · not paid" variant="outline" onPress={() => setCustomerMode(true)} height={50} fontSize={15} /> : null}
          {notPaid ? <AppButton label={notPaid.label} variant="outline" onPress={() => close(notPaid.onPress)} height={50} fontSize={15} /> : null}
          <AppButton label="Cancel" variant="light" onPress={() => close(onCancel)} height={48} fontSize={15} />
        </ScrollView>
      )}
    </PopCard>
  );
}

/** The two answers of a PaySheet as one callback. */
export const answers = (onPay: (payment: Payment) => void, unpaidLabel = 'Not paid') => ({
  onPaid: onPay,
  notPaid: { label: unpaidLabel, onPress: () => onPay(null) },
});

function UpiQr({ amount, reference }: { amount: number; reference: string }) {
  const upiId = useDocStore((s) => s.profile.upiId);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<{ qrDataUrl: string }>('/upi/qr', { method: 'POST', body: { amount, reference }, token: currentToken() }).then(
      (r) => current && setQr(r.qrDataUrl),
      (e) => current && setError(messageOf(e)),
    );
    return () => {
      current = false;
    };
  }, [amount, reference]);

  return (
    <View style={styles.qrBox}>
      {qr ? (
        <>
          {/* Always on white: a phone camera cannot read it on a dark card. */}
          <View style={styles.qr}>
            <Image source={{ uri: qr }} style={styles.qrImage} accessibilityLabel={`UPI QR code for ${formatRupees(amount)}`} />
          </View>
          <Txt size={13} color={colors.muted} align="center">
            The customer scans this and pays {formatRupees(amount)}
            {upiId ? ` to ${upiId}` : ''}. Check your UPI app before you confirm.
          </Txt>
        </>
      ) : error ? (
        <Txt size={13} color={colors.muted} align="center">
          No QR code: {error} You can still take the payment in your UPI app and confirm it here.
        </Txt>
      ) : (
        <ActivityIndicator color={colors.red} />
      )}
    </View>
  );
}

const styles = themedStyles(() => ({
  body: {
    padding: 20,
    gap: 12,
  },
  head: {
    gap: 10,
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.button,
    backgroundColor: colors.bg,
  },
  methods: {
    flexDirection: 'row',
    gap: 12,
  },
  method: {
    flex: 1,
    height: 92,
    gap: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodOn: {
    borderColor: colors.red,
    backgroundColor: colors.red,
  },
  qrBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 60,
  },
  qr: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  qrImage: {
    width: 190,
    height: 190,
  },
  splitBox: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: colors.bg },
  splitInputs: { flexDirection: 'row', gap: 10 },
  splitField: { flex: 1, gap: 4 },
  input: { minHeight: 42, borderWidth: 1, borderColor: colors.line, borderRadius: 9, paddingHorizontal: 10, color: colors.ink, backgroundColor: colors.surface, fontSize: 14 },
}));
