import { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Switch, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { isPlatformToken } from '../../services/api';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, PrimaryButton, Chip } from '../../pos/ui';
import { usePlatform, platformReq, toast, RESTAURANT_FEATURES, BUSINESS_TYPES, businessTypeLabel, Restaurant } from '../../platform/store';
import { Field, LoginDetails, LoginDetailsSheet } from '../../platform/parts';

// Website: createRestaurant() and editOrganization() in frontend/app-v2.js.
export default function RestaurantForm() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const C = usePosTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = usePlatform((s) => s.restaurants.find((r) => r.id === id));
  const loadRestaurants = usePlatform((s) => s.loadRestaurants);
  const editing = !!id;
  const [f, setF] = useState(() => initial(existing));
  const [features, setFeatures] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(RESTAURANT_FEATURES.map(([k, , locked]) => [k, locked || existing?.features?.[k] !== false])));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<LoginDetails | null>(null);

  if (!token) return <Redirect href="/login" />;
  if (!isPlatformToken(token)) return <Redirect href="/" />;
  if (editing && !existing) return <Redirect href="/platform/organizations" />;

  const set = (k: keyof ReturnType<typeof initial>) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const setAll = (on: boolean) => setFeatures(Object.fromEntries(RESTAURANT_FEATURES.map(([k, , locked]) => [k, locked || on])));

  const save = async () => {
    setError('');
    const ownerName = editing ? f.ownerName.trim() : [f.firstName.trim(), f.lastName.trim()].filter(Boolean).join(' ');
    if (!f.name.trim() || !ownerName || !f.email.trim() || !f.username.trim() || !f.phone.trim() || !f.address.trim()) {
      setError('Restaurant, owner, email, username, phone, and address are required.');
      return;
    }
    const body: any = {
      name: f.name, businessType: f.businessType, website: f.website, phone: f.phone, address: f.address,
      gstin: f.gstin, taxRate: f.taxRate, ownerName, email: f.email, username: f.username, features,
    };
    if (!editing) body.trialDays = f.trialDays;
    setSaving(true);
    try {
      if (editing) {
        await platformReq(`/platform/restaurants/${encodeURIComponent(id!)}`, { method: 'PUT', body: JSON.stringify(body) });
        await loadRestaurants();
        toast('Restaurant organization updated');
        router.back();
      } else {
        const d = await platformReq<{ restaurant: Restaurant & { temporaryPassword: string } }>('/platform/restaurants', { method: 'POST', body: JSON.stringify(body) });
        const r = d.restaurant;
        await loadRestaurants().catch(() => {});
        setCreated({
          title: 'Restaurant organization created', restaurant: `${r.name} · ${businessTypeLabel(r.businessType)}`, id: r.id, username: r.username, email: r.email,
          password: r.temporaryPassword, extra: `Plan: ${r.subscription?.plan === 'trial' ? `Free trial, ${r.subscription.daysLeft} days` : 'Full plan'}`,
        });
      }
    } catch (e: any) {
      setError(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Header title={editing ? 'Edit restaurant' : 'Create restaurant'} subtitle={editing ? existing?.name : 'Configure the restaurant and its admin login'} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.stack} keyboardShouldPersistTaps="handled">
          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Organization details</Text>
            <Field label="Organization name" value={f.name} onChangeText={set('name')} placeholder="e.g. Foodway" />
            <Text style={[s.label, { color: C.ink }]}>Restaurant type</Text>
            <View style={s.chips}>
              {BUSINESS_TYPES.map(([k, l]) => <Chip key={k} label={l} active={f.businessType === k} onPress={() => set('businessType')(k)} />)}
            </View>
            <Field label="Website / domain" value={f.website} onChangeText={set('website')} placeholder="example.com" autoCapitalize="none" keyboardType="url" />
            <Field label="Business phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            <Field label="Business address" value={f.address} onChangeText={set('address')} />
            <Field label="GSTIN (optional)" value={f.gstin} onChangeText={set('gstin')} maxLength={15} autoCapitalize="characters" placeholder="GST registration number" />
            <Field label="Default GST (%)" value={f.taxRate} onChangeText={set('taxRate')} keyboardType="decimal-pad" />
            {!editing ? (
              <Field label="Free trial (days)" value={f.trialDays} onChangeText={set('trialDays')} keyboardType="number-pad"
                hint="0 = full plan, no trial. After the trial the app locks until you activate it." />
            ) : null}
          </Card>

          <Card>
            <View style={s.featHead}>
              <Text style={[s.h2, { color: C.ink, flex: 1, marginBottom: 0 }]}>Features</Text>
              <TouchableOpacity onPress={() => setAll(true)}><Text style={[s.link, { color: C.red }]}>All</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setAll(false)}><Text style={[s.link, { color: C.red }]}>None</Text></TouchableOpacity>
            </View>
            {RESTAURANT_FEATURES.map(([k, l, locked]) => (
              <View key={k} style={[s.featRow, { borderTopColor: C.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.p, { color: C.ink }]}>{l}</Text>
                  {locked ? <Text style={[s.small, { color: C.muted }]}>Required</Text> : null}
                </View>
                <Switch value={features[k]} disabled={locked} onValueChange={(v) => setFeatures((x) => ({ ...x, [k]: v }))}
                  trackColor={{ true: C.red, false: C.border }} thumbColor="#fff" accessibilityLabel={l} />
              </View>
            ))}
            <Text style={[s.small, { color: C.muted, marginTop: 6 }]}>Features switched off here are locked for the restaurant owner. Billing, orders, and reports are required.</Text>
          </Card>

          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Restaurant admin account</Text>
            {editing ? (
              <Field label="Admin full name" value={f.ownerName} onChangeText={set('ownerName')} />
            ) : (
              <>
                <Field label="First name" value={f.firstName} onChangeText={set('firstName')} autoComplete="given-name" />
                <Field label="Last name" value={f.lastName} onChangeText={set('lastName')} autoComplete="family-name" />
              </>
            )}
            <Field label="Admin email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
            <Field label="Username" value={f.username} onChangeText={set('username')} autoCapitalize="none" maxLength={32}
              hint="3–32 letters, numbers, dots, underscores, or hyphens." />
            {!editing ? <Text style={[s.small, { color: C.muted }]}>A secure temporary password is generated after creation. The owner can sign in with the username, email, or Restaurant ID.</Text> : null}
          </Card>

          {error ? <Text style={[s.error, { color: C.red }]}>{error}</Text> : null}
          <PrimaryButton label={saving ? (editing ? 'Saving…' : 'Creating…') : editing ? 'Save organization' : 'Create organization'} onPress={save} disabled={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
      <LoginDetailsSheet details={created} onClose={() => { setCreated(null); router.back(); }} />
    </Screen>
  );
}

function initial(r?: Restaurant) {
  return {
    name: r?.name || '', businessType: r?.businessType || 'restaurant', website: r?.website || '', phone: r?.phone || '',
    address: r?.address || '', gstin: r?.gstin || '', taxRate: String(r ? Number(r.taxRate) || 0 : 0), trialDays: '4',
    ownerName: r?.ownerName || '', firstName: '', lastName: '', email: r?.email || '',
    username: r ? r.username || r.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 32) || 'restaurant' : '',
  };
}

const s = StyleSheet.create({
  stack: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  h2: { fontFamily: Fonts.bold, fontSize: 16, marginBottom: 12 },
  label: { fontFamily: Fonts.medium, fontSize: 13, marginBottom: 6 },
  p: { fontFamily: Fonts.regular, fontSize: 14 },
  small: { fontFamily: Fonts.regular, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  featHead: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 },
  link: { fontFamily: Fonts.semiBold, fontSize: 13 },
  featRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1 },
  error: { fontFamily: Fonts.medium, fontSize: 13, textAlign: 'center' },
});
