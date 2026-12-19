import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, TextInputProps } from 'react-native';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, PrimaryButton, SecondaryButton, Empty, Sheet } from '../../pos/ui';
import { useShallow } from 'zustand/react/shallow';

const ALL_PERMISSIONS: [string, string][] = [
  ['billing', 'Billing & POS'],
  ['orders', 'Order management'],
  ['payments', 'Payments'],
  ['menu', 'Menu management'],
  ['inventory', 'Inventory management'],
  ['purchases', 'Suppliers & purchases'],
  ['expenses', 'Expense tracking'],
  ['reports', 'Sales reports'],
];

function Field({ label, value, onChangeText, ...rest }: { label: string; value: string; onChangeText: (t: string) => void } & TextInputProps) {
  const C = usePosTheme();
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted, marginBottom: 4 }}>{label}</Text>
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
    <TouchableOpacity onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: value ? C.red : C.border, backgroundColor: value ? C.red : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value ? <Text style={{ color: '#fff', fontSize: 13, marginTop: -1 }}>✓</Text> : null}
      </View>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: C.ink }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AdminStaff() {
  const C = usePosTheme();
  const { req, profile, showToast } = usePos(useShallow((st) => ({ req: st.req, profile: st.profile, showToast: st.showToast })));
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', username: '' });
  const [perms, setPerms] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState<any | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [editError, setEditError] = useState('');

  const [pw, setPw] = useState<{ title: string; who: string; sub: string; password: string } | null>(null);

  const choices = ALL_PERMISSIONS.filter(([k]) => ['billing', 'orders', 'reports'].includes(k) || !profile?.features || profile.features[k] !== false);

  const refresh = useCallback(async () => {
    try {
      setStaff(await req('/staff'));
    } catch (e: any) {
      showToast(e.message || 'Could not load staff');
    } finally {
      setLoading(false);
    }
  }, [req, showToast]);

  useEffect(() => { refresh(); }, [refresh]);

  const toggle = (list: string[], set: (l: string[]) => void, k: string) => set(list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);

  const openAdd = () => { setForm({ name: '', email: '', username: '' }); setPerms([]); setFormError(''); setAdding(true); };

  const create = async () => {
    const name = form.name.trim(), email = form.email.trim(), username = form.username.trim();
    if (!name || !email || !username) { setFormError('Name, email and username are required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setFormError('Enter a valid email address.'); return; }
    if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) { setFormError('Username must be 3–32 characters: letters, numbers, dots, underscores or hyphens.'); return; }
    if (!perms.length) { setFormError('Choose at least one permission.'); return; }
    setBusy(true);
    try {
      const d = await req('/staff', { method: 'POST', body: JSON.stringify({ name, email, username, permissions: perms }) });
      await refresh();
      setAdding(false);
      setPw({ title: 'Staff account created', who: `${d.staff.name} · ${d.staff.email}`, sub: `Username: ${d.staff.username}`, password: d.staff.temporaryPassword });
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (x: any) => { setEditing(x); setEditPerms(x.permissions || []); setEditError(''); };

  const saveEdit = async () => {
    if (!editPerms.length) { setEditError('Choose at least one permission.'); return; }
    setBusy(true);
    try {
      await req('/staff/' + encodeURIComponent(editing.id), { method: 'PATCH', body: JSON.stringify({ permissions: editPerms, active: editing.active !== false }) });
      await refresh();
      setEditing(null);
      showToast('Staff access updated');
    } catch (e: any) {
      setEditError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = (x: any) =>
    Alert.alert('Reset password', `Generate a new temporary password for ${x.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Generate',
        onPress: async () => {
          try {
            const d = await req('/staff/' + encodeURIComponent(x.id) + '/reset-password', { method: 'POST' });
            await refresh();
            setPw({ title: 'Temporary staff password', who: `${x.name} · ${x.username}`, sub: '', password: d.temporaryPassword });
          } catch (e: any) { showToast(e.message); }
        },
      },
    ]);

  const toggleActive = async (x: any) => {
    try {
      await req('/staff/' + encodeURIComponent(x.id), { method: 'PATCH', body: JSON.stringify({ permissions: x.permissions, active: x.active === false }) });
      await refresh();
    } catch (e: any) { showToast(e.message); }
  };

  const remove = (x: any) =>
    Alert.alert('Remove staff', `Remove staff account ${x.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try { await req('/staff/' + encodeURIComponent(x.id), { method: 'DELETE' }); await refresh(); } catch (e: any) { showToast(e.message); }
        },
      },
    ]);

  const label = (k: string) => ALL_PERMISSIONS.find(([key]) => key === k)?.[1] || k;

  return (
    <Screen>
      <Header
        title="Staff & permissions"
        subtitle="Create separate staff logins and limit their access."
        right={<PrimaryButton label="＋ Add staff" onPress={openAdd} style={{ paddingVertical: 10, paddingHorizontal: 14 }} />}
      />
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.red} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 10 }}>
          {staff.length === 0 ? (
            <Empty title="No staff accounts yet." />
          ) : (
            staff.map((x) => (
              <Card key={x.id}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{x.name}</Text>
                    <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted }}>{x.email}</Text>
                    <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 2 }}>Username: {x.username}</Text>
                  </View>
                  <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: x.active === false ? C.redSoft : x.mustChangePassword ? '#fef3c7' : C.greenSoft }}>
                    <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: x.active === false ? C.red : x.mustChangePassword ? '#b45309' : C.green }}>
                      {x.active === false ? 'Inactive' : x.mustChangePassword ? 'Setup pending' : 'Active'}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 8 }}>
                  Access: {(x.permissions || []).map(label).join(', ') || '—'}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  <SecondaryButton label="Edit access" onPress={() => openEdit(x)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} />
                  <SecondaryButton label="Reset password" onPress={() => reset(x)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} />
                  <SecondaryButton label={x.active === false ? 'Activate' : 'Deactivate'} onPress={() => toggleActive(x)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} />
                  <SecondaryButton label="Remove" danger onPress={() => remove(x)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} />
                </View>
              </Card>
            ))
          )}
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 4 }}>
            New staff accounts receive a temporary password and must replace it on first login.
          </Text>
        </ScrollView>
      )}

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add staff account">
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 12 }}>Staff get their own login and only the permissions selected below.</Text>
          <Field label="Full name" value={form.name} onChangeText={(t) => setForm({ ...form, name: t })} />
          <Field label="Email" value={form.email} onChangeText={(t) => setForm({ ...form, email: t })} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Username" value={form.username} onChangeText={(t) => setForm({ ...form, username: t })} autoCapitalize="none" maxLength={32} />
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginBottom: 2 }}>Permissions</Text>
          {choices.map(([k, l]) => <Check key={k} label={l} value={perms.includes(k)} onChange={() => toggle(perms, setPerms, k)} />)}
          {formError ? <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.red, marginTop: 6 }}>{formError}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <SecondaryButton label="Cancel" onPress={() => setAdding(false)} style={{ flex: 1 }} />
            <PrimaryButton label={busy ? 'Creating…' : 'Create staff account'} disabled={busy} onPress={create} style={{ flex: 1.5 }} />
          </View>
        </ScrollView>
      </Sheet>

      <Sheet visible={!!editing} onClose={() => setEditing(null)} title="Edit staff access">
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 10 }}>{editing?.name} · {editing?.username}</Text>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginBottom: 2 }}>Permissions</Text>
          {choices.map(([k, l]) => <Check key={k} label={l} value={editPerms.includes(k)} onChange={() => toggle(editPerms, setEditPerms, k)} />)}
          {editError ? <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.red, marginTop: 6 }}>{editError}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <SecondaryButton label="Cancel" onPress={() => setEditing(null)} style={{ flex: 1 }} />
            <PrimaryButton label={busy ? 'Saving…' : 'Save access'} disabled={busy} onPress={saveEdit} style={{ flex: 1.5 }} />
          </View>
        </ScrollView>
      </Sheet>

      <Sheet visible={!!pw} onClose={() => setPw(null)} title={pw?.title}>
        <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.ink }}>{pw?.who}</Text>
        {pw?.sub ? <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink, marginTop: 2 }}>{pw.sub}</Text> : null}
        <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: C.muted, marginTop: 14, marginBottom: 4 }}>Temporary password</Text>
        <View style={{ backgroundColor: C.bg, borderColor: C.border, borderWidth: 1, borderRadius: 12, padding: 14 }}>
          <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 18, color: C.ink, letterSpacing: 0.5 }}>{pw?.password}</Text>
        </View>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 10 }}>
          This password is shown once. Press and hold it to copy. The staff member must choose a new one at sign-in.
        </Text>
        <PrimaryButton label="Done" onPress={() => setPw(null)} style={{ marginTop: 16 }} />
      </Sheet>
    </Screen>
  );
}
