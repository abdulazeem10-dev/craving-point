import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TextInput, Share, TouchableOpacity } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { isPlatformToken } from '../../services/api';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Sheet, Empty } from '../../pos/ui';
import { confirmDialog } from '../../pos/orderActions';
import {
  usePlatform, platformReq, toast, Restaurant, businessTypeLabel, featureSummary, planText, dataText, backupText, statusText,
} from '../../platform/store';
import { LoginDetails, LoginDetailsSheet } from '../../platform/parts';

export default function Organizations() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const C = usePosTheme();
  const { restaurants, loaded, loading, load, loadRestaurants } = usePlatform();
  const [planFor, setPlanFor] = useState<Restaurant | null>(null);
  const [details, setDetails] = useState<LoginDetails | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isPlatformToken(token) && !loaded) load();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!token) return <Redirect href="/login" />;
  if (!isPlatformToken(token)) return <Redirect href="/" />;

  const tone = (t: 'green' | 'amber' | 'red') => (t === 'green' ? C.green : t === 'amber' ? C.amber : C.red);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e: any) { toast(e.message || 'Something went wrong'); } finally { setBusy(false); }
  };

  const toggle = (r: Restaurant) => run(async () => {
    await platformReq(`/platform/restaurants/${encodeURIComponent(r.id)}/status`, { method: 'PATCH', body: JSON.stringify({ active: r.active === false }) });
    await loadRestaurants();
    toast(r.active === false ? 'Restaurant activated' : 'Restaurant deactivated');
  });

  const remove = async (r: Restaurant) => {
    const ok = await confirmDialog({ title: `Delete ${r.name}?`, body: 'This permanently deletes the restaurant and all its billing data. This cannot be undone.', confirmLabel: 'Delete', cancelLabel: 'Cancel' });
    if (!ok) return;
    run(async () => {
      await platformReq(`/platform/restaurants/${encodeURIComponent(r.id)}`, { method: 'DELETE' });
      await loadRestaurants();
      toast('Restaurant deleted');
    });
  };

  const resetPassword = async (r: Restaurant) => {
    const ok = await confirmDialog({ title: 'Reset owner password?', body: `Generate a new temporary password for ${r.ownerName} at ${r.name}?`, confirmLabel: 'Generate', cancelLabel: 'Cancel' });
    if (!ok) return;
    run(async () => {
      const d = await platformReq<{ temporaryPassword: string }>(`/platform/restaurants/${encodeURIComponent(r.id)}/reset-password`, { method: 'POST' });
      await loadRestaurants();
      setDetails({ title: 'Temporary password generated', restaurant: `${r.name} · ${r.ownerName}`, id: r.id, username: r.username, email: r.email, password: d.temporaryPassword });
    });
  };

  return (
    <Screen>
      <Header title="Organizations" subtitle={`${restaurants.length} ${restaurants.length === 1 ? 'restaurant' : 'restaurants'}`} />
      <ScrollView contentContainerStyle={s.stack} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.red} />}>
        <Text style={[s.p, { color: C.muted }]}>Add and manage multiple restaurant accounts. Each restaurant gets its own login ID and password.</Text>
        <PrimaryButton label="＋ Add restaurant" onPress={() => router.push('/platform/restaurant-form')} />
        {loaded && !restaurants.length ? <Empty title="No restaurants yet" hint="Create an account to onboard your first restaurant." /> : null}
        {restaurants.map((r) => {
          const plan = planText(r), data = dataText(r), backup = backupText(r);
          const status = statusText(r);
          return (
            <Card key={r.id}>
              <View style={s.head}>
                <View style={[s.avatar, { backgroundColor: C.redSoft }]}><Text style={{ fontFamily: Fonts.bold, color: C.red }}>{(r.name || 'R').slice(0, 2).toUpperCase()}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, { color: C.ink }]}>{r.name}</Text>
                  <Text style={[s.small, { color: C.muted }]}>{businessTypeLabel(r.businessType)}</Text>
                </View>
                <Text style={[s.badge, { color: status === 'Active' ? C.green : C.amber, borderColor: status === 'Active' ? C.green : C.amber }]}>{status}</Text>
              </View>
              <Text style={[s.line, { color: C.ink }]} selectable>▣  Restaurant ID: {r.id}</Text>
              <Text style={[s.line, { color: C.ink }]}>♙  {r.ownerName}{r.username ? ` (@${r.username})` : ''}</Text>
              <Text style={[s.line, { color: C.ink }]}>✉  {r.email}</Text>
              <Text style={[s.line, { color: C.ink }]}>☎  {r.phone}</Text>
              <Text style={[s.line, { color: C.ink }]}>⌖  {r.address}</Text>
              <Text style={[s.line, { color: C.ink }]}>♙  {r.mustChangePassword ? 'Owner setup pending' : 'Owner account ready'}</Text>
              <Text style={[s.line, { color: C.muted }]}>⚙  {featureSummary(r.features)}</Text>
              <Text style={[s.line, { color: tone(plan.tone), fontFamily: Fonts.semiBold }]}>⏳  {plan.text}</Text>
              <Text style={[s.line, { color: tone(data.tone) }]}>🗄  {data.text}</Text>
              <Text style={[s.line, { color: tone(backup.tone) }]}>✉  {backup.text}</Text>
              <View style={s.actions}>
                <PrimaryButton label="Plan / trial" onPress={() => setPlanFor(r)} style={s.act} />
                <SecondaryButton label="Edit" onPress={() => router.push({ pathname: '/platform/restaurant-form', params: { id: r.id } })} style={s.act} />
                <SecondaryButton label="Reset password" onPress={() => resetPassword(r)} disabled={busy} style={s.act} />
                <SecondaryButton label={r.active === false ? 'Activate' : 'Deactivate'} onPress={() => toggle(r)} disabled={busy} style={s.act} />
                <SecondaryButton label="Delete" danger onPress={() => remove(r)} disabled={busy} style={s.act} />
              </View>
            </Card>
          );
        })}
      </ScrollView>
      <PlanSheet key={planFor?.id || 'none'} restaurant={planFor} onClose={() => setPlanFor(null)} />
      <LoginDetailsSheet details={details} onClose={() => setDetails(null)} />
    </Screen>
  );
}

