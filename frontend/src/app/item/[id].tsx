import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../../components/AppButton';
import { ClockLine } from '../../components/ClockLine';
import { FoodImage } from '../../components/FoodImage';
import { FoodMark } from '../../components/FoodMark';
import { Icon } from '../../components/Icon';
import { QtyStepper } from '../../components/QtyStepper';
import { Segmented } from '../../components/Segmented';
import { Txt } from '../../components/Txt';
import {
  STYLE_LABEL,
  billNameOf,
  displayName,
  hasHalf,
  hasType,
  priceFor,
  priceOf,
  variantLabel,
  variantsOf,
  type SizeKey,
  type StyleKey,
  type VariantKey,
} from '../../data/menu';
import { useLayout } from '../../hooks/useLayout';
import { useOrderTarget } from '../../hooks/useOrderTarget';
import { usePriceList } from '../../hooks/usePriceList';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { duration, ease, nativeDriver } from '../../motion';
import { useMenuItem } from '../../store/menuStore';
import { useOrderStore } from '../../store/orderStore';
import { colors, shadowLifted, themedStyles } from '../../theme';
import { formatRupees } from '../../utils/format';

function Row({ label, children, inline }: { label: string; children: React.ReactNode; inline?: boolean }) {
  return (
    <View style={inline ? styles.inlineRow : styles.row}>
      <Txt size={12} weight="semibold" color={colors.muted} style={styles.rowLabel}>
        {label}
      </Txt>
      {children}
    </View>
  );
}

const STYLE_OPTIONS = (['dry', 'gravy'] as StyleKey[]).map((s) => ({ key: s, label: STYLE_LABEL[s] }));

