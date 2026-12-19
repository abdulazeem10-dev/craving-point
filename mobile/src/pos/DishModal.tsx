import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Fonts } from '../theme';
import { usePos, type MenuTarget } from './store';
import { usePosTheme } from './theme';
import { FoodMark, PrimaryButton, Sheet } from './ui';
import { Stepper } from './lineParts';
import {
  buildOrderObject, findOrderByNo, freeSeat, mergeCartLine, money, orderNoOf, orderTableNo, orderTypeKey, recalcOrderTotals, tableAreaOf, variantPrices,
  type Area,
} from './helpers';
import { MAX_ORDERS_PER_TABLE } from './data';

const STYLE_OPTIONS = [
  { key: 'dry', label: 'Dry' },
  { key: 'gravy', label: 'Gravy' },
];

// Price area (AC / non-AC) for a menu target, like targetArea() on the website.
export function areaOfTarget(data: any, target: MenuTarget | null | undefined): Area {
  if (!target) return 'non-ac';
  if (target.kind === 'table') return tableAreaOf(data, target.tableNo);
  if (target.kind === 'order') {
    const o = findOrderByNo(data, target.orderNo);
    if (o) return tableAreaOf(data, orderTableNo(o));
  }
  return 'non-ac';
}

export function itemVariants(item: any): any[] {
  return Array.isArray(item.variants) && item.variants.length
    ? item.variants
    : [{ key: 'regular', label: '', diet: item.diet || 'Veg', price: item.price }];
}

export default function DishModal() {
  const dishModal = usePos((s) => s.dishModal);
  const data = usePos((s) => s.data);
  const item = dishModal ? (data.menu || []).find((m: any) => m.id === dishModal.itemId) : null;
  const close = () => usePos.getState().openDish(null);
  if (!dishModal || !item) return <Sheet visible={false} onClose={close}><View /></Sheet>;
  // keyed by dish: the options start from that dish's first choice in the first draw (opens in one step)
  return <DishSheet key={item.id} item={item} dishModal={dishModal} data={data} close={close} />;
}

function firstSize(item: any) {
  const v0 = itemVariants(item)[0];
  return v0.half != null ? 'half' : v0.full != null ? 'full' : 'regular';
}

