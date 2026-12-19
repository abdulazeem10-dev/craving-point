import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, TextInputProps } from 'react-native';
import { useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { useThemeStore } from '../../store/themeStore';
import { useBillSettings, DEFAULT_BILL_SETTINGS, type BillSettings } from '../../pos/billSettings';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, PrimaryButton, SecondaryButton } from '../../pos/ui';
import { acChargeText, cleanTableSetup, tableOrders, tableSetupOf, tablesOf, type TableSetup } from '../../pos/helpers';

function Field({ label, value, onChangeText, hint, ...rest }: { label: string; value: string; onChangeText: (t: string) => void; hint?: string } & TextInputProps) {
  const C = usePosTheme();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginBottom: 6 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={C.muted}
        style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.ink, backgroundColor: C.bg, borderColor: C.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}
        {...rest}
      />
      {hint ? <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 5 }}>{hint}</Text> : null}
    </View>
  );
}

// Settings → Tables: how many Non-AC and AC tables, and the extra charge for AC tables. Shared with the website.
function TablesCard() {
  const C = usePosTheme();
  const data = usePos((s) => s.data);
  const showToast = usePos((s) => s.showToast);
  const saved = tableSetupOf(data);
  const toForm = (s: TableSetup) => ({ nonAc: String(s.nonAc), ac: String(s.ac), type: s.acChargeType, value: s.acChargeValue ? String(s.acChargeValue) : '' });
  const [form, setForm] = useState(toForm(saved));
  const [shown, setShown] = useState(JSON.stringify(saved));
  if (shown !== JSON.stringify(saved)) {
    setShown(JSON.stringify(saved));
    setForm(toForm(saved));
  }
  const [error, setError] = useState('');
  const next = cleanTableSetup({ nonAc: form.nonAc, ac: form.ac, acChargeType: form.type, acChargeValue: form.value || 0 });
  const digits = (v: string) => v.replace(/[^\d]/g, '').slice(0, 2);

  const save = async () => {
    setError('');
    if (form.nonAc === '' || form.ac === '') return setError('Enter the number of tables (0 if there are none).');
    if (Number(form.nonAc) + Number(form.ac) < 1) return setError('Add at least one table.');
    // a table that has a running order cannot be removed
    const total = next.nonAc + next.ac;
    const busy = tablesOf(data).filter((t) => t.no > total && tableOrders(data, t.no).length > 0).map((t) => t.no);
    if (busy.length) return setError(`Table ${busy.join(', ')} still has a running order. Close it first, then remove the table.`);
    await usePos.getState().commit((d) => {
      d.tableSetup = next;
    });
    showToast('Tables saved · website and app');
  };

  const box = { fontFamily: Fonts.semiBold, fontSize: 16, color: C.ink, backgroundColor: C.bg, borderColor: C.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, textAlign: 'center' as const };
  const label = { fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginBottom: 6 };
  return (
    <Card>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink, marginBottom: 4 }}>Tables</Text>
      <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 14 }}>How many tables you have, and the extra charge for AC tables. Saved for the website too.</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={label}>Non-AC tables</Text>
          <TextInput value={form.nonAc} onChangeText={(v) => setForm((f) => ({ ...f, nonAc: digits(v) }))} keyboardType="number-pad" maxLength={2} style={box} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={label}>AC tables</Text>
          <TextInput value={form.ac} onChangeText={(v) => setForm((f) => ({ ...f, ac: digits(v) }))} keyboardType="number-pad" maxLength={2} style={box} />
        </View>
      </View>

      <Text style={label}>AC extra charge</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        {(['percent', 'amount'] as const).map((k) => {
          const on = form.type === k;
          return (
            <TouchableOpacity key={k} activeOpacity={0.9} onPress={() => setForm((f) => ({ ...f, type: k }))}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: on ? C.red : C.border, backgroundColor: on ? C.redSoft : C.bg }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: on ? C.red : C.ink }}>{k === 'percent' ? '% of bill' : '₹ per bill'}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TextInput
        value={form.value}
        onChangeText={(v) => setForm((f) => ({ ...f, value: v.replace(/[^\d.]/g, '').slice(0, 7) }))}
        keyboardType="decimal-pad"
        placeholder={form.type === 'percent' ? 'e.g., 10  (0 = no charge)' : 'e.g., 50  (0 = no charge)'}
        placeholderTextColor={C.muted}
        style={[box, { textAlign: 'left' }]}
      />
      <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 6 }}>
        Added to every bill at an AC table and printed as “AC charge”. Bills already open keep the charge they started with.
      </Text>

      <View style={{ backgroundColor: C.bg, borderColor: C.border, borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 14 }}>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.ink }}>
          Non-AC: {next.nonAc ? (next.nonAc === 1 ? 'Table 1' : `Table 1 – ${next.nonAc}`) : 'none'}
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.ink, marginTop: 2 }}>
          AC: {next.ac ? (next.ac === 1 ? `Table ${next.nonAc + 1}` : `Table ${next.nonAc + 1} – ${next.nonAc + next.ac}`) : 'none'} · {acChargeText(next)}
        </Text>
      </View>
      {error ? <Text style={{ color: C.red, fontFamily: Fonts.medium, fontSize: 12.5, marginTop: 8 }}>{error}</Text> : null}
      <PrimaryButton label="Save tables" onPress={save} style={{ marginTop: 14 }} />
    </Card>
  );
}

