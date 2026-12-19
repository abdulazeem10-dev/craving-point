import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../../components/AppButton';
import { FoodMark } from '../../components/FoodMark';
import { Icon } from '../../components/Icon';
import { Chip, ChipRow, EmptyText, goBack } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { ConfirmDialog } from '../../components/PopCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import { categoriesOf, matchesSearch, plainName, startingPrice, variantsOf, type CategoryId, type MenuItem } from '../../data/menu';
import { useLayout } from '../../hooks/useLayout';
import { useMenuItems, useMenuStore } from '../../store/menuStore';
import { showToast } from '../../store/toastStore';
import { planPrintedMenu } from '../../sync/convert';
import { useDocStore } from '../../sync/docStore';
import { colors, radius, shadow, themedStyles } from '../../theme';
import { formatRupees, plural } from '../../utils/format';

type Filter = 'all' | 'soldout' | CategoryId;

/** Every dish: mark it sold out here, or tap it to change its name and prices. */
export default function ManageMenuScreen() {
  const insets = useSafeAreaInsets();
  const { gutter, maxContent } = useLayout();
  const menu = useMenuItems();
  const saved = useDocStore((s) => s.data.menu);
  const toggleSoldOut = useMenuStore((s) => s.toggleSoldOut);
  const toggleFavorite = useMenuStore((s) => s.toggleFavorite);
  const applyPrintedMenu = useMenuStore((s) => s.applyPrintedMenu);
  const [asking, setAsking] = useState(false);
  const categories = useMemo(() => categoriesOf(menu), [menu]);
  const soldOut = menu.filter((m) => m.soldOut).length;
  // What bringing in the printed menu would change. Nothing to offer once it is in.
  const plan = useMemo(() => planPrintedMenu(saved), [saved]);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    const rank = (m: MenuItem) => categories.findIndex((c) => c.id === m.category);
    return menu
      .filter((m) => filter === 'all' || (filter === 'soldout' ? m.soldOut : m.category === filter))
      .filter((m) => matchesSearch(m, search))
      .sort((a, b) => rank(a) - rank(b));
  }, [menu, categories, filter, search]);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Menu & prices"
        subtitle={`${plural(menu.length, 'dish', 'dishes')}${soldOut ? ` · ${soldOut} sold out` : ''}`}
        onBack={() => goBack()}
        right={
          <AppButton
            label="Add dish"
            height={44}
            fontSize={14}
            onPress={() => router.push('/manage/dish')}
            style={styles.add}
          />
        }
      />
      <FlatList
        data={list}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { paddingHorizontal: gutter, maxWidth: maxContent, paddingBottom: insets.bottom + 24 },
        ]}
        ListHeaderComponent={
          <View style={styles.head}>
            <TextField
              label="Search dishes"
              hideLabel
              icon="search"
              value={search}
              onChangeText={setSearch}
              placeholder="Dish name or quick code"
              autoCorrect={false}
            />
            <ChipRow label="Show">
              <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
              <Chip label="Sold out" selected={filter === 'soldout'} onPress={() => setFilter('soldout')} />
              {categories.map((c) => (
                <Chip key={c.id} label={c.label} selected={filter === c.id} onPress={() => setFilter(c.id)} />
              ))}
            </ChipRow>
          </View>
        }
        ListEmptyComponent={<EmptyText>No dishes match.</EmptyText>}
        ListFooterComponent={
          plan.changed + plan.added > 0 ? (
            <View style={styles.printed}>
              <Txt size={13} color={colors.muted}>
                The new printed menu has other prices for {plural(plan.changed, 'dish', 'dishes')} and{' '}
                {plural(plan.added, 'dish', 'dishes')} that are not here.
              </Txt>
              <AppButton
                label="Use the new printed menu"
                variant="outline"
                fontSize={14}
                onPress={() => setAsking(true)}
                left={<Icon name="book" size={18} color={colors.red} />}
              />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <DishRow item={item} onToggle={() => toggleSoldOut(item.id)} onStar={() => toggleFavorite(item.id)} />
        )}
      />
      {asking ? (
        <ConfirmDialog
          title="Use the new printed menu?"
          message={`${plural(plan.changed, 'dish', 'dishes')} with the same name ${
            plan.changed === 1 ? 'gets' : 'get'
          } the printed types and prices, and ${plural(plan.added, 'dish', 'dishes')} ${
            plan.added === 1 ? 'is' : 'are'
          } added. ${plural(plan.kept, 'dish', 'dishes')} that ${
            plan.kept === 1 ? 'is' : 'are'
          } not on it stay as they are. Photos, stars and quick codes are kept. Every device gets the new prices.`}
          confirmLabel="Use the printed menu"
          cancelLabel="Keep my menu"
          onConfirm={() => {
            applyPrintedMenu();
            setAsking(false);
            showToast('The printed menu is in use');
          }}
          onCancel={() => setAsking(false)}
        />
      ) : null}
    </View>
  );
}

function DishRow({ item, onToggle, onStar }: { item: MenuItem; onToggle: () => void; onStar: () => void }) {
  const soldOut = item.soldOut ?? false;
  const std = startingPrice(item, 'std');
  const ac = startingPrice(item, 'ac');
  const marks = variantsOf(item).filter((v) => v !== 'regular');
  const name = item.priceTitle ? `${plainName(item)} ${formatRupees(std)}` : item.name;
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onStar}
        accessibilityRole="switch"
        accessibilityState={{ checked: item.favorite ?? false }}
        accessibilityLabel={`${name} favourite`}
        style={({ pressed }) => [styles.star, pressed && { opacity: 0.6 }]}
      >
        <Icon name="star" size={21} color={item.favorite ? colors.egg : colors.line} strokeWidth={item.favorite ? 2.6 : 2} />
      </Pressable>
      <Pressable
        onPress={() => router.push({ pathname: '/manage/dish', params: { id: item.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${name}`}
        style={({ pressed }) => [styles.rowMain, pressed && { backgroundColor: colors.redTint }]}
      >
        <Txt size={15} weight="semibold" color={soldOut ? colors.faint : colors.ink}>
          {name}
        </Txt>
        <View style={styles.meta}>
          {marks.map((v) => (
            <FoodMark key={v} variant={v} size={13} />
          ))}
          <Txt size={13} color={colors.muted} tabular>
            from {formatRupees(std)}
            {ac !== std ? ` · AC ${formatRupees(ac)}` : ''}
            {item.shortCode ? ` · ${item.shortCode}` : ''}
          </Txt>
        </View>
      </Pressable>
      <Pressable
        onPress={onToggle}
        accessibilityRole="switch"
        accessibilityState={{ checked: !soldOut }}
        accessibilityLabel={`${name} available`}
        style={({ pressed }) => [styles.toggle, soldOut ? styles.toggleOff : styles.toggleOn, pressed && { opacity: 0.7 }]}
      >
        <Txt size={13} weight="semibold" color={soldOut ? colors.red : colors.paid}>
          {soldOut ? 'Sold out' : 'Available'}
        </Txt>
      </Pressable>
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  add: {
    marginRight: 8,
  },
  list: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 14,
    gap: 8,
  },
  head: {
    gap: 12,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingRight: 10,
    ...shadow,
  },
  rowMain: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggle: {
    minWidth: 92,
    height: 44,
    borderRadius: radius.button,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleOn: {
    backgroundColor: colors.paidTint,
  },
  toggleOff: {
    backgroundColor: colors.redTint,
  },
  star: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  printed: {
    marginTop: 12,
    gap: 10,
  },
}));
