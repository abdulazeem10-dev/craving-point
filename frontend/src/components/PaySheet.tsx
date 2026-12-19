import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, View } from 'react-native';

import { api, messageOf } from '../api/client';
import { currentToken } from '../store/authStore';
import type { PayMethod, Payment } from '../store/orderStore';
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

interface Props {
  /** "Order #21" or "Table 3". */
  title: string;
  amount: number;
  /** Goes into the customer's UPI payment, so it can be found again. */
  reference: string;
  confirmLabel?: string;
  /** Offers "Not paid": the order goes to the Not paid list. Left out where it is there already. */
  notPaid?: { label: string; onPress: () => void };
  onPaid: (method: PayMethod) => void;
  onCancel: () => void;
}

/** Checkout question: how does the customer pay? With UPI it shows a QR code for the exact amount. */
export function PaySheet({ title, amount, reference, confirmLabel = 'Payment received', notPaid, onPaid, onCancel }: Props) {
  const [method, setMethod] = useState<PayMethod>('Cash');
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
            {METHODS.map((m) => {
              const on = m.key === method;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => setMethod(m.key)}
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

          <AppButton label={confirmLabel} onPress={() => close(() => onPaid(method))} height={54} />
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
}));