// Website: managePlan() — subscription, activation code, free trial, block.
function PlanSheet({ restaurant: r, onClose }: { restaurant: Restaurant | null; onClose: () => void }) {
  const C = usePosTheme();
  const loadRestaurants = usePlatform((s) => s.loadRestaurants);
  const [paidDays, setPaidDays] = useState('30');
  const [codeDays, setCodeDays] = useState('30');
  const [trialDays, setTrialDays] = useState('2');
  const [code, setCode] = useState<{ code: string; days: number } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!r) return <Sheet visible={false} onClose={onClose}>{null}</Sheet>;

  const id = encodeURIComponent(r.id);
  const call = async (body: any, msg: string) => {
    setBusy(true);
    try {
      await platformReq(`/platform/restaurants/${id}/subscription`, { method: 'PATCH', body: JSON.stringify(body) });
      await loadRestaurants();
      toast(msg);
      onClose();
    } catch (e: any) { toast(e.message); } finally { setBusy(false); }
  };
  const days = (v: string, min: number) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= min && n <= 3650 ? n : null;
  };
  const givePaid = async () => {
    const n = days(paidDays, 1);
    if (n === null) return toast('Enter the number of days (1 to 3650).');
    if (await confirmDialog({ title: 'Give subscription?', body: `Give ${r.name} a subscription for ${n} days? Their app unlocks straight away.`, confirmLabel: 'Give', cancelLabel: 'Cancel' })) call({ action: 'paid', days: n }, `Subscription given for ${n} days`);
  };
  const giveFull = async () => {
    if (await confirmDialog({ title: 'Lifetime plan?', body: `Give ${r.name} a lifetime plan? Their app unlocks straight away and never ends.`, confirmLabel: 'Give lifetime', cancelLabel: 'Cancel' })) call({ action: 'full' }, 'Lifetime plan activated');
  };
  const extend = () => {
    const n = days(trialDays, 1);
    if (n === null) return toast('Enter the number of days (1 to 3650).');
    call({ action: 'extend', days: n }, `Trial extended by ${n} days`);
  };
  const block = async () => {
    if (await confirmDialog({ title: 'Block this restaurant?', body: `Block ${r.name} now? Their app and website stop working until you unlock them. Their data is kept.`, confirmLabel: 'Block', cancelLabel: 'Cancel' })) call({ action: 'block' }, 'Restaurant blocked');
  };
  const makeCode = async () => {
    const n = days(codeDays, 0);
    if (n === null) return toast('Enter the number of days (0 to 3650).');
    setBusy(true);
    try {
      const d = await platformReq<{ code: string; days: number }>(`/platform/restaurants/${id}/activation-code`, { method: 'POST', body: JSON.stringify({ days: n }) });
      setCode(d);
      loadRestaurants().catch(() => {});
    } catch (e: any) { toast(e.message); } finally { setBusy(false); }
  };

  const plan = planText(r);
  const quick = (list: [number, string][], set: (v: string) => void, cur: string) => (
    <View style={s.quick}>
      {list.map(([d, l]) => (
        <TouchableOpacity key={l} onPress={() => set(String(d))} style={[s.chip, { borderColor: cur === String(d) ? C.red : C.border, backgroundColor: cur === String(d) ? C.redSoft : C.card }]}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12.5, color: cur === String(d) ? C.red : C.ink }}>{l}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
  const daysInput = (v: string, set: (v: string) => void, label: string) => (
    <View style={s.daysRow}>
      <TextInput value={v} onChangeText={set} keyboardType="number-pad" accessibilityLabel={label} style={[s.daysInput, { borderColor: C.border, color: C.ink, backgroundColor: C.bg }]} />
      <Text style={[s.p, { color: C.ink }]}>days</Text>
    </View>
  );

  return (
    <Sheet visible onClose={onClose} title={`Subscription · ${r.name}`}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Text style={[s.p, { color: C.muted, marginBottom: 10 }]}>Now: <Text style={{ fontFamily: Fonts.bold, color: plan.tone === 'green' ? C.green : plan.tone === 'amber' ? C.amber : C.red }}>{plan.text}</Text></Text>

        <Card style={s.section}>
          <Text style={[s.h3, { color: C.ink }]}>1. Give a subscription now</Text>
          <Text style={[s.small, { color: C.muted }]}>They paid: unlocks the app and website at once. Days are added after the current paid period ends.</Text>
          {quick([[30, '1 month'], [90, '3 months'], [180, '6 months'], [365, '1 year']], setPaidDays, paidDays)}
          {daysInput(paidDays, setPaidDays, 'Subscription days')}
          <View style={s.btnRow}>
            <PrimaryButton label="Give these days" onPress={givePaid} disabled={busy} style={{ flex: 1 }} />
            <SecondaryButton label="Lifetime" onPress={giveFull} disabled={busy} style={{ flex: 1 }} />
          </View>
        </Card>

        <Card style={s.section}>
          <Text style={[s.h3, { color: C.ink }]}>2. Activation code</Text>
          <Text style={[s.small, { color: C.muted }]}>A one-time code to send the owner. They type it on the lock screen and the app goes live for the days you choose. A new code replaces the old one.</Text>
          {quick([[30, '1 month'], [90, '3 months'], [365, '1 year'], [0, 'Lifetime']], setCodeDays, codeDays)}
          {daysInput(codeDays, setCodeDays, 'Days for the code')}
          <Text style={[s.small, { color: C.muted }]}>0 = lifetime</Text>
          <PrimaryButton label="Generate code" onPress={makeCode} disabled={busy} style={{ marginTop: 8 }} />
          {code ? (
            <View style={{ marginTop: 10 }}>
              <Text style={[s.small, { color: C.ink }]}>Code for {code.days ? `${code.days} days` : 'lifetime'} (shown once)</Text>
              <TextInput value={code.code} editable={false} selectTextOnFocus style={[s.codeBox, { borderColor: C.border, color: C.ink, backgroundColor: C.bg }]} />
              <SecondaryButton label="Share code" onPress={() => Share.share({ message: `Activation code for ${r.name}: ${code.code}` }).catch(() => {})} />
            </View>
          ) : null}
        </Card>

        <Card style={s.section}>
          <Text style={[s.h3, { color: C.ink }]}>3. Free trial</Text>
          <Text style={[s.small, { color: C.muted }]}>Give more free days (from today if the trial already ended).</Text>
          {daysInput(trialDays, setTrialDays, 'Trial days')}
          <SecondaryButton label="Extend free trial" onPress={extend} disabled={busy} />
        </Card>

        <Card style={s.section}>
          <Text style={[s.h3, { color: C.ink }]}>4. Block now</Text>
          <Text style={[s.small, { color: C.muted, marginBottom: 8 }]}>Locks the app and website at once (for example, payment not received). Their data is kept. Unlock any time with option 1 or 2.</Text>
          <SecondaryButton label="Block this restaurant" danger onPress={block} disabled={busy} />
        </Card>
      </ScrollView>
    </Sheet>
  );
}

const s = StyleSheet.create({
  stack: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
  p: { fontFamily: Fonts.regular, fontSize: 13 },
  small: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 2 },
  h3: { fontFamily: Fonts.bold, fontSize: 15 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  avatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: Fonts.bold, fontSize: 16 },
  badge: { fontFamily: Fonts.semiBold, fontSize: 12, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  line: { fontFamily: Fonts.regular, fontSize: 13, marginBottom: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  act: { flexGrow: 1, flexBasis: '45%', paddingVertical: 10 },
  section: { marginBottom: 10 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  daysRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  daysInput: { width: 90, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.semiBold, fontSize: 14 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  codeBox: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: Fonts.bold, fontSize: 20, letterSpacing: 2, marginVertical: 8 },
});