function DishSheet({ item, dishModal, data, close }: { item: any; dishModal: NonNullable<ReturnType<typeof usePos.getState>['dishModal']>; data: any; close: () => void }) {
  const C = usePosTheme();
  const router = useRouter();
  const [variantKey, setVariantKey] = useState(() => itemVariants(item)[0].key);
  const [size, setSize] = useState(() => firstSize(item));
  const [style, setStyle] = useState('dry');
  const [qty, setQty] = useState(1);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);

  const target = dishModal.target;
  const variants = itemVariants(item);
  const variant = variants.find((v: any) => v.key === variantKey) || variants[0];
  const showTypes = variants.some((v: any) => v.label) && !item.hideVariantSelector;
  const area = areaOfTarget(data, target);
  const vp = variantPrices(variant, area);
  const hasHalf = vp.half != null;
  const hasFull = vp.full != null;
  const showSizes = hasHalf || hasFull;
  const activeSize = showSizes ? (size === 'half' && hasHalf ? 'half' : hasFull ? 'full' : 'half') : 'regular';
  const baseUnitPrice = activeSize === 'half' ? Number(vp.half) : activeSize === 'full' ? Number(vp.full) : Number(vp.price ?? item.price ?? 0);
  const addOns = (item.addOns || []).filter((x: any) => selectedAddOns.includes(x.id));
  const unitPrice = baseUnitPrice + addOns.reduce((sum: number, x: any) => sum + Number(x.price || 0), 0);
  const displayTitle =
    variant.label && !item.hideVariantSelector && !String(item.name || '').toLowerCase().includes(variant.label.toLowerCase())
      ? `${variant.label} ${item.name}`
      : item.name;
  const targetOrder = target.kind === 'order' ? findOrderByNo(data, target.orderNo) : null;
  const actionText = target.kind === 'table' || (targetOrder && orderTypeKey(targetOrder) === 'dinein') ? 'Add to table' : 'Add to order';

  const addToTarget = () => {
    const styleOpt = item.styles ? STYLE_OPTIONS.find((o) => o.key === style) || STYLE_OPTIONS[0] : null;
    const billPrefix = variant.label === 'Chicken' ? 'Ch.' : variant.label;
    const baseBillName =
      variant.label && !item.hideVariantSelector && !String(item.name || '').toLowerCase().includes(variant.label.toLowerCase())
        ? `${billPrefix} ${item.name}`
        : item.name;
    const line = {
      menuItemId: item.id,
      name: item.name,
      billName: styleOpt ? `${baseBillName} ${styleOpt.label}` : baseBillName,
      variant: variant.key,
      variantLabel: variant.label || '',
      diet: variant.diet || 'Veg',
      style: styleOpt ? styleOpt.key : '',
      styleLabel: styleOpt ? styleOpt.label : '',
      size: activeSize,
      sizeLabel: activeSize === 'half' ? (variant.halfLabel || 'Half') : activeSize === 'full' ? (variant.fullLabel || 'Full') : '',
      ...(addOns.length ? { addOns } : {}),
      price: unitPrice,
      quantity: qty,
      qty,
      taxExempt: Boolean(item.taxExempt),
    };

    const st = usePos.getState();
    close();

    if (target.kind === 'cart') {
      const next = st.cart.map((l) => ({ ...l }));
      mergeCartLine(next, line);
      st.setCart(next);
      router.dismissTo('/cart');
    } else if (target.kind === 'order') {
      const exists = findOrderByNo(st.data, target.orderNo);
      if (!exists) return;
      st.commit((d) => {
        const o = findOrderByNo(d, target.orderNo);
        if (!o) return;
        mergeCartLine(o.items, line);
        recalcOrderTotals(o);
      });
      router.dismissTo({ pathname: '/dine/[orderNo]', params: { orderNo: String(target.orderNo) } });
    } else {
      const seat = freeSeat(st.data, target.tableNo);
      if (!seat) {
        st.showToast(`Table ${target.tableNo} is already full (${MAX_ORDERS_PER_TABLE} orders).`);
        return;
      }
      let newNo = 0;
      st.commit((d) => {
        const order = buildOrderObject(d, { typeKey: 'dinein', tableNo: target.tableNo, seat, items: [line] });
        d.orders.unshift(order);
        newNo = orderNoOf(order);
      });
      router.dismissTo({ pathname: '/dine/[orderNo]', params: { orderNo: String(newNo) } });
    }
  };

  const pill = (active: boolean) => ({
    flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, borderWidth: 1.5,
    borderColor: active ? C.red : C.border, backgroundColor: active ? C.redSoft : C.card,
  });
  const pillText = (active: boolean) => ({ fontFamily: Fonts.semiBold, fontSize: 13.5, color: active ? C.red : C.ink });
  const label = { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 1, color: C.muted, marginTop: 14, marginBottom: 8 };

  return (
    <Sheet visible onClose={close}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border }}>
        {item.priceTitle ? null : <FoodMark diet={variant.diet || 'Veg'} />}
        <Text style={{ flex: 1, fontFamily: Fonts.bold, fontSize: 18, color: C.ink }}>{displayTitle}</Text>
        <TouchableOpacity onPress={close} accessibilityRole="button" accessibilityLabel="Close" style={{ width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.muted, fontSize: 16 }}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled">
        {showTypes && (
          <>
            <Text style={label}>TYPE</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {variants.map((v: any) => (
                <TouchableOpacity key={v.key} style={pill(v.key === variant.key)} onPress={() => setVariantKey(v.key)}>
                  <FoodMark diet={v.diet} size={12} />
                  <Text style={pillText(v.key === variant.key)}>{v.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {item.styles && (
          <>
            <Text style={label}>DRY / GRAVY</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {STYLE_OPTIONS.map((o) => (
                <TouchableOpacity key={o.key} style={pill((style || 'dry') === o.key)} onPress={() => setStyle(o.key)}>
                  <Text style={pillText((style || 'dry') === o.key)}>{o.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {showSizes && (
          <>
            <Text style={label}>SIZE</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {hasHalf && (
                <TouchableOpacity style={pill(activeSize === 'half')} onPress={() => setSize('half')}>
                  <Text style={pillText(activeSize === 'half')}>{variant.halfLabel || 'Half'} ₹{Number(vp.half)}</Text>
                </TouchableOpacity>
              )}
              {hasFull && (
                <TouchableOpacity style={pill(activeSize === 'full')} onPress={() => setSize('full')}>
                  <Text style={pillText(activeSize === 'full')}>{variant.fullLabel || 'Full'} ₹{Number(vp.full)}</Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}

        {!!item.addOns?.length && (
          <>
            <Text style={label}>EXTRAS</Text>
            <View style={{ gap: 8 }}>
              {item.addOns.map((option: any) => {
                const selected = selectedAddOns.includes(option.id);
                return (
                  <TouchableOpacity
                    key={option.id}
                    onPress={() => setSelectedAddOns((current) => selected ? current.filter((id) => id !== option.id) : [...current, option.id])}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: selected ? C.red : C.border, borderRadius: 10, backgroundColor: selected ? C.redSoft : C.card }}
                  >
                    <Text style={{ fontFamily: selected ? Fonts.semiBold : Fonts.medium, fontSize: 13, color: C.ink }}>{option.name}</Text>
                    <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: selected ? C.red : C.muted }}>{selected ? '✓ ' : '+ '}{money(option.price)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 18 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 1, color: C.muted }}>QUANTITY</Text>
          <Stepper qty={qty} minusDisabled={qty === 1} onMinus={() => setQty((q) => Math.max(1, q - 1))} onPlus={() => setQty((q) => Math.min(99, q + 1))} />
        </View>
      </ScrollView>

      <PrimaryButton label={`${actionText} · ${money(unitPrice * qty)}`} onPress={addToTarget} />
    </Sheet>
  );
}
