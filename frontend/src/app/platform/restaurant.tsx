import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { messageOf } from '../../api/client';
import { CheckRow } from '../../components/manage/CheckRow';
import { Chip, Notice, goBack } from '../../components/manage/ManageScreen';
import { SecretCard, type Secret } from '../../components/manage/SecretCard';
import { TextField } from '../../components/manage/TextField';
import { Button, Card, Page } from '../../components/platform/parts';
import { Txt } from '../../components/Txt';
import {
  BUSINESS_TYPES,
  FEATURES,
  loginSecret,
  platformApi,
  restaurantPath,
  usePlatform,
  type Restaurant,
} from '../../store/platformStore';
import { showToast } from '../../store/toastStore';
import { themedStyles } from '../../theme';

const HOME = '/platform/organizations';

const startForm = (r?: Restaurant) => ({
  name: r?.name ?? '',
  businessType: r?.businessType || 'restaurant',
  website: r?.website ?? '',
  phone: r?.phone ?? '',
  address: r?.address ?? '',
  gstin: r?.gstin ?? '',
  taxRate: String(r?.taxRate ?? 0),
  trialDays: '4',
  ownerName: r?.ownerName ?? '',
  email: r?.email ?? '',
  username: r?.username ?? '',
});

/** Adds a restaurant with its owner account, or with `?id=` changes one. */
export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const restaurant = usePlatform((s) => s.restaurants.find((r) => r.id === id));
  // The key fills in the form once the list has loaded, when this page is opened directly.
  return <RestaurantForm key={restaurant?.id ?? 'new'} id={id} restaurant={restaurant} />;
}

function RestaurantForm({ id, restaurant }: { id?: string; restaurant?: Restaurant }) {
  const [form, setForm] = useState(() => startForm(restaurant));
  const [features, setFeatures] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(FEATURES.map((f) => [f.key, f.always || restaurant?.features?.[f.key] !== false])),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<Secret | null>(null);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (busy) return;
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])) as typeof form;
    if (![clean.name, clean.ownerName, clean.email, clean.username, clean.phone, clean.address].every(Boolean)) {
      return setError('Name, phone, address, and the owner’s name, email and username are needed.');
    }
    setBusy(true);
    setError(null);
    try {
      const { trialDays, ...rest } = clean;
      if (restaurant) {
        await platformApi(restaurantPath(restaurant), { method: 'PUT', body: { ...rest, features } });
        showToast(`${clean.name} is saved`);
      } else {
        const r = await platformApi<{ restaurant: Restaurant & { temporaryPassword: string } }>('/restaurants', {
          method: 'POST',
          body: { ...rest, trialDays, features },
        });
        setSecret(loginSecret('Restaurant organization created', r.restaurant, r.restaurant.temporaryPassword));
      }
      await usePlatform.getState().loadRestaurants().catch(() => {});
      if (restaurant) goBack(HOME);
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  if (id && !restaurant) {
    return (
      <Page title="Restaurant" narrow action={<Button label="Back" onPress={() => goBack(HOME)} />}>
        <Notice bad text="This restaurant is not in the list. Go back and open it from there." />
      </Page>
    );
  }

  return (
    <Page
      title={restaurant ? 'Edit restaurant organization' : 'Create restaurant organization'}
      note={restaurant ? restaurant.name : 'Configure the restaurant, enable its modules, and create its admin login.'}
      narrow
      action={<Button label="Back" onPress={() => goBack(HOME)} />}
    >
      <Card title="Organization details">
        <TextField label="Organization name" value={form.name} onChangeText={set('name')} maxLength={80} autoCapitalize="words" />
        <Txt size={13} weight="semibold">
          Restaurant type
        </Txt>
        <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Restaurant type">
          {BUSINESS_TYPES.map((t) => (
            <Chip key={t.key} label={t.label} selected={form.businessType === t.key} onPress={() => set('businessType')(t.key)} />
          ))}
        </View>
        <TextField label="Phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={30} />
        <TextField label="Address" value={form.address} onChangeText={set('address')} maxLength={200} />
        <TextField label="Website" optional value={form.website} onChangeText={set('website')} placeholder="example.com" autoCapitalize="none" keyboardType="url" />
        <TextField label="GST number" optional value={form.gstin} onChangeText={set('gstin')} autoCapitalize="characters" maxLength={15} />
        {restaurant ? null : (
          <TextField
            label="Free trial days (0 = lifetime plan)"
            value={form.trialDays}
            onChangeText={(t) => set('trialDays')(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={4}
          />
        )}
      </Card>

      <Card title="Restaurant admin account" note={restaurant ? undefined : 'The owner gets a temporary password that you pass on.'}>
        <TextField label="Full name" value={form.ownerName} onChangeText={set('ownerName')} maxLength={80} autoCapitalize="words" />
        <TextField label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" maxLength={120} />
        <TextField label="Username" value={form.username} onChangeText={set('username')} autoCapitalize="none" autoCorrect={false} maxLength={32} />
      </Card>

      {restaurant ? <AppLockPanel restaurant={restaurant} /> : null}

      <Card title="Features" note="Features switched off here are locked for the restaurant owner. Billing, orders, and reports are always on.">
        <View>
          {FEATURES.filter((f) => !f.always).map((f) => (
            <CheckRow key={f.key} label={f.label} checked={features[f.key]} onChange={(on) => setFeatures((s) => ({ ...s, [f.key]: on }))} />
          ))}
        </View>
      </Card>

      {error ? <Notice bad text={error} /> : null}
      <Button
        label={busy ? 'Saving…' : restaurant ? 'Save organization' : 'Create organization'}
        kind="primary"
        onPress={() => void save()}
        disabled={busy}
      />
      {secret ? (
        <SecretCard
          secret={secret}
          onClose={() => {
            setSecret(null);
            goBack(HOME);
          }}
        />
      ) : null}
    </Page>
  );
}

const styles = themedStyles(() => ({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
}));

function AppLockPanel({ restaurant }: { restaurant: Restaurant }) {
  const [enabled, setEnabled] = useState(restaurant.appLock?.enabled === true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [secret, setSecret] = useState<Secret | null>(null);
  const change = async (on: boolean, reset = false) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const result = await platformApi<{ appLock: { enabled: boolean }; temporaryPin?: string }>(
        restaurantPath(restaurant) + '/app-lock', { method: 'PATCH', body: { enabled: on, reset } });
      setEnabled(result.appLock.enabled);
      if (result.temporaryPin) setSecret({
        title: 'Temporary management PIN', lines: [restaurant.name], label: 'Temporary PIN',
        value: result.temporaryPin,
        note: 'Share this PIN securely with the restaurant admin. They must choose their own PIN on first use.',
        message: `Temporary management PIN for ${restaurant.name}: ${result.temporaryPin}`,
      });
      else showToast(on ? 'App lock enabled' : 'App lock disabled');
      await usePlatform.getState().loadRestaurants().catch(() => {});
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  };
  return <Card title="App lock" note="Billing stays open. Management screens require a PIN on every visit.">
    <Button label={enabled ? 'Disable app lock' : 'Enable app lock'} kind="primary" disabled={busy} onPress={() => void change(!enabled)} />
    {enabled ? <Button label="Reset temporary PIN" disabled={busy} onPress={() => void change(true, true)} /> : null}
    {error ? <Notice bad text={error} /> : null}
    {secret ? <SecretCard secret={secret} onClose={() => setSecret(null)} /> : null}
  </Card>;
}
