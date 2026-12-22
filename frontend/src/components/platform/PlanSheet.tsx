import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { messageOf } from '../../api/client';
import { change, planStatus, platformApi, restaurantPath, usePlatform, type Restaurant } from '../../store/platformStore';
import { colors, themedStyles } from '../../theme';
import { plural } from '../../utils/format';
import { Chip, Notice } from '../manage/ManageScreen';
import { SecretCard, type Secret } from '../manage/SecretCard';
import { TextField } from '../manage/TextField';
import { ConfirmDialog, PopCard } from '../PopCard';
import { Txt } from '../Txt';
import { Button, Serif, toneColor } from './parts';

const PERIODS = [
  { label: '1 month', key: '1' },
  { label: '3 months', key: '3' },
  { label: '1 year', key: '12' },
  { label: 'Lifetime', key: 'lifetime' },
  { label: 'Custom', key: 'custom' },
];

export function PlanSheet({ restaurant: r, onClose }: { restaurant: Restaurant; onClose: () => void }) {
  const [period, setPeriod] = useState('1');
  const [days, setDays] = useState('30');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [secret, setSecret] = useState<Secret | null>(null);
  const status = planStatus(r);
  const path = restaurantPath(r);

  const generate = async () => {
    const n = Number(days);
    if (busy || !r.active) return;
    if (period === 'custom' && (!days || !Number.isInteger(n) || n < 1 || n > 3650)) {
      setError('Enter 1 to 3650 custom days.'); return;
    }
    const body = period === 'custom' ? { days: n } : period === 'lifetime' ? { days: 0 } : { months: Number(period) };
    setBusy(true); setError('');
    try {
      const made = await platformApi<{ code: string; days: number | null; months: number | null }>(path + '/activation-code', { method: 'POST', body });
      setSecret({
        title: 'Activation code',
        lines: [r.name, 'One use · ' + (made.months ? plural(made.months, 'month') : made.days ? plural(made.days, 'day') : 'Lifetime')],
        label: 'Code', value: made.code,
        note: 'Give this code to the owner. It activates the subscription after sign-in. Generating another code replaces it.',
        message: 'Activation code for ' + r.name + ': ' + made.code,
      });
      await usePlatform.getState().loadRestaurants().catch(() => {});
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  };

  const deactivate = async () => {
    if (busy) return;
    setConfirm(false); setBusy(true);
    const ok = await change(() => platformApi(path + '/subscription', { method: 'PATCH', body: { action: 'deactivate' } }), 'Subscription deactivated');
    setBusy(false);
    if (ok) onClose();
  };

  return <>
    <PopCard modal onDismiss={onClose} maxWidth={560}>
      {close => <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        <Serif size={22}>Subscription · {r.name}</Serif>
        <Txt size={15} weight="semibold" color={toneColor(status.tone)}>{status.text}</Txt>
        <View style={styles.section}>
          <Txt size={16} weight="semibold">Generate activation code</Txt>
          <Txt size={14} color={colors.muted}>Choose a period and send the one-time code to the restaurant owner.</Txt>
          <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Subscription period">
            {PERIODS.map(p => <Chip key={p.key} label={p.label} selected={period === p.key} onPress={() => setPeriod(p.key)} />)}
          </View>
          {period === 'custom' ? <TextField label="Custom days" value={days} onChangeText={t => setDays(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} /> : null}
          {!r.active ? <Notice bad text="Enable code entry from the organization card first." /> : null}
          {error ? <Notice bad text={error} /> : null}
          <Button label={busy ? 'Working…' : 'Generate code'} kind="primary" disabled={busy || !r.active} onPress={() => void generate()} />
        </View>
        <View style={styles.section}>
          <Txt size={16} weight="semibold">Deactivate subscription</Txt>
          <Txt size={14} color={colors.muted}>Ends access and removes any unused code. Generate a new code to reactivate. Restaurant data is kept.</Txt>
          <Button label="Deactivate subscription" kind="danger" disabled={busy} onPress={() => setConfirm(true)} />
        </View>
        <Button label="Close" onPress={() => close(onClose)} />
      </ScrollView>}
    </PopCard>
    {confirm ? <ConfirmDialog title="Deactivate subscription?" message={'Deactivate ' + r.name + '? A new activation code will be required to restore access.'}
      confirmLabel="Deactivate subscription" onConfirm={() => void deactivate()} onCancel={() => setConfirm(false)} /> : null}
    {secret ? <SecretCard secret={secret} onClose={() => setSecret(null)} /> : null}
  </>;
}

const styles = themedStyles(() => ({
  body: { padding: 22, gap: 14 },
  section: { gap: 12, padding: 16, borderWidth: 1, borderColor: colors.line, borderRadius: 13 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}));
