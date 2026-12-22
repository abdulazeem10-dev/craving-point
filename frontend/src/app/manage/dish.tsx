import { withManagementLock } from '../../components/ManagementLock';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Keyboard, View } from 'react-native';

import { messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { FoodImage } from '../../components/FoodImage';
import { Icon } from '../../components/Icon';
import { Chip, EmptyText, ManageScreen, Notice, Panel, goBack } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { ConfirmDialog } from '../../components/PopCard';
import { Txt } from '../../components/Txt';
import {
  CATEGORIES,
  DEFAULT_VARIANT_LABELS,
  categoriesOf,
  variantsOf,
  type CategoryId,
  type ListPrices,
  type MenuItem,
  type OrderKind,
  type Price,
  type VariantKey,
} from '../../data/menu';
import { newItemId, useMenuItem, useMenuItems, useMenuStore } from '../../store/menuStore';
import { ORDER_TYPE_LABEL } from '../../store/orderStore';
import { colors, themedStyles } from '../../theme';
import { pickPhoto } from '../../utils/photo';

/** The four prices of one type, as typed. */
interface PriceForm {
  stdFull: string;
  stdHalf: string;
  acFull: string;
  acHalf: string;
}

const EMPTY: PriceForm = { stdFull: '', stdHalf: '', acFull: '', acHalf: '' };
const TYPES: VariantKey[] = ['veg', 'egg', 'nonveg'];
const KINDS: OrderKind[] = ['dinein', 'takeaway', 'delivery'];
const LIST = '/manage/menu';

const text = (n?: number) => (n == null ? '' : String(n));

const toForm = (p?: ListPrices): PriceForm =>
  p
    ? { stdFull: text(p.std.full), stdHalf: text(p.std.half), acFull: text(p.ac.full), acHalf: text(p.ac.half) }
    : EMPTY;

const toPrice = (full: string, half: string): Price =>
  half ? { full: Number(full), half: Number(half) } : { full: Number(full) };

function fromForm(f: PriceForm): ListPrices {
  const std = toPrice(f.stdFull, f.stdHalf);
  // No AC price typed: AC tables pay the same.
  return { std, ac: f.acFull ? toPrice(f.acFull, f.acHalf) : std };
}

function priceError(f: PriceForm): string | null {
  if (!(Number(f.stdFull) > 0)) return 'Enter the full price.';
  if (f.acFull && !(Number(f.acFull) > 0)) return 'The AC full price must be more than 0.';
  if (!f.acFull && f.acHalf) return 'Enter the AC full price too.';
  if (f.acFull && f.stdHalf && !f.acHalf) return 'Enter the AC half price too.';
  for (const [half, full] of [
    [f.stdHalf, f.stdFull],
    [f.acHalf, f.acFull],
  ]) {
    if (half && !(Number(half) > 0)) return 'A half price must be more than 0. Leave it empty if there is no half plate.';
    if (half && Number(half) >= Number(full)) return 'Half must cost less than full.';
  }
  return null;
}

/** Adds a dish, or with `?id=` changes one. Orders already placed keep the price they were made with. */
function DishScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const item = useMenuItem(id ?? '');
  // The dish as it was when the page opened, so it stays on screen while a delete closes the page.
  const [start] = useState(item);
  if (id && !start) {
    return (
      <ManageScreen title="Dish" fallback={LIST}>
        <Panel>
          <EmptyText>This dish is not on the menu.</EmptyText>
        </Panel>
      </ManageScreen>
    );
  }
  return <DishForm item={start} />;
}

