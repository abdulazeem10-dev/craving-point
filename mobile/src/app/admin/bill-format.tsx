import { useState } from 'react';
import { Redirect } from 'expo-router';
import { ScrollView, Switch, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';

import { billFields, billHints, billLooks, billSample, layoutBill, type BillFormat, type BillShop } from '../../../../frontend/src/print/billFormat';
import { BillPreview } from '../../pos/BillPreview';
import { saveBillFormat, toBillShop, useBillFormat, useBillSettings } from '../../pos/billSettings';
import { usePrinterPrefs } from '../../pos/btPrinter';
import { PrintSheet } from '../../pos/PrintSheet';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { Card, Header, PrimaryButton, Screen, SecondaryButton } from '../../pos/ui';
import { useAuthStore } from '../../store/authStore';
import { Fonts } from '../../theme';

export default function BillFormatScreen() {
  const token = useAuthStore((s) => s.token);
  const loaded = usePos((s) => s.loaded);
  const role = usePos((s) => s.profile?.role);
  if (!token || (loaded && role === 'restaurant_staff')) return <Redirect href="/" />;
  if (!loaded) return <Screen><Header title="Bill format" /></Screen>;
  return <BillFormatEditor />;
}

function BillFormatEditor() {
  const C = usePosTheme();
  const { width } = useWindowDimensions();
  const saved = useBillFormat();
  const shop = toBillShop(useBillSettings().settings);
  const paper = usePrinterPrefs((s) => s.paper);
  const showToast = usePos((s) => s.showToast);
  const [draft, setDraft] = useState<BillFormat | null>(null);
  const [test, setTest] = useState<{ order: typeof billSample; shop: BillShop; format: BillFormat } | null>(null);
  const [saving, setSaving] = useState(false);
  const format = draft ?? saved;
  const edit = (patch: Partial<BillFormat>) => setDraft((current) => ({ ...(current ?? saved), ...patch }));
  const save = async () => {
    setSaving(true);
    try {
      await saveBillFormat({ ...format, lastLine: format.lastLine.trim() });
      setDraft(null);
      showToast('Bill format saved');
    } catch {
      showToast('Could not save the bill format.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Screen>
      <Header title="Bill format" subtitle="Admin · every printed bill" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', backgroundColor: C.card, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: C.border }}>
          {billLooks.map((look) => (
            <TouchableOpacity key={look} accessibilityRole="button" accessibilityState={{ selected: look === format.look }}
              onPress={() => edit({ look })} style={{ flex: 1, paddingVertical: 12, borderRadius: 9, backgroundColor: look === format.look ? C.red : C.card }}>
              <Text style={{ textAlign: 'center', fontFamily: Fonts.semiBold, color: look === format.look ? '#fff' : C.ink }}>{look}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={{ textAlign: 'center', fontFamily: Fonts.regular, color: C.muted }}>{billHints[format.look]}</Text>
        <BillPreview layout={layoutBill(billSample, shop, format, paper)} width={Math.min(420, width - 64)} />
        <Text style={{ fontFamily: Fonts.semiBold, color: C.muted, fontSize: 12 }}>ON THE BILL</Text>
        <Card>
          {billFields.map(({ key, label, shopKey }) => {
            const detail = shopKey ? shop[shopKey] : 'Table 3, Takeaway, Delivery';
            return (
              <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Fonts.semiBold, color: detail ? C.ink : C.muted }}>{label}</Text>
                  <Text style={{ fontFamily: Fonts.regular, color: C.muted, fontSize: 12 }}>{detail || 'Empty. Fill it in under Bill header.'}</Text>
                </View>
                <Switch accessibilityLabel={label} value={Boolean(detail) && format[key]} disabled={!detail}
                  onValueChange={(value) => edit({ [key]: value })} trackColor={{ true: C.red }} />
              </View>
            );
          })}
        </Card>
        <Text style={{ fontFamily: Fonts.semiBold, color: C.muted, fontSize: 12 }}>LAST LINE</Text>
        <Card>
          <TextInput accessibilityLabel="Last line" value={format.lastLine} onChangeText={(lastLine) => edit({ lastLine })}
            maxLength={80} placeholder="Follow us on Instagram" placeholderTextColor={C.muted}
            style={{ fontFamily: Fonts.regular, color: C.ink, padding: 10, borderWidth: 1, borderColor: C.border, borderRadius: 10 }} />
        </Card>
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, padding: 14, backgroundColor: C.card, borderTopWidth: 1, borderColor: C.border }}>
        <SecondaryButton style={{ flex: 1 }} label="Test bill" onPress={() => setTest({ order: billSample, shop, format })} />
        <PrimaryButton style={{ flex: 1 }} label={saving ? 'Saving…' : 'Save'} disabled={!draft || saving} onPress={() => void save()} />
      </View>
      <PrintSheet order={null} preview={test} onClose={() => setTest(null)} />
    </Screen>
  );
}
