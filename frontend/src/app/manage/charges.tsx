import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { withManagementLock } from '../../components/ManagementLock';
import { Chip, ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { Segmented } from '../../components/Segmented';
import type { AcCharge } from '../../data/tables';
import type { BillCharges } from '../../print/printSettings';
import { useSettingsStore } from '../../store/settingsStore';

interface Result {
  text: string;
  bad?: boolean;
}

const digits = (t: string) => t.replace(/[^\d.]/g, '');

/** Admin → Charges: the AC charge for AC tables, and the delivery and packaging charges for parcels. */
function ChargesScreen() {
  return (
    <ManageScreen title="Charges" subtitle="Admin · added to the bill" fallback="/manage/settings" maxWidth={540}>
      <ParcelCharges />
      <AcChargePanel />
    </ManageScreen>
  );
}

function ParcelCharges() {
  const saved = useSettingsStore((s) => s.charges);
  const setCharges = useSettingsStore((s) => s.setCharges);
  const [delivery, setDelivery] = useState(saved.delivery ? String(saved.delivery) : '');
  const [packaging, setPackaging] = useState(saved.packaging ? String(saved.packaging) : '');
  const [packagingFor, setPackagingFor] = useState<BillCharges['packagingFor']>(saved.packagingFor);
  const [result, setResult] = useState<Result | null>(null);

  const toggle = (type: BillCharges['packagingFor'][number]) => {
    setPackagingFor((list) => (list.includes(type) ? list.filter((t) => t !== type) : [...list, type]));
    setResult(null);
  };

  const save = () => {
    const d = Number(delivery || 0);
    const p = Number(packaging || 0);
    if (![d, p].every((n) => Number.isFinite(n) && n >= 0 && n <= 10000)) {
      setResult({ bad: true, text: 'Enter amounts from 0 to 10000.' });
      return;
    }
    Keyboard.dismiss();
    setCharges({ delivery: Math.round(d * 100) / 100, packaging: Math.round(p * 100) / 100, packagingFor });
    setResult({ text: 'Saved. New takeaway and delivery orders get these charges. Orders already placed keep theirs.' });
  };

  return (
    <Panel title="Delivery and packaging" note="Added at checkout, as a line of their own on the bill. Leave empty for no charge.">
      <TextField
        label="Delivery charge"
        optional
        prefix="₹"
        value={delivery}
        onChangeText={(t) => {
          setDelivery(digits(t));
          setResult(null);
        }}
        keyboardType="decimal-pad"
        placeholder="No charge"
        maxLength={6}
      />
      <TextField
        label="Packaging and cutlery"
        optional
        prefix="₹"
        value={packaging}
        onChangeText={(t) => {
          setPackaging(digits(t));
          setResult(null);
        }}
        keyboardType="decimal-pad"
        placeholder="No charge"
        maxLength={6}
      />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }} accessibilityLabel="Packaging charge for">
        <Chip role="checkbox" label="Takeaway" selected={packagingFor.includes('takeaway')} onPress={() => toggle('takeaway')} />
        <Chip role="checkbox" label="Delivery" selected={packagingFor.includes('delivery')} onPress={() => toggle('delivery')} />
      </View>
      {result ? <Notice {...result} /> : null}
      <AppButton label="Save charges" onPress={save} />
    </Panel>
  );
}

/** Added to every bill on an AC table, or 0 to charge the menu's AC prices instead. */
function AcChargePanel() {
  const saved = useSettingsStore((s) => s.acCharge);
  const tables = useSettingsStore((s) => s.tables);
  const setTables = useSettingsStore((s) => s.setTables);
  const [type, setType] = useState<AcCharge['type']>(saved.type);
  const [value, setValue] = useState(saved.value ? String(saved.value) : '');
  const [result, setResult] = useState<Result | null>(null);

  const save = () => {
    const n = Number(value || 0);
    if (!Number.isFinite(n) || n < 0 || (type === 'percent' && n > 100)) {
      setResult({ bad: true, text: type === 'percent' ? 'Enter a percentage from 0 to 100.' : 'Enter an amount.' });
      return;
    }
    Keyboard.dismiss();
    setTables(tables, { type, value: n });
    setResult({
      text: n > 0 ? 'Saved. New orders on AC tables get this charge, with the normal prices.' : 'Saved. AC tables use the AC prices of the menu.',
    });
  };

  return (
    <Panel
      title="AC charge"
      note="With a charge, AC tables pay the normal prices and the charge is a line of its own on the bill. Leave it empty to use the menu's AC prices."
    >
      <Segmented
        options={[
          { key: 'percent', label: 'Percent of the bill' },
          { key: 'amount', label: 'Fixed amount' },
        ]}
        value={type}
        onChange={(t) => {
          setType(t);
          setResult(null);
        }}
        fontSize={14}
        accessibilityLabel="Kind of AC charge"
      />
      <TextField
        label={type === 'percent' ? 'Percent' : 'Amount for each bill'}
        prefix={type === 'percent' ? '%' : '₹'}
        value={value}
        onChangeText={(t) => {
          setValue(digits(t));
          setResult(null);
        }}
        keyboardType="decimal-pad"
        placeholder="No charge"
        maxLength={6}
      />
      {result ? <Notice {...result} /> : null}
      <AppButton label="Save AC charge" variant="outline" onPress={save} />
    </Panel>
  );
}

export default withManagementLock(ChargesScreen);