function DishForm({ item }: { item?: MenuItem }) {
  const saveItem = useMenuStore((s) => s.saveItem);
  const removeItem = useMenuStore((s) => s.removeItem);
  const menu = useMenuItems();

  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState<CategoryId>(item?.category ?? 'rice');
  const [types, setTypes] = useState<VariantKey[]>(() => (item ? variantsOf(item).filter((v) => v !== 'regular') : []));
  const [prices, setPrices] = useState<Record<VariantKey, PriceForm>>(() => ({
    veg: toForm(item?.prices.veg),
    egg: toForm(item?.prices.egg),
    nonveg: toForm(item?.prices.nonveg),
    regular: toForm(item?.prices.regular),
  }));
  // Sections of its own besides the known ones.
  const [ownSection, setOwnSection] = useState('');
  const sections = [...CATEGORIES, ...categoriesOf(menu).filter((c) => !CATEGORIES.some((k) => k.id === c.id))];
  const [photo, setPhoto] = useState<MenuItem['image']>(item?.image);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [shortCode, setShortCode] = useState(item?.shortCode ?? '');
  const [soldFor, setSoldFor] = useState<OrderKind[]>(item?.soldFor ?? KINDS);
  const [favorite, setFavorite] = useState(item?.favorite ?? false);
  const [dryGravy, setDryGravy] = useState(item?.styles ?? false);
  const [tried, setTried] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const labelOf = (v: VariantKey) => item?.labels?.[v] ?? DEFAULT_VARIANT_LABELS[v];
  // No type chosen: the dish has one price.
  const priced: VariantKey[] = types.length ? TYPES.filter((t) => types.includes(t)) : ['regular'];
  const nameError = name.trim() ? null : 'Enter the dish name.';
  const code = shortCode.trim().toUpperCase();
  const sameCode = code ? menu.find((m) => m.id !== item?.id && m.shortCode?.toUpperCase() === code) : undefined;
  const codeError = sameCode ? `${sameCode.name} has this code already.` : null;
  const ready = !nameError && !codeError && soldFor.length > 0 && priced.every((v) => !priceError(prices[v]));

  const save = () => {
    if (!ready) {
      setTried(true);
      return;
    }
    Keyboard.dismiss();
    const saved: MenuItem = {
      id: item?.id ?? newItemId(),
      name: name.trim(),
      category: ownSection.trim() || category,
      prices: Object.fromEntries(priced.map((v) => [v, fromForm(prices[v])])),
    };
    if (item?.labels) saved.labels = item.labels;
    if (item?.priceTitle) saved.priceTitle = true;
    // The type stays out of the name as long as the types are the same ("Boiled Egg").
    if (item?.hideType && types.join() === variantsOf(item).join()) saved.hideType = true;
    if (dryGravy) saved.styles = true;
    if (favorite) saved.favorite = true;
    if (code) saved.shortCode = code;
    if (soldFor.length < KINDS.length) saved.soldFor = soldFor;
    if (item?.soldOut) saved.soldOut = true;
    if (photo) saved.image = photo;
    saveItem(saved);
    goBack(LIST);
  };

  const choosePhoto = async () => {
    setPhotoError(null);
    try {
      const uri = await pickPhoto();
      if (uri) setPhoto({ uri });
    } catch (e) {
      setPhotoError(messageOf(e, 'Could not read that photo.'));
    }
  };

  return (
    <ManageScreen title={item ? 'Edit dish' : 'Add dish'} subtitle={item?.name} fallback={LIST}>
      <Panel title="Dish">
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Fried Rice"
          maxLength={50}
          autoCapitalize="words"
          error={tried ? nameError : null}
        />
        <Txt size={13} weight="semibold">
          Section
        </Txt>
        <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Section">
          {sections.map((c) => (
            <Chip
              key={c.id}
              label={c.label}
              selected={!ownSection.trim() && category === c.id}
              onPress={() => {
                setCategory(c.id);
                setOwnSection('');
              }}
            />
          ))}
        </View>
        <TextField label="New section" optional value={ownSection} onChangeText={setOwnSection} placeholder="Starters" maxLength={24} autoCapitalize="words" />
        <TextField
          label="Quick code"
          optional
          value={shortCode}
          onChangeText={setShortCode}
          placeholder="72 or GS"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          error={codeError}
        />
      </Panel>

      <Panel title="Photo" note="Shown on the menu in place of the drawing.">
        <View style={styles.photo}>
          {photo ? (
            <Image source={photo} style={styles.picture} accessibilityLabel="Dish photo" />
          ) : (
            <FoodImage item={{ id: '', name, category, prices: {} }} width={160} />
          )}
        </View>
        {photoError ? <Notice bad text={photoError} /> : null}
        <View style={styles.row}>
          <AppButton
            label={photo ? 'Change' : 'Choose photo'}
            variant="outline"
            fontSize={15}
            onPress={choosePhoto}
            left={<Icon name="camera" size={20} color={colors.red} />}
            style={styles.flex}
          />
          {photo ? <AppButton label="Remove" variant="light" fontSize={15} onPress={() => setPhoto(undefined)} style={styles.flex} /> : null}
        </View>
      </Panel>

      <Panel title="Types" note="Choose every type this dish comes in. Choose none if it has one price.">
        <View style={styles.wrap}>
          {TYPES.map((t) => (
            <Chip
              key={t}
              role="checkbox"
              label={labelOf(t)}
              selected={types.includes(t)}
              onPress={() => setTypes((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))}
            />
          ))}
        </View>
        <Txt size={13} weight="semibold">
          Extra choice
        </Txt>
        <View style={styles.wrap}>
          <Chip role="checkbox" label="Dry or gravy" selected={dryGravy} onPress={() => setDryGravy((v) => !v)} />
          <Chip role="checkbox" label="Favourite: show first" selected={favorite} onPress={() => setFavorite((v) => !v)} />
        </View>
        <Txt size={13} weight="semibold">
          Sold for
        </Txt>
        <View style={styles.wrap}>
          {KINDS.map((k) => (
            <Chip
              key={k}
              role="checkbox"
              label={ORDER_TYPE_LABEL[k]}
              selected={soldFor.includes(k)}
              onPress={() => setSoldFor((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))}
            />
          ))}
        </View>
        {soldFor.length === 0 ? (
          <Txt size={13} weight="medium" color={colors.red}>
            Choose at least one. To stop selling it for now, mark it sold out instead.
          </Txt>
        ) : null}
      </Panel>

      {priced.map((v) => (
        <PricePanel
          key={v}
          title={v === 'regular' ? 'Price' : `${labelOf(v)} price`}
          value={prices[v]}
          onChange={(next) => setPrices((p) => ({ ...p, [v]: next }))}
          error={tried ? priceError(prices[v]) : null}
        />
      ))}

      {tried && !ready ? <Notice bad text="Not saved yet. Fix the fields marked in red." /> : null}
      <AppButton label={item ? 'Save changes' : 'Add to menu'} onPress={save} height={56} />

      {item ? (
        <AppButton label="Delete dish" variant="outline" fontSize={15} onPress={() => setDeleting(true)} />
      ) : null}

      {item && deleting ? (
        <ConfirmDialog
          title={`Delete ${item.name}?`}
          message="It leaves the menu on every device. Old bills keep it. To stop selling it for today only, mark it sold out instead."
          confirmLabel="Delete dish"
          cancelLabel="Keep dish"
          onConfirm={() => {
            removeItem(item.id);
            goBack(LIST);
          }}
          onCancel={() => setDeleting(false)}
        />
      ) : null}
    </ManageScreen>
  );
}

