import { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { phoneKey } from '../pos/data';
import { Screen, Header, PrimaryButton, Card } from '../pos/ui';
import { commitCartCheckout } from '../pos/checkout';
import { findOrderByNo, money, nextOrderNumber, orderNoOf, orderSubtotal, returningCustomerFor } from '../pos/helpers';
import { PosIcon } from '../pos/icons';
import { useShallow } from 'zustand/react/shallow';

// Digits only, at most 10. Typing past 10 is ignored; a pasted "+91 98765 43210" keeps its last 10 digits.
function tenDigits(next: string, prev: string) {
  const d = next.replace(/\D/g, '');
  if (d.length <= 10) return d;
  return next.length - prev.length > 1 ? d.slice(-10) : prev;
}

export default function CustomerScreen() {
  const C = usePosTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string; orderNo?: string }>();
  const { data, cart, cartCustomer, setCartCustomer, commit } = usePos(useShallow((st) => ({ data: st.data, cart: st.cart, cartCustomer: st.cartCustomer, setCartCustomer: st.setCartCustomer, commit: st.commit })));

  const editingOrder = params.orderNo ? findOrderByNo(data, params.orderNo) : null;
  const isCheckout = params.next === 'checkout';
  const initial = useMemo(
    () => (editingOrder
      ? { phone: editingOrder.customerPhone || '', name: editingOrder.customer || '', address: editingOrder.address || '' }
      : { ...cartCustomer }),
    []
  );
  const [phone, setPhone] = useState(phoneKey(initial.phone));
  const [name, setName] = useState(initial.name);
  const [address, setAddress] = useState(initial.address);
  const [err, setErr] = useState('');

  const total = orderSubtotal(cart);
  const no = editingOrder ? orderNoOf(editingOrder) : nextOrderNumber(data);
  const match = !address.trim() ? returningCustomerFor(data, phone) : null;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submit = () => {
    if (phoneKey(phone).length < 10) {
      setErr('Enter a valid 10-digit phone number.');
      return;
    }
    const details = { phone: phone.trim(), name: name.trim(), address: address.trim() };
    if (editingOrder) {
      const no = orderNoOf(editingOrder);
      commit((d) => {
        const cur = findOrderByNo(d, no);
        if (!cur) return;
        cur.customerPhone = details.phone;
        cur.customer = details.name;
        cur.address = details.address;
      });
      back();
      return;
    }
    setCartCustomer(details);
    if (isCheckout) {
      const orderNo = commitCartCheckout();
      router.replace({ pathname: '/bill/[orderNo]', params: { orderNo: String(orderNo), fresh: '1' } });
    } else {
      back();
    }
  };

  const inputBox = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 12 };
  const input = { flex: 1, fontFamily: Fonts.regular, fontSize: 15, color: C.ink, paddingVertical: 12 };
  const label = { fontFamily: Fonts.bold, fontSize: 12.5, color: C.ink, marginBottom: 6 };
  const optional = <Text style={{ fontFamily: Fonts.regular, color: C.muted }}> · optional</Text>;

  return (
    <Screen>
      <Header title="Customer details" subtitle={`Delivery · ${editingOrder ? `Order #${no}` : `New order #${no}`}`} onBack={back} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
          <View>
            <Text style={label}>Phone number</Text>
            <View style={inputBox}>
              <PosIcon name="phone" color={C.muted} size={18} />
              <TextInput style={input} value={phone} onChangeText={(t) => { setPhone(tenDigits(t, phone)); setErr(''); }} keyboardType="number-pad"
                placeholder="10-digit mobile number" placeholderTextColor={C.muted} autoComplete="off" />
            </View>
          </View>

          {match && (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: C.red, backgroundColor: C.redSoft }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 10, letterSpacing: 1, color: C.red }}>ORDERED BEFORE</Text>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink }}>{match.name || 'Returning customer'}</Text>
                {match.address ? <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }} numberOfLines={1}>{match.address}</Text> : null}
              </View>
              <TouchableOpacity
                onPress={() => { if (match.name) setName(match.name); if (match.address) setAddress(match.address); }}
                style={{ backgroundColor: C.red, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 }}>
                <Text style={{ color: '#fff', fontFamily: Fonts.bold, fontSize: 13 }}>Use</Text>
              </TouchableOpacity>
            </Card>
          )}

          <View>
            <Text style={label}>Name{optional}</Text>
            <View style={inputBox}>
              <PosIcon name="user" color={C.muted} size={18} />
              <TextInput style={input} value={name} onChangeText={setName} placeholder="Customer name" placeholderTextColor={C.muted} autoComplete="off" />
            </View>
          </View>

          <View>
            <Text style={label}>Address{optional}</Text>
            <View style={[inputBox, { alignItems: 'flex-start', paddingTop: 12 }]}>
              <PosIcon name="pin" color={C.muted} size={18} />
              <TextInput style={[input, { minHeight: 72, textAlignVertical: 'top', paddingTop: 0 }]} value={address} onChangeText={setAddress} multiline numberOfLines={3}
                placeholder="House no., street, area, landmark (optional)" placeholderTextColor={C.muted} autoComplete="off" />
            </View>
          </View>

          <Text style={[s.err, { color: C.red }]}>{err}</Text>

          <PrimaryButton label={isCheckout ? `Save and check out · ${money(total)} ›` : 'Save customer details'} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const s = StyleSheet.create({
  err: { fontFamily: Fonts.regular, fontSize: 12.5, minHeight: 18 },
});
