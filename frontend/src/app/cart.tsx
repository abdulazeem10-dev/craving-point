import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { CustomerCard } from '../components/CustomerCard';
import { Icon, orderTypeIcon } from '../components/Icon';
import { OrderLineRow } from '../components/OrderLineRow';
import { PaySheet, answers } from '../components/PaySheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { useLayout } from '../hooks/useLayout';
import { ORDER_TYPE_LABEL, useCartCharges, useCartCount, useCartTotal, useOrderStore, type Customer, type Payment, type SplitPayment } from '../store/orderStore';
import { sendToKitchen } from '../print/kitchen';
import { colors, radius, shadow, shadowLifted, themedStyles } from '../theme';
import { formatRupees, plural } from '../utils/format';

/** Screen 4: the takeaway or delivery order being built, with Add more / Checkout. */
export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet, gutter, maxContent } = useLayout();
  const cart = useOrderStore((s) => s.cart);
  const cartType = useOrderStore((s) => s.cartType);
  const cartCustomer = useOrderStore((s) => s.cartCustomer);
  const nextOrderNo = useOrderStore((s) => s.nextOrderNo);
  const changeQty = useOrderStore((s) => s.changeQty);
  const checkout = useOrderStore((s) => s.checkout);
  const count = useCartCount();
  const total = useCartTotal();
  const charges = useCartCharges();
  const delivery = cartType === 'delivery';
  const [paying, setPaying] = useState(false);

  const addMore = () => router.dismissTo('/menu');
  const editCustomer = () => router.push('/customer');

  const onCheckout = () => {
    // A delivery can't go out without a phone and address: ask now, then check out from there.
    if (delivery && !cartCustomer) {
      router.push({ pathname: '/customer', params: { next: 'checkout' } });
      return;
    }
    setPaying(true);
  };

  const pay = (payment: Payment, split?: SplitPayment, customer?: Customer) => {
    setPaying(false);
    const order = checkout(payment, split, customer);
    if (!order) return;
    // With kitchen tickets on for this order type, the kitchen gets the whole order at once.
    void sendToKitchen(order, { auto: true });
    router.push({ pathname: '/bill/[no]', params: { no: String(order.no), fresh: '1' } });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Current order"
        subtitle={`Order #${nextOrderNo}`}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        right={
          <View style={styles.typeChip}>
            <Icon name={orderTypeIcon(cartType)} size={16} color={colors.red} />
            <Txt size={12} weight="semibold" color={colors.red}>
              {ORDER_TYPE_LABEL[cartType]}
            </Txt>
          </View>
        }
      />

      {cart.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name="receipt" size={36} color={colors.red} />
          </View>
          <Txt size={18} weight="semibold">
            No items yet
          </Txt>
          <Txt size={14} color={colors.muted} align="center">
            Pick dishes from the menu to start this order.
          </Txt>
          <AppButton label="Add items" onPress={addMore} style={{ marginTop: 8, minWidth: 200 }} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.listContent,
            { paddingHorizontal: gutter, maxWidth: maxContent, alignSelf: 'center', width: '100%' },
          ]}
        >
          {delivery ? <CustomerCard customer={cartCustomer} onEdit={editCustomer} style={styles.customer} /> : null}
          <View style={styles.card}>
            {cart.map((line, i) => (
              <OrderLineRow
                key={line.key}
                line={line}
                first={i === 0}
                big={isTablet}
                onDec={() => changeQty(line.key, -1)}
                onInc={() => changeQty(line.key, +1)}
              />
            ))}
          </View>
        </ScrollView>
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={[styles.footerInner, { maxWidth: maxContent, paddingHorizontal: gutter }]}>
          {charges.map((c) => (
            <View key={c.kind} style={styles.totalRow}>
              <Txt size={13} color={colors.muted}>
                {c.label}
              </Txt>
              <Txt size={15} weight="semibold" tabular>
                {formatRupees(c.amount)}
              </Txt>
            </View>
          ))}
          <View style={styles.totalRow}>
            <View>
              <Txt size={13} color={colors.muted}>
                Total · {plural(count, 'item')}
              </Txt>
            </View>
            <Txt size={isTablet ? 30 : 26} weight="bold" tabular>
              {formatRupees(total)}
            </Txt>
          </View>
          <View style={styles.actions}>
            <AppButton
              label="Add more"
              variant="outline"
              onPress={addMore}
              height={isTablet ? 60 : 54}
              left={<Icon name="plus" size={20} color={colors.red} strokeWidth={2.4} />}
              style={styles.flex}
            />
            <AppButton
              label="Checkout"
              onPress={onCheckout}
              disabled={cart.length === 0}
              height={isTablet ? 60 : 54}
              right={<Icon name="chevron-right" size={20} color="#FFFFFF" strokeWidth={2.4} />}
              style={styles.flex}
            />
          </View>
        </View>
      </View>

      {paying ? (
        <PaySheet
          title={`Order #${nextOrderNo}`}
          amount={total}
          reference={`BILL-${nextOrderNo}`}
          {...answers(pay, delivery ? 'Pay on delivery' : 'Not paid yet')}
          onUnpaidCustomer={(customer) => {
            setPaying(false);
            const order = checkout(null, undefined, customer);
            if (!order) return;
            void sendToKitchen(order, { auto: true });
            router.push({ pathname: '/bill/[no]', params: { no: String(order.no), fresh: '1' } });
          }}
          onCancel={() => setPaying(false)}
        />
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.redTint,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
    marginRight: 6,
  },
  listContent: {
    paddingVertical: 16,
  },
  customer: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    ...shadow,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 6,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  footer: {
    backgroundColor: colors.surface,
    paddingTop: 12,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    ...shadowLifted,
  },
  footerInner: {
    width: '100%',
    alignSelf: 'center',
    gap: 12,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  flex: {
    flex: 1,
  },
}));
