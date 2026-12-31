import { useState } from 'react';
import { Switch, useWindowDimensions, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { withManagementLock } from '../../components/ManagementLock';
import { ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { usePrintBill } from '../../components/PrintBill';
import { BillPreview } from '../../components/Receipt';
import { Segmented } from '../../components/Segmented';
import { Txt } from '../../components/Txt';
import { billShop } from '../../print/billData';
import { billFields, billHints, billLooks, billSample, layoutBill, type BillFormat } from '../../print/billFormat';
import { usePrinterStore } from '../../print/printerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { saveNow } from '../../sync/docStore';
import { colors } from '../../theme';

function BillFormatScreen() {
  const { width } = useWindowDimensions();
  const saved = useSettingsStore((s) => s.billFormat);
  const shop = billShop(useSettingsStore((s) => s.restaurant));
  const paper = usePrinterStore((s) => s.paper);
  const [draft, setDraft] = useState<BillFormat | null>(null);
  const [notice, setNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { printPreview, sheet } = usePrintBill();
  const format = draft ?? saved;
  const edit = (patch: Partial<BillFormat>) => {
    setDraft({ ...format, ...patch });
    setNotice(false);
    setError('');
  };
  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    useSettingsStore.getState().setBillFormat({ ...format, lastLine: format.lastLine.trim() });
    try {
      if (!(await saveNow())) {
        setError('Could not save the bill format. Please try again.');
        return;
      }
      setDraft(null);
      setNotice(true);
    } catch {
      setError('Could not save the bill format. Please try again.');
    } finally {
      setSaving(false);
    }
  };
  const footer = (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><AppButton label="Test bill" variant="outline" onPress={() => printPreview(billSample, shop, format)} /></View>
        <View style={{ flex: 1 }}><AppButton label={saving ? 'Saving…' : 'Save'} disabled={!draft || saving} onPress={() => void save()} /></View>
      </View>
      {notice ? <Notice text="Bill format saved." /> : null}
      {error ? <Notice bad text={error} /> : null}
    </View>
  );
  return (
    <ManageScreen title="Bill format" subtitle="Admin · every printed bill" fallback="/manage/settings" maxWidth={540} footer={footer}>
      <Segmented options={billLooks.map((look) => ({ key: look, label: look }))} value={format.look}
        onChange={(look) => edit({ look })} accessibilityLabel="Bill format" />
      <Txt align="center" size={13} color={colors.muted}>{billHints[format.look]}</Txt>
      <View style={{ alignItems: 'center' }}>
        <BillPreview layout={layoutBill(billSample, shop, format, paper)} width={Math.min(420, width - 64)} />
      </View>
      <Panel title="On the bill">
        {billFields.map(({ key, label, shopKey }) => {
          const detail = shopKey ? shop[shopKey] : 'Table 3, Takeaway, Delivery';
          return (
            <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Txt weight="semibold" color={detail ? colors.ink : colors.muted}>{label}</Txt>
                <Txt size={12} color={colors.muted}>{detail || 'Empty. Fill it in under Bill header.'}</Txt>
              </View>
              <Switch accessibilityLabel={label} value={Boolean(detail) && format[key]} disabled={!detail}
                onValueChange={(value) => edit({ [key]: value })} trackColor={{ true: colors.red }} />
            </View>
          );
        })}
      </Panel>
      <Panel title="Last line">
        <TextField label="Last line" optional value={format.lastLine} onChangeText={(lastLine) => edit({ lastLine })}
          placeholder="Follow us on Instagram" maxLength={80} />
      </Panel>
      {sheet}
    </ManageScreen>
  );
}

export default withManagementLock(BillFormatScreen);
