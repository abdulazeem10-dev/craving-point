import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type TextInputInstance, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, PressScale } from '../components/AppButton';
import { Icon, type IconName } from '../components/Icon';
import { PaySheet, answers } from '../components/PaySheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { useLayout } from '../hooks/useLayout';
import { lastCustomerFor, useCartTotal, useOrderStore, type Customer, type Payment, type SplitPayment } from '../store/orderStore';
import { colors, fonts, radius, shadow, themedStyles } from '../theme';
import { formatRupees } from '../utils/format';
import { isValidPhone, phoneKey } from '../utils/phone';

// These are the customer's details, not the person at the counter's:
// keep the phone's own autofill (name, number, home address) out of these fields.
const NO_AUTOFILL = { autoComplete: 'off', textContentType: 'none', importantForAutofill: 'no' } as const;

/**
 * Delivery customer: phone, name (optional) and address.
 * - no params: the delivery being built; `?next=checkout` checks it out after saving
 * - `?order=21`: corrects an order that is already placed
 */
export default function CustomerScreen() {
  const { order: orderParam, next } = useLocalSearchParams<{ order?: string; next?: string }>();
  const orderNo = orderParam ? Number(orderParam) : undefined;
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const orders = useOrderStore((s) => s.orders);
  const cartCustomer = useOrderStore((s) => s.cartCustomer);
  const nextOrderNo = useOrderStore((s) => s.nextOrderNo);
  const setCartCustomer = useOrderStore((s) => s.setCartCustomer);
  const setOrderCustomer = useOrderStore((s) => s.setOrderCustomer);
  const checkout = useOrderStore((s) => s.checkout);
  const cartTotal = useCartTotal();

  const start = orderNo != null ? orders.find((o) => o.no === orderNo)?.customer : cartCustomer;
  const [phone, setPhone] = useState(() => start?.phone ?? '');
  const [name, setName] = useState(() => start?.name ?? '');
  const [address, setAddress] = useState(() => start?.address ?? '');
  const [focused, setFocused] = useState<'phone' | 'name' | 'address' | null>(null);
  // Errors show only after a first try at saving, not while the number is half typed.
  const [tried, setTried] = useState(false);
  const [paying, setPaying] = useState(false);

  const phoneRef = useRef<TextInputInstance>(null);
  const nameRef = useRef<TextInputInstance>(null);
  const addressRef = useRef<TextInputInstance>(null);

  const phoneError = isValidPhone(phone) ? null : 'Enter a 10-digit phone number.';
  const addressError = address.trim().length >= 3 ? null : 'Enter the delivery address.';

  // A number that has ordered before: offer its last name and address. Decided when the number is typed
  // (and only while the address is still empty), so the offer doesn't pop in and push Save away while
  // the address is being edited.
  const [offerFor, setOfferFor] = useState<string | null>(null);
  const previous = useMemo(
    () => (offerFor != null && offerFor === phoneKey(phone) ? lastCustomerFor(orders, phone, orderNo) : null),
    [offerFor, orders, phone, orderNo],
  );
  const onPhoneChange = (text: string) => {
    setPhone(text);
    const match = address.trim() === '' ? lastCustomerFor(orders, text, orderNo) : null;
    setOfferFor(match ? phoneKey(text) : null);
  };

  const checkingOut = orderNo == null && next === 'checkout';
  const back = () => (router.canGoBack() ? router.back() : router.replace(orderNo != null ? '/orders' : '/cart'));

  const save = () => {
    if (phoneError || addressError) {
      setTried(true);
      (phoneError ? phoneRef : addressRef).current?.focus();
      return;
    }
    Keyboard.dismiss();
    const customer: Customer = { name: name.trim(), phone: phone.trim(), address: address.trim() };
    if (orderNo != null) {
      setOrderCustomer(orderNo, customer);
      back();
      return;
    }
    setCartCustomer(customer);
    if (checkingOut) setPaying(true);
    else back();
  };

  const pay = (payment: Payment, split?: SplitPayment) => {
    setPaying(false);
    const placed = checkout(payment, split);
    if (placed) router.replace({ pathname: '/bill/[no]', params: { no: String(placed.no), fresh: '1' } });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Customer details"
        subtitle={orderNo != null ? `Delivery · Order #${orderNo}` : `Delivery · New order #${nextOrderNo}`}
        onBack={back}
      />
      {/* Android apps are edge-to-edge, so the window does not shrink for the keyboard: pad on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 24 }]}
        >
          <Field
            label="Phone number"
            icon="phone"
            focused={focused === 'phone'}
            error={tried ? phoneError : null}
          >
            <TextInput
              ref={phoneRef}
              value={phone}
              onChangeText={onPhoneChange}
              placeholder="98765 43210"
              placeholderTextColor={colors.faint}
              keyboardType="phone-pad"
              maxLength={16}
              returnKeyType="next"
              autoFocus={!start}
              onFocus={() => setFocused('phone')}
              onBlur={() => setFocused(null)}
              onSubmitEditing={() => nameRef.current?.focus()}
              submitBehavior="submit"
              accessibilityLabel="Customer phone number"
              style={styles.input}
              {...NO_AUTOFILL}
            />
          </Field>

          {previous ? (
            <PressScale
              onPress={() => {
                setName(previous.name);
                setAddress(previous.address);
                setOfferFor(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Use the last details for this number: ${previous.name}, ${previous.address}`}
              style={(pressed) => [styles.previous, pressed && { backgroundColor: colors.redTint }]}
            >
              <View style={styles.flex}>
                <Txt size={11} weight="semibold" color={colors.red} style={styles.kicker}>
                  ORDERED BEFORE
                </Txt>
                {previous.name ? (
                  <Txt size={14} weight="semibold" numberOfLines={1}>
                    {previous.name}
                  </Txt>
                ) : null}
                <Txt size={13} color={colors.muted} numberOfLines={2}>
                  {previous.address}
                </Txt>
              </View>
              <View style={styles.useBtn}>
                <Txt size={13} weight="semibold" color="#FFFFFF">
                  Use
                </Txt>
              </View>
            </PressScale>
          ) : null}

          <Field label="Name" optional icon="person" focused={focused === 'name'} error={null}>
            <TextInput
              ref={nameRef}
              value={name}
              onChangeText={setName}
              placeholder="Customer name"
              placeholderTextColor={colors.faint}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={60}
              returnKeyType="next"
              onFocus={() => setFocused('name')}
              onBlur={() => setFocused(null)}
              onSubmitEditing={() => addressRef.current?.focus()}
              submitBehavior="submit"
              accessibilityLabel="Customer name"
              style={styles.input}
              {...NO_AUTOFILL}
            />
          </Field>

          <Field
            label="Address"
            icon="pin"
            multiline
            focused={focused === 'address'}
            error={tried ? addressError : null}
          >
            <TextInput
              ref={addressRef}
              value={address}
              onChangeText={setAddress}
              placeholder="House no., street, area, landmark"
              placeholderTextColor={colors.faint}
              multiline
              numberOfLines={3}
              maxLength={240}
              autoCapitalize="sentences"
              onFocus={() => setFocused('address')}
              onBlur={() => setFocused(null)}
              accessibilityLabel="Delivery address"
              style={[styles.input, styles.inputMultiline]}
              {...NO_AUTOFILL}
            />
          </Field>

          <AppButton
            label={checkingOut ? `Save and check out · ${formatRupees(cartTotal)}` : 'Save details'}
            onPress={save}
            height={56}
            right={checkingOut ? <Icon name="chevron-right" size={20} color="#FFFFFF" strokeWidth={2.4} /> : undefined}
            style={styles.save}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {paying ? (
        <PaySheet
          title={`Order #${nextOrderNo}`}
          amount={cartTotal}
          reference={`BILL-${nextOrderNo}`}
          {...answers(pay, 'Pay on delivery')}
          onCancel={() => setPaying(false)}
        />
      ) : null}
    </View>
  );
}

function Field({
  label,
  optional = false,
  icon,
  multiline = false,
  focused,
  error,
  children,
}: {
  label: string;
  optional?: boolean;
  icon: IconName;
  multiline?: boolean;
  focused: boolean;
  error: string | null;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Txt size={13} weight="semibold">
        {label}
        {optional ? (
          <Txt size={13} color={colors.faint}>
            {' '}
            · optional
          </Txt>
        ) : null}
      </Txt>
      <View
        style={[
          styles.box,
          multiline && styles.boxMultiline,
          (focused || error) && styles.boxActive,
        ]}
      >
        <View style={multiline && styles.iconTop}>
          <Icon name={icon} size={20} color={focused ? colors.red : colors.muted} />
        </View>
        {children}
      </View>
      {error ? (
        <Txt size={12} weight="medium" color={colors.red}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingTop: 16,
    gap: 16,
  },
  field: {
    gap: 6,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 14,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  boxMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  boxActive: {
    borderColor: colors.red,
  },
  iconTop: {
    paddingTop: 1,
  },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 0,
    paddingHorizontal: 0,
    // The box shows focus in red; no extra browser ring (web preview only, phones draw none).
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null),
  },
  inputMultiline: {
    minHeight: 72,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  previous: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    marginTop: -4,
    ...shadow,
  },
  kicker: {
    letterSpacing: 1.2,
  },
  useBtn: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  save: {
    marginTop: 4,
  },
}));
