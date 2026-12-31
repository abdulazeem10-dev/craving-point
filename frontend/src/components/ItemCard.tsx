import { memo, useState } from 'react';
import { View } from 'react-native';

import { hasHalf, plainName, startingPrice, variantsOf, type MenuItem, type PriceList } from '../data/menu';
import { colors, radius, shadow, themedStyles } from '../theme';
import { formatRupees } from '../utils/format';
import { PressScale } from './AppButton';
import { FoodImage } from './FoodImage';
import { FoodMark } from './FoodMark';
import { Icon } from './Icon';
import { Txt } from './Txt';

interface Props {
  item: MenuItem;
  onPress: (item: MenuItem) => void;
  /** 'row' = picture left (phones). 'tile' = picture on top (tablet grid). */
  layout: 'row' | 'tile';
  /** How many of this item are already in the cart. */
  inCart?: number;
  /** AC tables show AC prices. */
  list: PriceList;
  /** Listed, but cannot be ordered right now. */
  soldOut?: boolean;
}

function Marks({ item }: { item: MenuItem }) {
  const vs = variantsOf(item).filter((v) => v !== 'regular');
  if (vs.length === 0 && !item.favorite) return null;
  return (
    <View style={styles.marks}>
      {vs.map((v) => (
        <FoodMark key={v} variant={v} size={15} />
      ))}
      {item.favorite ? <Icon name="star" size={15} color={colors.egg} strokeWidth={2.4} /> : null}
    </View>
  );
}

function PriceRow({
  item,
  multi,
  list,
  soldOut,
  showAdd = true,
}: {
  item: MenuItem;
  multi: boolean;
  list: PriceList;
  soldOut: boolean;
  showAdd?: boolean;
}) {
  return (
    <View style={styles.priceRow}>
      {/* A price-only tile already shows its price as the title. */}
      {item.priceTitle ? (
        <Txt size={12} color={colors.muted}>
          {plainName(item)}
        </Txt>
      ) : (
        <Txt size={15} weight="semibold" color={colors.red} tabular>
          {multi ? (
            <>
              <Txt size={12} color={colors.muted}>from </Txt>
              {formatRupees(startingPrice(item, list))}
            </>
          ) : (
            formatRupees(startingPrice(item, list))
          )}
        </Txt>
      )}
      {soldOut ? (
        <Txt size={12} weight="semibold" color={colors.muted} style={styles.soldOutText}>
          Sold out
        </Txt>
      ) : showAdd ? (
        <View style={styles.addDot}>
          <Icon name="plus" size={22} color="#FFFFFF" strokeWidth={2.6} />
        </View>
      ) : null}
    </View>
  );
}

function CartBadge({ n, left }: { n: number; left?: boolean }) {
  if (!n) return null;
  return (
    <View style={[styles.badge, left ? styles.badgeLeft : styles.badgeRight]} accessibilityLabel={`${n} in order`}>
      <Txt size={12} weight="bold" color="#FFFFFF" tabular>
        {n}
      </Txt>
    </View>
  );
}

export const ItemCard = memo(function ItemCard({ item, onPress, layout, inCart = 0, list, soldOut = false }: Props) {
  const [tileWidth, setTileWidth] = useState(0);
  const multi = variantsOf(item).length > 1 || hasHalf(item, list);
  // Cold drinks and water have no name of their own: the price is the title.
  const title = item.priceTitle ? formatRupees(startingPrice(item, list)) : item.name;
  const a11y = `${item.priceTitle ? `${plainName(item)} ${title}` : item.name}${soldOut ? ', sold out' : ''}`;

  if (layout === 'tile') {
    return (
      <PressScale onPress={() => onPress(item)} accessibilityRole="button" accessibilityLabel={a11y} outerStyle={styles.tileOuter} disabled={soldOut} style={[styles.card, styles.tile, soldOut && styles.soldOut]}>
        <View style={styles.tileArt} onLayout={(e) => setTileWidth(e.nativeEvent.layout.width)}>
          <FoodImage item={item} width={tileWidth || 240} height={tileWidth || 240} />
          {!soldOut ? <View style={styles.tileAdd}><Icon name="plus" size={20} color="#FFFFFF" strokeWidth={2.6} /></View> : null}
        </View>
        <View style={styles.tileBody}>
          <Txt size={item.priceTitle ? 22 : 17} weight={item.priceTitle ? 'bold' : 'semibold'} numberOfLines={2} style={styles.name} tabular>
            {title}
          </Txt>
          <View style={styles.tileMeta}><Marks item={item} /><PriceRow item={item} multi={multi} list={list} soldOut={soldOut} showAdd={false} /></View>
        </View>
        <CartBadge n={inCart} left />
      </PressScale>
    );
  }

  return (
    <PressScale onPress={() => onPress(item)} accessibilityRole="button" accessibilityLabel={a11y} outerStyle={styles.tileOuter} disabled={soldOut} style={[styles.card, styles.row, soldOut && styles.soldOut]}>
      <View style={styles.rowArt}>
        <FoodImage item={item} width={92} />
      </View>
      <View style={styles.rowBody}>
        <Txt size={item.priceTitle ? 22 : 15} weight={item.priceTitle ? 'bold' : 'semibold'} numberOfLines={2} style={styles.name} tabular>
          {title}
        </Txt>
        <Marks item={item} />
        <PriceRow item={item} multi={multi} list={list} soldOut={soldOut} />
      </View>
      <CartBadge n={inCart} left />
    </PressScale>
  );
});

const styles = themedStyles(() => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    ...shadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 10,
    minHeight: 96,
  },
  rowArt: {
    width: 100,
    height: 80,
    borderRadius: 10,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  tileOuter: {
    flex: 1,
  },
  tile: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 14,
  },
  tileArt: {
    aspectRatio: 1,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileAdd: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBody: {
    padding: 11,
    paddingTop: 10,
    gap: 5,
    flex: 1,
  },
  tileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 'auto',
  },
  name: {
    minHeight: 21,
  },
  marks: {
    flexDirection: 'row',
    gap: 5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  soldOut: {
    opacity: 0.55,
  },
  soldOutText: {
    lineHeight: 48,
  },
  addDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLeft: {
    left: 8,
  },
  badgeRight: {
    right: 8,
  },
  badge: {
    position: 'absolute',
    top: 8,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