/** Screen 3: pop-up to pick the type (Veg / Egg / Chicken, or Paneer), Dry / Gravy, Half / Full and quantity. */
export default function ItemSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useMenuItem(String(id));
  const insets = useSafeAreaInsets();
  const { isTablet, width, height } = useLayout();
  const addLine = useOrderStore((s) => s.addLine);
  const addToOrder = useOrderStore((s) => s.addToOrder);
  const addToTable = useOrderStore((s) => s.addToTable);
  const target = useOrderTarget();
  // AC tables pay AC prices; everything else the standard list.
  const list = usePriceList(target);

  const variants = useMemo(() => (item ? variantsOf(item) : []), [item]);
  const [variant, setVariant] = useState<VariantKey>(variants[0] ?? 'regular');
  const halfAllowed = item ? priceFor(item, variant, list)?.half != null : false;
  const [pickedSize, setSize] = useState<SizeKey>(halfAllowed ? 'half' : 'full');
  // If the chosen type has no half plate, it is sold as full.
  const size: SizeKey = halfAllowed ? pickedSize : 'full';
  const [style, setStyle] = useState<StyleKey>('dry');
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  /*
   * Motion. One value drives the scrim and the sheet so they stay in sync.
   * Phone: a bottom sheet slides up from the screen edge by its own height (drawer curve).
   * Tablet: a centred card fades in from scale 0.96 (a modal keeps its centre origin).
   * Reduced motion: fade only. Exit runs the same path back, a bit faster.
   */
  const reduceMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  // Until measured, park the sheet a full screen below so it can't flash in place.
  const [sheetH, setSheetH] = useState(height);
  const [measured, setMeasured] = useState(false);
  const closing = useRef(false);
  const slides = !isTablet && !reduceMotion;
  const readyToEnter = !slides || measured;

  useEffect(() => {
    if (!readyToEnter) return;
    Animated.timing(progress, {
      toValue: 1,
      duration: slides ? duration.sheetIn : duration.cardIn,
      easing: slides ? ease.drawer : ease.out,
      useNativeDriver: nativeDriver,
    }).start();
  }, [readyToEnter, slides, progress]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, {
      toValue: 0,
      duration: slides ? duration.sheetOut : duration.cardOut,
      easing: slides ? ease.drawer : ease.out,
      useNativeDriver: nativeDriver,
    }).start(() => (router.canGoBack() ? router.back() : router.replace('/menu')));
  }, [progress, slides]);

  // Android back button closes with the same motion as the ✕.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  useEffect(() => {
    if (!item) router.replace('/menu');
  }, [item]);
  if (!item) return null;

  // A single type is still shown (e.g. only "Paneer"), so the cashier sees what the dish is.
  const showType = hasType(item) && variants.length > 1;
  const showStyle = !!item.styles;
  const showSize = hasHalf(item, list);
  const addOns = item.addOns?.filter((x) => selectedAddOns.includes(x.id)) ?? [];
  const unit = priceOf(item, variant, size, list) + addOns.reduce((sum, x) => sum + x.price, 0);
  const total = unit * qty;
  const vLabel = variantLabel(item, variant);
  const sizeName = item.sizeLabels?.[size] ?? (size === 'half' ? 'Half' : 'Full');

  const typeOptions = variants.map((v) => ({
    key: v,
    label: variantLabel(item, v),
    left: () => <FoodMark variant={v} size={isTablet ? 18 : 16} />,
  }));

  const sizeOptions = (['half', 'full'] as SizeKey[])
    .filter((s) => s === 'full' || halfAllowed)
    .map((s) => ({
      key: s,
      label: `${item.sizeLabels?.[s] ?? (s === 'half' ? 'Half' : 'Full')}  ${formatRupees(priceOf(item, variant, s, list))}`,
    }));

  const add = () => {
    const line = {
      itemId: item.id,
      name: item.name,
      billName: billNameOf(item, variant),
      variant,
      variantLabel: showType ? vLabel : '',
      size,
      sizeLabel: showSize ? sizeName : '',
      ...(addOns.length ? { addOns } : null),
      ...(showStyle ? { style, styleLabel: STYLE_LABEL[style] } : null),
      unitPrice: unit,
    };
    // Straight to the order. No exit animation here: speed matters more at the counter.
    closing.current = true;
    if (target.kind === 'cart') {
      addLine(line, qty);
      router.replace('/cart');
    } else if (target.kind === 'order') {
      addToOrder(target.no, line, qty);
      // Back to that order's screen (screen 8), closing the menu on the way.
      router.dismissTo({ pathname: '/dine/[no]', params: { no: String(target.no) } });
    } else {
      // First dish on a free table (or a new share): the order is created now.
      const no = addToTable(target.table, line, qty);
      if (no == null) {
        router.back();
        return;
      }
      router.dismissTo('/orders');
      router.push({ pathname: '/dine/[no]', params: { no: String(no) } });
    }
  };

  const sheetMotion = reduceMotion
    ? { opacity: progress }
    : isTablet
      ? {
          opacity: progress,
          transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
        }
      : {
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [sheetH, 0] }) }],
        };

  const sheetWidth = isTablet ? Math.min(540, width - 48) : width;
  const segH = isTablet ? 56 : 50;

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable style={styles.fill} onPress={close} accessibilityLabel="Close" accessibilityRole="button" />
      </Animated.View>
      <View
        style={[styles.holder, isTablet ? styles.holderCenter : styles.holderBottom]}
        pointerEvents="box-none"
      >
        <Animated.View
          onLayout={(e) => {
            if (measured) return;
            setSheetH(e.nativeEvent.layout.height);
            setMeasured(true);
          }}
          style={[
            styles.sheet,
            isTablet ? styles.sheetCard : styles.sheetBottom,
            { width: sheetWidth, maxHeight: height - (isTablet ? 80 : insets.top + 24) },
            sheetMotion,
          ]}
          accessibilityViewIsModal
        >
          <ScrollView
            bounces={false}
            contentContainerStyle={[styles.sheetContent, { paddingBottom: (isTablet ? 20 : insets.bottom + 16) }]}
          >
            <View style={[styles.art, { height: isTablet ? 220 : 180 }]}>
              <FoodImage item={item} width={isTablet ? 280 : 230} />
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
                style={({ pressed }) => [styles.close, pressed && { backgroundColor: colors.redTint }]}
              >
                <Icon name="close" size={22} />
              </Pressable>
            </View>

            <View style={styles.titleRow}>
              {variant !== 'regular' ? <FoodMark variant={variant} size={20} /> : null}
              <Txt size={isTablet ? 24 : 21} weight="semibold" style={{ flex: 1 }}>
                {showType ? displayName(item, variant) : item.name}
              </Txt>
            </View>

            <ClockLine />
            {item.description ? (
              <Txt size={13} color={colors.muted} style={styles.description}>
                {item.description}
              </Txt>
            ) : null}

            {showType ? (
              <Row label="TYPE">
                <Segmented
                  options={typeOptions}
                  value={variant}
                  onChange={setVariant}
                  height={segH}
                  fontSize={isTablet ? 16 : 14}
                  accessibilityLabel="Type"
                />
              </Row>
            ) : null}

            {showStyle ? (
              <Row label="DRY / GRAVY">
                <Segmented
                  options={STYLE_OPTIONS}
                  value={style}
                  onChange={setStyle}
                  height={segH}
                  fontSize={isTablet ? 16 : 15}
                  accessibilityLabel="Dry or gravy"
                />
              </Row>
            ) : null}

            {showSize ? (
              <Row label="SIZE">
                <Segmented
                  options={sizeOptions}
                  value={size}
                  onChange={setSize}
                  height={segH}
                  fontSize={isTablet ? 16 : 15}
                  accessibilityLabel="Size"
                />
              </Row>
            ) : null}

            {item.addOns?.length ? (
              <Row label="EXTRAS">
                <View style={styles.addOns}>
                  {item.addOns.map((addOn) => {
                    const selected = selectedAddOns.includes(addOn.id);
                    return (
                      <Pressable
                        key={addOn.id}
                        onPress={() => setSelectedAddOns((current) =>
                          selected ? current.filter((id) => id !== addOn.id) : [...current, addOn.id],
                        )}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        style={[styles.addOn, selected && styles.addOnSelected]}
                      >
                        <Txt size={13} weight={selected ? 'semibold' : 'medium'} style={{ flex: 1 }}>
                          {addOn.name}
                        </Txt>
                        <Txt size={13} weight="semibold" color={selected ? colors.red : colors.muted} tabular>
                          {selected ? '✓ ' : '+ '}{formatRupees(addOn.price)}
                        </Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </Row>
            ) : null}

            <Row label="QUANTITY" inline>
              <QtyStepper
                value={qty}
                min={1}
                onDecrement={() => setQty((q) => Math.max(1, q - 1))}
                onIncrement={() => setQty((q) => Math.min(99, q + 1))}
                size={isTablet ? 52 : 46}
              />
            </Row>

            <AppButton
              label={`${target.kind === 'cart' ? 'Add to order' : 'Add to table'} · ${formatRupees(total)}`}
              onPress={add}
              height={isTablet ? 60 : 56}
              fontSize={17}
              style={styles.addBtn}
            />
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = themedStyles(() => ({
  root: {
    flex: 1,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrim,
  },
  fill: {
    flex: 1,
  },
  holder: {
    flex: 1,
    alignItems: 'center',
  },
  holderBottom: {
    justifyContent: 'flex-end',
  },
  holderCenter: {
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: colors.surface,
    overflow: 'hidden',
    ...shadowLifted,
  },
  sheetBottom: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  sheetCard: {
    borderRadius: 22,
  },
  sheetContent: {
    padding: 16,
    gap: 16,
  },
  art: {
    backgroundColor: colors.tile,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  description: {
    lineHeight: 19,
  },
  addOns: {
    gap: 8,
  },
  addOn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
  },
  addOnSelected: {
    borderColor: colors.red,
    backgroundColor: colors.redTint,
  },
  row: {
    gap: 8,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: {
    letterSpacing: 1,
  },
  addBtn: {
    marginTop: 4,
  },
}));
