import { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, TextInputProps } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { money } from '../../pos/helpers';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Chip, Empty, Sheet } from '../../pos/ui';
import { useShallow } from 'zustand/react/shallow';

const BASE_CATEGORIES = ['Combo Offers', 'Waffle', 'Chocolate Bowl', 'Pan Cake', 'Brownie', 'Craving Special', 'Bombolone', 'Churro', 'Cake', 'Beverages', 'Burgers', 'Rolls', 'Starters', 'Main Course', 'Rice', 'Shawarma Bowls', 'Momos'];
const UNITS = ['portion', 'plate', 'piece', 'kg', 'g', 'litre', 'ml', 'bottle', 'pack'];
const CHANNELS: [string, string][] = [['Dine-in', 'Dine-in'], ['Delivery', 'Delivery'], ['Takeaway', 'Pickup']];
const VARIANTS = [
  { key: 'veg', label: 'Veg', diet: 'Veg' },
  { key: 'egg', label: 'Egg', diet: 'Egg' },
  { key: 'chicken', label: 'Non-Veg', diet: 'Non-Veg' },
] as const;

function Field({ label, value, onChangeText, ...rest }: { label: string; value: string; onChangeText: (t: string) => void } & TextInputProps) {
  const C = usePosTheme();
  return (
    <View style={{ marginBottom: 12, flex: 1 }}>
      <Text style={labelStyle(C.ink)}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={C.muted}
        style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, backgroundColor: C.bg, borderColor: C.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}
        {...rest}
      />
    </View>
  );
}

function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const C = usePosTheme();
  return (
    <TouchableOpacity onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, marginRight: 14 }}>
      <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: value ? C.red : C.border, backgroundColor: value ? C.red : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value ? <Text style={{ color: '#fff', fontSize: 12, marginTop: -1 }}>✓</Text> : null}
      </View>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.ink }}>{label}</Text>
    </TouchableOpacity>
  );
}

