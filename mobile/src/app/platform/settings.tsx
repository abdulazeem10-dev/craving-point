import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Fonts } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { isPlatformToken } from '../../services/api';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Chip } from '../../pos/ui';
import { confirmDialog } from '../../pos/orderActions';
import { usePlatform, platformReq, toast, Appearance, Restaurant } from '../../platform/store';
import { Field, LoginDetails, LoginDetailsSheet } from '../../platform/parts';

const DEFAULTS: Appearance = {
  name: 'FiveM Infotech Billing Software', logoMode: 'text', logoText: 'FI', logoImage: '',
  primary: '#9f1d2d', accent: '#b42332', sidebar: '#761827', button: '#b42332',
};
const COLORS: [keyof Appearance, string][] = [['primary', 'Primary color'], ['sidebar', 'Sidebar color'], ['accent', 'Accent color'], ['button', 'Button color']];
const LOGO_MODES: [Appearance['logoMode'], string][] = [['text', 'Logo text'], ['initials', 'Initials'], ['image', 'Image'], ['none', 'No logo']];
const HEX = /^#[0-9a-fA-F]{6}$/;

// Website: platformSettingsPage() — admin accounts, platform customization, super admin password.
export default function PlatformSettings() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const C = usePosTheme();
  const { restaurants, appearance, email, loaded, load, loadRestaurants, setAppearance } = usePlatform();
  const [a, setA] = useState<Appearance>(appearance || DEFAULTS);
  // show the saved appearance once it arrives from the server
  const [shown, setShown] = useState(appearance);
  if (appearance !== shown) {
    setShown(appearance);
    if (appearance) setA(appearance);
  }
  const [savingLook, setSavingLook] = useState(false);
  const [details, setDetails] = useState<LoginDetails | null>(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (isPlatformToken(token) && !loaded) load();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!token) return <Redirect href="/login" />;
  if (!isPlatformToken(token)) return <Redirect href="/" />;

  const setField = (k: keyof Appearance) => (v: string) => setA((x) => ({ ...x, [k]: v }));

  const resetOwner = async (r: Restaurant) => {
    const ok = await confirmDialog({ title: 'Reset owner password?', body: `Generate a new temporary password for ${r.ownerName} at ${r.name}?`, confirmLabel: 'Generate', cancelLabel: 'Cancel' });
    if (!ok) return;
    try {
      const d = await platformReq<{ temporaryPassword: string }>(`/platform/restaurants/${encodeURIComponent(r.id)}/reset-password`, { method: 'POST' });
      await loadRestaurants();
      setDetails({ title: 'Temporary password generated', restaurant: `${r.name} · ${r.ownerName}`, id: r.id, username: r.username, email: r.email, password: d.temporaryPassword });
    } catch (e: any) { toast(e.message); }
  };

  const pickLogo = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { toast('Allow photo access to choose a logo.'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true });
    const asset = res.canceled ? null : res.assets?.[0];
    if (!asset?.base64) return;
    const mime = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(asset.mimeType || '') ? asset.mimeType : 'image/jpeg';
    const uri = `data:${mime};base64,${asset.base64}`;
    if (uri.length > 1_400_000) { toast('Logo must be 1 MB or smaller.'); return; }
    setA((x) => ({ ...x, logoImage: uri }));
  };

  const saveLook = async (body: Appearance) => {
    if (!body.name.trim()) return toast('Enter an application name.');
    if (COLORS.some(([k]) => !HEX.test(String(body[k])))) return toast('Colors must look like #9f1d2d.');
    if (body.logoMode === 'image' && !body.logoImage) return toast('Choose a logo image first.');
    setSavingLook(true);
    try {
      const saved = await platformReq<Appearance>('/platform/settings', {
        method: 'PUT',
        body: JSON.stringify({ ...body, logoText: body.logoMode === 'text' ? body.logoText : '' }),
      });
      setAppearance(saved);
      toast('Platform appearance saved');
    } catch (e: any) { toast(e.message); } finally { setSavingLook(false); }
  };

  const resetLook = async () => {
    const ok = await confirmDialog({ title: 'Reset appearance?', body: 'The name, logo, and colors go back to the defaults. The trial contact is kept.', confirmLabel: 'Reset', cancelLabel: 'Cancel' });
    if (ok) saveLook({ ...DEFAULTS, supportContact: a.supportContact || '' });
  };

  const changePassword = async () => {
    setPwMsg('');
    if (!pw.currentPassword || !pw.newPassword) return setPwMsg('Enter your current and new password.');
    if (pw.newPassword.length < 12) return setPwMsg('Choose a password with at least 12 characters.');
    if (pw.newPassword !== pw.confirmPassword) return setPwMsg('New password and confirmation do not match.');
    setSavingPw(true);
    try {
      await platformReq('/platform/password', { method: 'POST', body: JSON.stringify({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }) });
      // the server signs out every session after a password change
      useAuthStore.getState().logout();
      usePlatform.getState().reset();
      toast('Password updated. Please sign in with your new password.');
      router.replace('/login');
    } catch (e: any) { setPwMsg(e.message); } finally { setSavingPw(false); }
  };

  const markText = a.logoMode === 'text' ? a.logoText || 'AF' : a.name.slice(0, 2).toUpperCase();

  return (
    <Screen>
      <Header title="Platform settings" subtitle="Owner accounts, appearance, and security" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.stack} keyboardShouldPersistTaps="handled">
          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Admin accounts</Text>
            <Text style={[s.p, { color: C.muted, marginBottom: 6 }]}>Restaurant owner login accounts and first sign-in status.</Text>
            <SecondaryButton label="＋ Add restaurant" onPress={() => router.push('/platform/restaurant-form')} style={{ marginBottom: 6 }} />
            {restaurants.length ? restaurants.map((r) => {
              const access = r.active === false ? 'Inactive' : r.mustChangePassword ? 'Setup pending' : 'Active';
              return (
                <View key={r.id} style={[s.acct, { borderTopColor: C.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.b, { color: C.ink }]}>{r.name}</Text>
                    <Text style={[s.small, { color: C.muted }]} selectable>{r.id}</Text>
                    <Text style={[s.small, { color: C.ink }]}>{r.ownerName} · {r.email}</Text>
                    <Text style={[s.small, { color: access === 'Active' ? C.green : C.amber, fontFamily: Fonts.semiBold }]}>{access}</Text>
                  </View>
                  <SecondaryButton label="Reset password" onPress={() => resetOwner(r)} style={s.smallBtn} />
                </View>
              );
            }) : <Text style={[s.p, { color: C.muted }]}>No restaurant admin accounts yet.</Text>}
          </Card>

          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Platform customization</Text>
            <Text style={[s.p, { color: C.muted, marginBottom: 12 }]}>Application name, logo, and colors for platform administrators.</Text>
            <Field label="Application name" value={a.name} onChangeText={setField('name')} maxLength={60} />
            <Field label="Contact shown when a trial ends" value={a.supportContact || ''} onChangeText={setField('supportContact')} maxLength={120}
              placeholder="e.g. Call / WhatsApp 98765 43210" hint='Restaurants see this on the "trial ended" screen, to buy the full plan.' />
            <Text style={[s.label, { color: C.ink }]}>Logo style</Text>
            <View style={s.chips}>
              {LOGO_MODES.map(([k, l]) => <Chip key={k} label={l} active={a.logoMode === k} onPress={() => setA((x) => ({ ...x, logoMode: k }))} />)}
            </View>
            {a.logoMode === 'text' ? <Field label="Logo text" value={a.logoText} onChangeText={setField('logoText')} maxLength={8} /> : null}
            {a.logoMode === 'image' ? (
              <SecondaryButton label={a.logoImage ? 'Change logo image' : 'Choose logo image'} onPress={pickLogo} style={{ marginBottom: 12 }} />
            ) : null}
            <View style={s.colors}>
              {COLORS.map(([k, l]) => (
                <View key={k} style={s.colorField}>
                  <Field label={l} value={String(a[k] || '')} onChangeText={setField(k)} autoCapitalize="none" maxLength={7} />
                  <View style={[s.swatch, { backgroundColor: HEX.test(String(a[k])) ? String(a[k]) : 'transparent', borderColor: C.border }]} />
                </View>
              ))}
            </View>

            <Text style={[s.label, { color: C.ink }]}>Live preview</Text>
            <View style={[s.preview, { borderColor: HEX.test(a.accent) ? a.accent : C.border }]}>
              <View style={[s.previewSide, { backgroundColor: HEX.test(a.sidebar) ? a.sidebar : DEFAULTS.sidebar }]}>
                {a.logoMode !== 'none' ? (
                  <View style={[s.previewLogo, { backgroundColor: HEX.test(a.primary) ? a.primary : DEFAULTS.primary }]}>
                    {a.logoMode === 'image' && a.logoImage
                      ? <Image source={{ uri: a.logoImage }} style={{ width: 34, height: 34, borderRadius: 8 }} />
                      : <Text style={s.previewLogoText}>{markText}</Text>}
                  </View>
                ) : null}
                <Text style={[s.previewActive, { color: HEX.test(a.accent) ? a.accent : '#fff' }]}>Dashboard</Text>
              </View>
              <View style={[s.previewBody, { backgroundColor: C.card }]}>
                <Text style={[s.b, { color: C.ink }]} numberOfLines={2}>{a.name}</Text>
                <Text style={[s.small, { color: C.muted }]}>Platform administrator screen</Text>
                <View style={[s.previewBtn, { backgroundColor: HEX.test(a.button) ? a.button : DEFAULTS.button }]}>
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: '#fff' }}>Preview button</Text>
                </View>
              </View>
            </View>
            <Text style={[s.small, { color: C.muted, marginVertical: 8 }]}>These settings are saved for the platform and apply to super admin screens.</Text>
            <View style={s.row}>
              <PrimaryButton label={savingLook ? 'Saving…' : 'Save appearance'} onPress={() => saveLook(a)} disabled={savingLook} style={{ flex: 1 }} />
              <SecondaryButton label="Reset defaults" onPress={resetLook} disabled={savingLook} style={{ flex: 1 }} />
            </View>
          </Card>

          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Change super admin password</Text>
            <Text style={[s.p, { color: C.muted, marginBottom: 12 }]}>Signed in as <Text style={s.b}>{email || 'Platform admin'}</Text>. Choose a new password with at least 12 characters.</Text>
            <Field label="Current password" value={pw.currentPassword} onChangeText={(v) => setPw((x) => ({ ...x, currentPassword: v }))} secureTextEntry autoComplete="current-password" />
            <Field label="New password" value={pw.newPassword} onChangeText={(v) => setPw((x) => ({ ...x, newPassword: v }))} secureTextEntry autoComplete="new-password" />
            <Field label="Confirm new password" value={pw.confirmPassword} onChangeText={(v) => setPw((x) => ({ ...x, confirmPassword: v }))} secureTextEntry autoComplete="new-password" />
            {pwMsg ? <Text style={[s.p, { color: C.red, marginBottom: 8 }]}>{pwMsg}</Text> : null}
            <PrimaryButton label={savingPw ? 'Updating…' : 'Update super admin password'} onPress={changePassword} disabled={savingPw} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
      <LoginDetailsSheet details={details} onClose={() => setDetails(null)} />
    </Screen>
  );
}