function PricePanel({
  title,
  value,
  onChange,
  error,
}: {
  title: string;
  value: PriceForm;
  onChange: (next: PriceForm) => void;
  error: string | null;
}) {
  const field = (key: keyof PriceForm, label: string, hint: string) => (
    <TextField
      label={label}
      prefix="₹"
      value={value[key]}
      onChangeText={(t) => onChange({ ...value, [key]: t.replace(/\D/g, '') })}
      keyboardType="number-pad"
      maxLength={6}
      placeholder={hint}
      accessibilityLabel={`${title}, ${label}`}
      style={styles.flex}
    />
  );
  return (
    <Panel title={title} note="Leave Half empty if there is no half plate. Leave both AC prices empty if AC tables pay the same.">
      <View style={styles.row}>
        {field('stdFull', 'Full', '0')}
        {field('stdHalf', 'Half', 'None')}
      </View>
      <View style={styles.row}>
        {field('acFull', 'AC full', 'Same')}
        {field('acHalf', 'AC half', value.acFull ? 'None' : 'Same')}
      </View>
      {error ? (
        <Txt size={13} weight="medium" color={colors.red}>
          {error}
        </Txt>
      ) : null}
    </Panel>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photo: {
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 12,
    backgroundColor: colors.tile,
  },
  picture: {
    width: 200,
    height: 150,
    borderRadius: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
}));

export default withManagementLock(DishScreen);