export default function AdminSettings() {
  const C = usePosTheme();
  const router = useRouter();
  const toggleTheme = useThemeStore((s) => s.toggle);
  const showToast = usePos((s) => s.showToast);
  const { settings, update, reset } = useBillSettings();
  const [form, setForm] = useState<BillSettings>(settings);
  const set = (k: keyof BillSettings) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // When saved settings change (save, reset, or another device), refresh the fields during render.
  const [shown, setShown] = useState(settings);
  const keys = Object.keys(DEFAULT_BILL_SETTINGS) as (keyof BillSettings)[];
  if (keys.some((k) => shown[k] !== settings[k])) {
    setShown(settings);
    setForm(settings);
  }

  const save = () => {
    update(form);
    showToast('Bill settings saved · website and app');
  };
  const doReset = () => {
    reset();
    setForm(DEFAULT_BILL_SETTINGS);
    showToast('Bill settings reset to defaults');
  };

  const mono = { fontFamily: 'monospace' as const };
  const name = form.shopName.trim() || DEFAULT_BILL_SETTINGS.shopName;
  const gst = form.billSubtitle.trim();

  return (
    <Screen>
      <Header title="Settings" subtitle="Bill, tables and printer options" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: C.ink, marginBottom: 4 }}>Bill Settings</Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 14 }}>What prints at the top and bottom of every bill. Saved for the website too.</Text>
          <Field label="Restaurant name" value={form.shopName} onChangeText={set('shopName')} placeholder="e.g., CRAVING POINT .88" autoCapitalize="characters" />
          <Field
            label="Line under the name (optional)"
            value={form.shopSub}
            onChangeText={set('shopSub')}
            placeholder="e.g., CHINESE RESTAURANT · Ph 98765 43210"
            hint="Type of restaurant, address or phone number"
          />
          <Field
            label="GST number (optional)"
            value={form.billSubtitle}
            onChangeText={set('billSubtitle')}
            placeholder="e.g., 27AAAAA0000A1Z5"
            autoCapitalize="characters"
            hint={'Prints as "GST No: …". Leave empty to hide the line.'}
          />
          <Field
            label="Bill title (optional)"
            value={form.billTitle}
            onChangeText={set('billTitle')}
            placeholder="e.g., TAX INVOICE"
            autoCapitalize="characters"
            hint="Examples: TAX INVOICE, RECEIPT, BILL. Leave empty to hide it."
          />
          <Field label="Last line (optional)" value={form.footer} onChangeText={set('footer')} placeholder="e.g., Thank you, visit again!" />

          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginBottom: 6 }}>Preview</Text>
          <View style={{ backgroundColor: '#fff', borderColor: C.border, borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center' }}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: '#111', letterSpacing: 1, textAlign: 'center' }}>{name}</Text>
            {form.shopSub.trim() ? <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: '#555', letterSpacing: 1, textAlign: 'center' }}>{form.shopSub.trim()}</Text> : null}
            {form.billTitle.trim() ? <Text style={{ fontFamily: Fonts.bold, fontSize: 10.5, color: '#d92e2e', letterSpacing: 1, marginTop: 6 }}>{form.billTitle.trim()}</Text> : null}
            {gst ? <Text style={{ fontFamily: Fonts.regular, fontSize: 9.5, color: '#666', marginTop: 2 }}>GST No: {gst}</Text> : null}
            <View style={{ height: 1, alignSelf: 'stretch', backgroundColor: '#bbb', marginVertical: 8 }} />
            <Text style={[mono, { fontSize: 11, color: '#333' }]}>Order #1 · 2 items · ₹240</Text>
            {form.footer.trim() ? <Text style={{ fontFamily: Fonts.regular, fontSize: 10.5, color: '#555', marginTop: 8, textAlign: 'center' }}>{form.footer.trim()}</Text> : null}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <SecondaryButton label="Reset to defaults" onPress={doReset} style={{ flex: 1 }} />
            <PrimaryButton label="Save settings" onPress={save} style={{ flex: 1 }} />
          </View>
        </Card>

        <TablesCard />

        <Card onPress={() => router.push('/printer-settings')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>🖨️  Printer settings</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 2 }}>Choose and test your bill printer</Text>
            </View>
            <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
          </View>
        </Card>

        <Card>
          <TouchableOpacity activeOpacity={0.9} onPress={toggleTheme} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{C.isDark ? '☾' : '☀'}  Theme</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginTop: 2 }}>{C.isDark ? 'Dark theme is on. Tap to switch to light.' : 'Light theme is on. Tap to switch to dark.'}</Text>
            </View>
            <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
          </TouchableOpacity>
        </Card>
      </ScrollView>
    </Screen>
  );
}