// A dropdown like the website's <select>: tap to open the list below, tap an option to choose it.
function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  const C = usePosTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginBottom: 12, flex: 1 }}>
      <Text style={labelStyle(C.ink)}>{label}</Text>
      <TouchableOpacity activeOpacity={0.85} onPress={() => setOpen(!open)}
        style={[s.input, { backgroundColor: C.bg, borderColor: open ? C.red : C.border, flexDirection: 'row', alignItems: 'center' }]}>
        <Text style={{ flex: 1, fontFamily: Fonts.semiBold, fontSize: 14, color: C.ink }} numberOfLines={1}>{value}</Text>
        <Text style={{ color: C.muted, fontSize: 12 }}>{open ? '▴' : '▾'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={{ marginTop: 4, borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.card, overflow: 'hidden' }}>
          {options.map((o) => (
            <TouchableOpacity key={o} onPress={() => { onChange(o); setOpen(false); }}
              style={{ paddingHorizontal: 12, paddingVertical: 10, backgroundColor: o === value ? C.redSoft : 'transparent' }}>
              <Text style={{ fontFamily: o === value ? Fonts.semiBold : Fonts.regular, fontSize: 14, color: o === value ? C.red : C.ink }}>{o}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const NEW_CATEGORY = '＋ New category…';
const MAX_IMAGE_CHARS = 2_100_000; // about 1.5 MB, the same limit as the website

// One variant in the form. `single` = an existing variant sold at one price (drinks, water) instead of half/full.
type VState = { on: boolean; label: string; diet: string; single: boolean; half: string; full: string; price: string };
type Form = {
  name: string; category: string; shortCode: string; unit: string;
  variantKeys: string[]; variants: Record<string, VState>; price: string;
  channels: string[]; taxExempt: boolean; favorite: boolean; image: string;
};

function formFrom(m: any): Form {
  const str = (n: any) => (n != null && n !== '' ? String(n) : '');
  const own: any[] = Array.isArray(m?.variants) ? m.variants : [];
  // the standard Veg / Egg / Non-Veg variants plus any other variant this dish already has (e.g. 'regular')
  const variantKeys = [...new Set<string>([...VARIANTS.map((v) => v.key), ...own.map((v) => v.key)])];
  const variants: Record<string, VState> = {};
  for (const key of variantKeys) {
    const std: any = VARIANTS.find((v) => v.key === key);
    const ex = own.find((x: any) => x.key === key);
    const single = !!ex && ex.price != null && ex.half == null && ex.full == null;
    variants[key] = {
      on: !!ex,
      label: ex?.label ?? std?.label ?? key,
      diet: ex?.diet ?? std?.diet ?? 'Veg',
      single,
      half: str(ex?.half), full: str(ex?.full), price: str(ex?.price),
    };
  }
  return {
    name: m?.name || '',
    category: m?.category || 'Rice',
    shortCode: m?.shortCode || '',
    unit: m?.unit || 'portion',
    variantKeys,
    variants,
    price: m?.price && !(m?.variants?.length) ? String(m.price) : '',
    channels: Array.isArray(m?.channels) ? m.channels : ['Dine-in', 'Delivery', 'Takeaway'],
    taxExempt: !!m?.taxExempt,
    favorite: !!m?.favorite,
    image: m?.image || '',
  };
}

export default function AdminMenu() {
  const C = usePosTheme();
  const { data, commit, showToast } = usePos(useShallow((st) => ({ data: st.data, commit: st.commit, showToast: st.showToast })));
  const menu: any[] = Array.isArray(data.menu) ? data.menu : [];

  const [search, setSearch] = useState('');
  const [diets, setDiets] = useState<Set<string>>(new Set(['Veg', 'Egg', 'Non-Veg']));
  const [category, setCategory] = useState('All');
  const [avail, setAvail] = useState<'All' | 'Available' | 'Unavailable'>('All');
  const [editing, setEditing] = useState<{ item: any | null } | null>(null);
  const [form, setForm] = useState<Form>(formFrom(null));
  const [newCategory, setNewCategory] = useState<string | null>(null); // null = an existing category is chosen

  const categories = useMemo(() => [...new Set(menu.map((m) => m.category).filter(Boolean))].sort(), [menu]);
  const allCategories = useMemo(() => [...new Set([...BASE_CATEGORIES, ...menu.map((m) => m.category).filter(Boolean)])], [menu]);

  const allDiets = diets.size === 3;
  const filtered = menu.filter(
    (m) =>
      (allDiets || diets.has(m.diet) || (m.variants || []).some((v: any) => diets.has(v.diet))) &&
      (category === 'All' || m.category === category) &&
      (avail === 'All' || (avail === 'Available' ? m.available !== false : m.available === false)) &&
      (!search || String(m.name || '').toLowerCase().includes(search.toLowerCase()))
  );

  const toggleDiet = (d: string) => {
    const next = new Set(allDiets ? [] : diets);
    if (next.has(d)) next.delete(d); else next.add(d);
    setDiets(next.size === 0 ? new Set(['Veg', 'Egg', 'Non-Veg']) : next);
  };

  const open = (item: any | null) => {
    setForm(formFrom(item));
    setNewCategory(null);
    setEditing({ item });
  };

  const toggleAvailable = (m: any) => commit((d) => { const cur = d.menu.find((y: any) => y.id === m.id); if (cur) d.menu = d.menu.map((y: any) => (y === cur ? { ...cur, available: cur.available === false } : y)); });
  const toggleFavorite = (m: any) => commit((d) => { const cur = d.menu.find((y: any) => y.id === m.id); if (cur) d.menu = d.menu.map((y: any) => (y === cur ? { ...cur, favorite: !cur.favorite } : y)); });
  const remove = (m: any) =>
    Alert.alert('Delete menu item', `Delete ${m.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => commit((d) => { d.menu = d.menu.filter((x: any) => x.id !== m.id); }) },
    ]);

  const save = async () => {
    const m = editing?.item || {};
    const name = form.name.trim();
    if (!name) { showToast('Enter the dish name.'); return; }
    const category = (newCategory !== null ? newCategory : form.category).trim();
    if (!category) { showToast('Choose a category.'); return; }
    const shortCode = form.shortCode.trim().toUpperCase();
    if (shortCode && menu.some((y) => y.id !== m.id && String(y.shortCode || '').toUpperCase() === shortCode)) {
      showToast('That billing shortcut is already assigned to another item.');
      return;
    }
    const num = (t: string) => (Number(t) > 0 ? Number(t) : null);
    const enabled: any[] = [];
    for (const key of form.variantKeys) {
      const s = form.variants[key];
      if (!s.on) continue;
      const name = s.label || key;
      // AC prices are no longer used: AC tables pay the normal price, so drop any old ones
      const { acHalf: _h, acFull: _f, acPrice: _p, ...existing } = m.variants?.find((x: any) => x.key === key) || {};
      if (s.single) {
        const price = num(s.price);
        if (!price) { showToast(`Enter a price for ${name} variant.`); return; }
        enabled.push({ ...existing, key, label: s.label, diet: s.diet, half: null, full: null, price });
      } else {
        const half = num(s.half), full = num(s.full);
        if (!half && !full) { showToast(`Enter a price for ${name} variant.`); return; }
        enabled.push({ ...existing, key, label: s.label, diet: s.diet, half, full, price: null });
      }
    }
    const regular = num(form.price) || 0;
    if (!enabled.length && !regular) { showToast('Enter a price for this item.'); return; }
    if (!form.channels.length) { showToast('Select at least one order type for this dish.'); return; }
    const variantDiet = enabled.length
      ? (enabled.some((v) => v.diet === 'Non-Veg') ? 'Non-Veg' : enabled.some((v) => v.diet === 'Egg') ? 'Egg' : 'Veg')
      : m.diet || 'Veg';
    // same derived fields the website's posDish() keeps: lowest price, and half/full for single-variant dishes
    const prices = enabled.flatMap((v) => [v.half, v.full, v.price]).filter((p) => p != null).map(Number);
    const first = enabled[0];
    const halfFull = enabled.length === 1 && (first.half != null || first.full != null) ? { half: first.half, full: first.full } : null;
    const { acPrice: _ac, cheeseExtra: _ch, ...rest } = m; // AC prices and cheese extra are no longer offered
    const imageChanged = form.image !== (m.image || '');
    const x: any = {
      ...rest,
      id: m.id || 'M' + Date.now(),
      name, category, shortCode,
      unit: form.unit,
      channels: form.channels,
      taxExempt: form.taxExempt,
      diet: variantDiet,
      variants: enabled.length ? enabled : undefined,
      price: enabled.length ? Math.min(...prices) : regular,
      prices: halfFull,
      image: form.image,
      recipe: m.recipe || [],
      available: m.available !== false,
      favorite: form.favorite,
    };
    setEditing(null); // close first so a second tap cannot add the dish twice
    await commit((d) => {
      if (m.id) {
        d.menu = d.menu.map((y: any) => {
          if (y.id !== m.id) return y;
          const { acPrice: _a, cheeseExtra: _c, ...old } = y;
          return { ...old, ...x, image: imageChanged ? x.image : y.image || x.image, variantImages: y.variantImages || x.variantImages };
        });
      }
      else d.menu.push(x);
    });
    showToast(m.id ? 'Menu item updated' : 'Menu item added');
  };

  const priceText = (m: any) => (m.prices ? `Half ${m.prices.half == null ? '—' : money(m.prices.half)} · Full ${m.prices.full == null ? '—' : money(m.prices.full)}` : money(m.price));

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { showToast('Allow photo access to add a dish image.'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
    const a = res.canceled ? null : res.assets?.[0];
    if (!a?.base64) return;
    const uri = `data:${a.mimeType || 'image/jpeg'};base64,${a.base64}`;
    if (uri.length > MAX_IMAGE_CHARS) { showToast('Image must be 1.5 MB or smaller.'); return; }
    setForm((f) => ({ ...f, image: uri }));
  };

  const setV = (key: string, p: Partial<VState>) => setForm((f) => ({ ...f, variants: { ...f.variants, [key]: { ...f.variants[key], ...p } } }));

  return (
    <Screen>
      <Header
        title="Menu management"
        subtitle="Search dishes, check prices, and edit any menu item."
        right={<PrimaryButton label="＋ Add" onPress={() => open(null)} style={{ paddingVertical: 10, paddingHorizontal: 14 }} />}
      />
      <View style={{ paddingHorizontal: 16 }}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search dish name…"
          placeholderTextColor={C.muted}
          style={[s.search, { color: C.ink, backgroundColor: C.card, borderColor: C.border }]}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
          <Chip label="All" active={allDiets} onPress={() => setDiets(new Set(['Veg', 'Egg', 'Non-Veg']))} />
          {['Veg', 'Egg', 'Non-Veg'].map((d) => (
            <Chip key={d} label={d} active={!allDiets && diets.has(d)} onPress={() => toggleDiet(d)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
          <Chip label="All categories" active={category === 'All'} onPress={() => setCategory('All')} />
          {categories.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />)}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 6 }}>
          {(['All', 'Available', 'Unavailable'] as const).map((a) => <Chip key={a} label={a} active={avail === a} onPress={() => setAvail(a)} />)}
        </View>
        <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted, paddingVertical: 6 }}>
          {filtered.length} {filtered.length === 1 ? 'dish' : 'dishes'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 10 }} keyboardShouldPersistTaps="handled">
        {filtered.length === 0 ? (
          <Empty title="No dishes match these filters." hint="Change a filter or search another name." />
        ) : (
          filtered.map((m) => (
            <Card key={m.id}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{m.name}</Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 2 }}>
                    {m.shortCode ? `Code ${m.shortCode} · ` : ''}{m.unit || 'portion'}{m.taxExempt ? ' · GST exempt' : ''} · {(m.channels || ['Dine-in', 'Delivery', 'Takeaway']).join(', ')}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => toggleFavorite(m)} accessibilityRole="button" accessibilityLabel={m.favorite ? `Remove ${m.name} from favorites` : `Add ${m.name} to favorites`} style={{ padding: 4 }}>
                  <Text style={{ fontSize: 20, color: m.favorite ? '#eab308' : C.muted }}>{m.favorite ? '★' : '☆'}</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' }}>
                <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted }}>{m.category || 'Uncategorized'}</Text>
                {(m.variants || []).length
                  ? m.variants.map((v: any) => (
                      <View key={v.key} style={[s.badge, { backgroundColor: v.diet === 'Veg' ? C.greenSoft : C.redSoft }]}>
                        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: v.diet === 'Veg' ? C.green : C.red }}>{v.label || v.key}</Text>
                      </View>
                    ))
                  : <View style={[s.badge, { backgroundColor: m.diet === 'Veg' ? C.greenSoft : C.redSoft }]}><Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: m.diet === 'Veg' ? C.green : C.red }}>{m.diet || 'Veg'}</Text></View>}
              </View>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginTop: 8 }}>{priceText(m)}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' }}>
                <TouchableOpacity onPress={() => toggleAvailable(m)} style={[s.badge, { backgroundColor: m.available === false ? C.redSoft : C.greenSoft, paddingVertical: 8, paddingHorizontal: 12 }]}>
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: m.available === false ? C.red : C.green }}>{m.available === false ? 'Unavailable' : 'Available'}</Text>
                </TouchableOpacity>
                <View style={{ flex: 1 }} />
                <SecondaryButton label="Edit details" onPress={() => open(m)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} />
                <SecondaryButton label="Delete" danger onPress={() => remove(m)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} />
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Sheet visible={!!editing} onClose={() => setEditing(null)} title={editing?.item ? 'Edit menu item' : 'Add menu item'}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Field label="Dish name" value={form.name} onChangeText={(t) => setForm({ ...form, name: t })} />

          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Select label="Category" value={newCategory !== null ? NEW_CATEGORY : form.category} options={[...allCategories, NEW_CATEGORY]}
              onChange={(c) => { if (c === NEW_CATEGORY) setNewCategory(''); else { setNewCategory(null); setForm({ ...form, category: c }); } }} />
            <Field label="Billing shortcut" value={form.shortCode} onChangeText={(t) => setForm({ ...form, shortCode: t })} maxLength={12} placeholder="e.g. 72 or GS" autoCapitalize="characters" />
          </View>
          {newCategory !== null && <Field label="New category" value={newCategory} onChangeText={setNewCategory} placeholder="Type a new category" autoFocus />}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Select label="Selling unit" value={form.unit} options={UNITS} onChange={(u) => setForm({ ...form, unit: u })} />
            <View style={{ flex: 1 }} />
          </View>

          <Text style={[labelStyle(C.ink), { marginBottom: 2 }]}>Available variants</Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 6 }}>Select which types customers can choose. Set individual prices for each.</Text>
          <View style={{ marginBottom: 4 }}>
            {form.variantKeys.map((k) => <Check key={k} label={form.variants[k].label || k} value={form.variants[k].on} onChange={(on) => setV(k, { on })} />)}
          </View>
          {form.variantKeys.filter((k) => form.variants[k].on).map((k) => {
            const v = form.variants[k];
            return (
              <View key={k} style={{ marginTop: 6 }}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.ink, marginBottom: 6 }}>{k === 'chicken' ? 'Chicken' : v.label || k}</Text>
                {v.single ? (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Field label="Price (₹)" value={v.price} onChangeText={(t) => setV(k, { price: t })} keyboardType="numeric" />
                    <View style={{ flex: 1 }} />
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Field label="Half (₹)" value={v.half} onChangeText={(t) => setV(k, { half: t })} keyboardType="numeric" />
                    <Field label="Full (₹)" value={v.full} onChangeText={(t) => setV(k, { full: t })} keyboardType="numeric" />
                  </View>
                )}
              </View>
            );
          })}
          {!form.variantKeys.some((k) => form.variants[k].on) && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Price (₹)" value={form.price} onChangeText={(t) => setForm({ ...form, price: t })} keyboardType="numeric" />
              <View style={{ flex: 1 }} />
            </View>
          )}

          <Text style={labelStyle(C.ink)}>Available for</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
            {CHANNELS.map(([value, label]) => (
              <Check key={value} label={label} value={form.channels.includes(value)}
                onChange={(on) => setForm({ ...form, channels: on ? [...form.channels, value] : form.channels.filter((c) => c !== value) })} />
            ))}
          </View>
          <Check label="Exempt this item from GST" value={form.taxExempt} onChange={(v) => setForm({ ...form, taxExempt: v })} />
          <Check label="Show in favorites" value={form.favorite} onChange={(v) => setForm({ ...form, favorite: v })} />

          <Text style={[labelStyle(C.ink), { marginTop: 12 }]}>Dish image</Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 8 }}>Optional · JPG, PNG, or WebP · up to 1.5 MB</Text>
          {!!form.image && <Image source={{ uri: form.image }} style={{ width: 120, height: 120, borderRadius: 12, marginBottom: 8 }} contentFit="cover" />}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SecondaryButton label={form.image ? 'Change image' : 'Choose image'} onPress={pickImage} style={{ flex: 1 }} />
            {!!form.image && <SecondaryButton label="Remove dish image" danger onPress={() => setForm({ ...form, image: '' })} style={{ flex: 1 }} />}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <SecondaryButton label="Cancel" onPress={() => setEditing(null)} style={{ flex: 1 }} />
            <PrimaryButton label="Save menu item" onPress={save} style={{ flex: 1.4 }} />
          </View>
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

const labelStyle = (c: string) => ({ fontFamily: Fonts.semiBold, fontSize: 12.5, color: c, marginBottom: 6 });

const s = StyleSheet.create({
  search: { fontFamily: Fonts.regular, fontSize: 14, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11 },
});
