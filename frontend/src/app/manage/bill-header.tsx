import { useState } from 'react';
import { Keyboard, useWindowDimensions, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { withManagementLock } from '../../components/ManagementLock';
import { ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { Receipt } from '../../components/Receipt';
import { Txt } from '../../components/Txt';
import { RESTAURANT, type RestaurantDetails } from '../../data/menu';
import { useLayout } from '../../hooks/useLayout';
import type { Order } from '../../store/orderStore';
import { useSettingsStore } from '../../store/settingsStore';
import { colors, themedStyles } from '../../theme';

/** Stands in for a real bill in the preview. */
const SAMPLE: Order = {
  no: 1,
  type: 'takeaway',
  lines: [
    {
      key: 'sample',
      itemId: 'sample',
      name: 'Fried Rice',
      billName: 'Veg Fried Rice',
      variant: 'veg',
      variantLabel: 'Veg',
      size: 'full',
      sizeLabel: 'Full',
      unitPrice: 200,
      qty: 1,
    },
  ],
  subtotal: 200,
  charges: [],
  discount: 0,
  total: 200,
  method: 'Cash',
  parts: [],
  amountPaid: 200,
  payLater: false,
  createdAt: Date.now(),
  status: 'closed',
  paid: true,
};

/** Admin → Bill header: the name, address, phone and GST number printed on every bill. */
function BillHeaderScreen() {
  const saved = useSettingsStore((s) => s.restaurant);
  const setRestaurant = useSettingsStore((s) => s.setRestaurant);
  const { width } = useWindowDimensions();
  const { gutter } = useLayout();
  const [form, setForm] = useState<RestaurantDetails>(saved);
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);

  const set = (key: keyof RestaurantDetails) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setResult(null);
  };

  const save = () => {
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])) as unknown as RestaurantDetails;
    if (!clean.name) {
      setResult({ bad: true, text: 'Enter the restaurant name.' });
      return;
    }
    Keyboard.dismiss();
    setRestaurant(clean);
    setForm(clean);
    setResult({ text: 'Saved. New and reprinted bills use these details.' });
  };

  return (
    <ManageScreen title="Bill header" subtitle="Admin · top of every bill" fallback="/manage/settings" maxWidth={540}>
      <Panel>
        <TextField label="Restaurant name" value={form.name} onChangeText={set('name')} placeholder={RESTAURANT.name} maxLength={40} />
        <TextField label="Line under the name" optional value={form.subtitle} onChangeText={set('subtitle')} placeholder={RESTAURANT.subtitle} maxLength={60} />
        <TextField label="Address" optional value={form.addressLine} onChangeText={set('addressLine')} placeholder="Street, area, city" maxLength={120} />
        <TextField label="Phone" optional value={form.phone} onChangeText={set('phone')} placeholder="98765 43210" keyboardType="phone-pad" maxLength={30} />
        <TextField label="GST number" optional value={form.gstNo} onChangeText={set('gstNo')} placeholder="27AAAAA0000A1Z5" autoCapitalize="characters" autoCorrect={false} maxLength={20} />

        <Txt size={13} weight="semibold">
          Preview
        </Txt>
        <View style={styles.preview}>
          <Receipt order={SAMPLE} details={form} width={Math.min(320, width - gutter * 2 - 64)} />
        </View>

        {result ? <Notice {...result} /> : null}
        <AppButton label="Save bill details" onPress={save} />
      </Panel>
    </ManageScreen>
  );
}

const styles = themedStyles(() => ({
  preview: {
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingVertical: 16,
  },
}));

export default withManagementLock(BillHeaderScreen);