const s = StyleSheet.create({
  stack: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  h2: { fontFamily: Fonts.bold, fontSize: 16 },
  p: { fontFamily: Fonts.regular, fontSize: 13, marginTop: 2 },
  small: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 1 },
  b: { fontFamily: Fonts.bold, fontSize: 14 },
  label: { fontFamily: Fonts.medium, fontSize: 13, marginBottom: 6 },
  acct: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
  smallBtn: { paddingVertical: 8, paddingHorizontal: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 },
  colorField: { flexBasis: '47%', flexGrow: 1, position: 'relative' },
  swatch: { position: 'absolute', right: 10, top: 34, width: 22, height: 22, borderRadius: 6, borderWidth: 1 },
  preview: { flexDirection: 'row', borderWidth: 1.5, borderRadius: 14, overflow: 'hidden', minHeight: 110 },
  previewSide: { width: 110, padding: 10, gap: 10 },
  previewLogo: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  previewLogoText: { fontFamily: Fonts.bold, fontSize: 12, color: '#fff' },
  previewActive: { fontFamily: Fonts.semiBold, fontSize: 12 },
  previewBody: { flex: 1, padding: 12, gap: 4 },
  previewBtn: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginTop: 6 },
  row: { flexDirection: 'row', gap: 10 },
});
