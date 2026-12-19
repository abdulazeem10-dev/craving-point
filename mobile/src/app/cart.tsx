import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { formatPhone, phoneKey } from '../pos/data';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Empty } from '../pos/ui';
import { LineRow, SwipeToCommit } from '../pos/lineParts';
import { commitCartCheckout } from '../pos/checkout';
import { lineQty, money, nextOrderNumber, orderItemCount, orderSubtotal } from '../pos/helpers';
import { PosIcon } from '../pos/icons';
import { useShallow } from 'zustand/react/shallow';

export default function CartScreen() {
  const C = usePosTheme();
  const router = useRouter();
  const { data, cart, cartType, cartCustomer, setCart } = usePos(useShallow((st) => ({ data: st.data, cart: st.cart, cartType: st.cartType, cartCustomer: st.cartCustomer, setCart: st.setCart })));

  const no = nextOrderNumber(data);
  const isDeliv = cartType === 'delivery';
  const hasCust = Boolean(phoneKey(cartCustomer.phone).length >= 10 || cartCustomer.name || cartCustomer.address);
  const total = orderSubtotal(cart);
  const count = orderItemCount(cart);

  const changeQty = (idx: number, delta: number) => {
    const next = cart.map((l) => ({ ...l }));
    const line = next[idx];
    if (!line) return;
    const q = Math.min(99, lineQty(line) + delta);
    if (q <= 0) next.splice(idx, 1);
    else {
      line.quantity = q;
      line.qty = q;
    }
    setCart(next);
  };

  const checkout = async () => {
    if (isDeliv && phoneKey(cartCustomer.phone).length < 10) {
      router.push({ pathname: '/customer', params: { next: 'checkout' } });
      return false;
    }
    const orderNo = commitCartCheckout();
    router.replace({ pathname: '/bill/[orderNo]', params: { orderNo: String(orderNo), fresh: '1' } });
    return true;
  };

  return (
    <Screen>
      <Header
        title="Current order"
        subtitle={`Order #${no}`}
        right={
          <View style={[s.pill, { backgroundColor: C.redSoft, borderColor: C.red }]}>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12.5, color: C.red }}>{isDeliv ? 'Delivery' : 'Takeaway'}</Text>
          </View>
        }
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        {isDeliv && (
          <Card onPress={() => router.push('/customer')} style={hasCust ? undefined : { borderStyle: 'dashed', borderColor: C.red, borderWidth: 1.5 }}>
            {hasCust ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 10, letterSpacing: 1, color: C.red }}>DELIVER TO</Text>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 14.5, color: C.ink }}>{cartCustomer.name || formatPhone(cartCustomer.phone)}</Text>
                  {cartCustomer.phone ? <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>{formatPhone(cartCustomer.phone)}</Text> : null}
                  {cartCustomer.address ? <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>{cartCustomer.address}</Text> : null}
                </View>
                <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[s.userIcon, { backgroundColor: C.redSoft }]}><PosIcon name="user" color={C.red} size={20} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.red }}>Add customer details</Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>Phone number for the delivery</Text>
                </View>
                <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
              </View>
            )}
          </Card>
        )}

        <Card>
          {cart.length ? (
            cart.map((l, idx) => <LineRow key={`${l.menuItemId}-${l.variant}-${l.size}-${l.style}-${idx}`} line={l} onDelta={(d) => changeQty(idx, d)} />)
          ) : (
            <Empty title="Cart is empty. Tap + Add more to pick dishes." />
          )}
        </Card>
      </ScrollView>

      <View style={[s.footer, { backgroundColor: C.card, borderTopColor: C.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted }}>Total · {count} {count === 1 ? 'item' : 'items'}</Text>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 22, color: C.ink }}>{money(total)}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SecondaryButton label="+ Add more" onPress={() => router.push({ pathname: '/menu', params: { kind: 'cart' } })} style={{ paddingHorizontal: 14 }} />
          {cart.length ? (
            <SwipeToCommit label={`Swipe to checkout · ${money(total)}`} onCommit={checkout} />
          ) : (
            <PrimaryButton label="Checkout ›" onPress={() => {}} disabled style={{ flex: 1 }} />
          )}
        </View>
        {cart.length ? <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, textAlign: 'right' }}>Drag the cart right to left to checkout.</Text> : null}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  userIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: 1, padding: 14, gap: 10 },
});
