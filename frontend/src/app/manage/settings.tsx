import { withManagementLock } from '../../components/ManagementLock';
import { useState } from 'react';
import { Keyboard, useWindowDimensions, View } from 'react-native';

import { api, messageOf, restaurantIdOf } from '../../api/client';
import { pinDigits, updateLockStatus, type UnlockResult } from '../../components/ManagementLock';
import { useIdleStore } from '../../store/idleStore';
import { useProfile } from '../../store/access';
import { askToken, openSession } from '../../api/session';
import { AppButton } from '../../components/AppButton';
import { ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { NewPassword } from '../../components/NewPassword';
import { QtyStepper } from '../../components/QtyStepper';
import { Receipt } from '../../components/Receipt';
import { Segmented } from '../../components/Segmented';
import { Txt } from '../../components/Txt';
import { RESTAURANT, type RestaurantDetails } from '../../data/menu';
import { AREAS, MAX_TABLES_PER_AREA, areaIn, type AcCharge, type Area, type TableSetup } from '../../data/tables';
import { useLayout } from '../../hooks/useLayout';
import { currentToken, useAuthStore } from '../../store/authStore';
import { busyTables, useOrderStore, type Order } from '../../store/orderStore';
import { useSettingsStore } from '../../store/settingsStore';
import { showToast } from '../../store/toastStore';
import { colors, themedStyles } from '../../theme';

interface Result {
  text: string;
  bad?: boolean;
}

/** Bill details, number of tables, the AC charge and the owner's password. */
function SettingsScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 1050;
  return (
    <ManageScreen title="Settings" subtitle="Bill, tables and password" maxWidth={wide ? 1120 : undefined}>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 14, alignItems: wide ? 'flex-start' : 'stretch' }}>
        <View style={{ flex: wide ? 1 : undefined, gap: 14, minWidth: 0 }}>
          <ManagementPinPanel />
          <BillDetails />
        </View>
        <View style={{ flex: wide ? 1 : undefined, gap: 14, minWidth: 0 }}>
          <Tables />
          <AcChargePanel />
          <PasswordPanel />
          <IdlePanel />
        </View>
      </View>
    </ManageScreen>
  );
}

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

function BillDetails() {
  const saved = useSettingsStore((s) => s.restaurant);
  const setRestaurant = useSettingsStore((s) => s.setRestaurant);
  const { width } = useWindowDimensions();
  const { gutter } = useLayout();
  const [form, setForm] = useState<RestaurantDetails>(saved);
  const [result, setResult] = useState<Result | null>(null);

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
    <Panel title="Bill details" note="Printed at the top and bottom of every bill.">
      <TextField label="Restaurant name" value={form.name} onChangeText={set('name')} placeholder={RESTAURANT.name} maxLength={40} />
      <TextField label="Line under the name" optional value={form.subtitle} onChangeText={set('subtitle')} placeholder={RESTAURANT.subtitle} maxLength={60} />
      <TextField label="Address" optional value={form.addressLine} onChangeText={set('addressLine')} placeholder="Street, area, city" maxLength={120} />
      <TextField label="Phone" optional value={form.phone} onChangeText={set('phone')} placeholder="98765 43210" keyboardType="phone-pad" maxLength={30} />
      <TextField label="GST number" optional value={form.gstNo} onChangeText={set('gstNo')} placeholder="27AAAAA0000A1Z5" autoCapitalize="characters" autoCorrect={false} maxLength={20} />
      <TextField label="Bill title" optional value={form.billTitle} onChangeText={set('billTitle')} placeholder={RESTAURANT.billTitle} maxLength={40} />
      <TextField label="Last line" optional value={form.thankYou} onChangeText={set('thankYou')} placeholder={RESTAURANT.thankYou} maxLength={80} />

      <Txt size={13} weight="semibold">
        Preview
      </Txt>
      <View style={styles.preview}>
        <Receipt order={SAMPLE} details={form} width={Math.min(320, width - gutter * 2 - 64)} />
      </View>

      {result ? <Notice {...result} /> : null}
      <AppButton label="Save bill details" onPress={save} />
    </Panel>
  );
}

const rangeText = (from: number, count: number) =>
  count === 0 ? 'None' : count === 1 ? `Table ${from}` : `Tables ${from} to ${from + count - 1}`;

function Tables() {
  const setup = useSettingsStore((s) => s.tables);
  const acCharge = useSettingsStore((s) => s.acCharge);
  const setTables = useSettingsStore((s) => s.setTables);
  const orders = useOrderStore((s) => s.orders);
  const [error, setError] = useState<string | null>(null);

  const change = (area: Area, by: number) => {
    const next: TableSetup = { ...setup, [area]: setup[area] + by };
    if (next.nonac + next.ac === 0) {
      setError('Keep at least one table.');
      return;
    }
    // A table with an open order must stay, and stay in its room: the room decides its prices.
    const stuck = [...busyTables(orders)].filter((t) => areaIn(setup, t) !== areaIn(next, t)).sort((a, b) => a - b);
    if (stuck.length) {
      setError(
        `${stuck.length === 1 ? 'Table' : 'Tables'} ${stuck.join(', ')} would change or go away, but still ${
          stuck.length === 1 ? 'has' : 'have'
        } an open order. Check it out first.`,
      );
      return;
    }
    setError(null);
    setTables(next, acCharge);
  };

  return (
    <Panel title="Tables" note="AC tables are numbered after the Non-AC ones. Changes save at once.">
      {AREAS.map((a) => (
        <View key={a.id} style={styles.tableRow}>
          <View style={styles.flex}>
            <Txt size={15} weight="semibold">
              {a.label}
            </Txt>
            <Txt size={13} color={colors.muted} tabular>
              {rangeText(a.id === 'nonac' ? 1 : setup.nonac + 1, setup[a.id])}
            </Txt>
          </View>
          <QtyStepper
            value={setup[a.id]}
            max={MAX_TABLES_PER_AREA}
            size={46}
            label={`${a.label} tables`}
            onDecrement={() => change(a.id, -1)}
            onIncrement={() => change(a.id, 1)}
          />
        </View>
      ))}
      {error ? <Notice bad text={error} /> : null}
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
          setValue(t.replace(/[^\d.]/g, ''));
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

function PasswordPanel() {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Password" note="Changing it signs you out on every other device.">
      {open ? (
        <NewPassword
          token={currentToken()}
          onDone={async (password) => {
            // The server ended this sign-in too: sign in again with the new password.
            const { lastLogin, remember } = useAuthStore.getState();
            const login = restaurantIdOf(currentToken()) ?? lastLogin;
            const answer = await askToken(login, password);
            await openSession(answer.token, remember, lastLogin || login);
            showToast('Password changed');
          }}
        />
      ) : (
        <AppButton label="Change password" variant="outline" onPress={() => setOpen(true)} />
      )}
    </Panel>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  preview: {
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingVertical: 16,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
}));

export default withManagementLock(SettingsScreen);

function ManagementPinPanel() {
  const profile = useProfile();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!profile.appLock?.enabled) return <Panel title="Management PIN" note="App lock is disabled for this restaurant. A platform admin can enable it under Organizations → Edit restaurant → App lock.">
    <Notice text="Once enabled, use the temporary PIN from the platform admin to create your own PIN." />
  </Panel>;
  const save = async () => {
    if (busy) return;
    if (![4, 6].includes(pin.length) || ![4, 6].includes(next.length) || next !== confirm || pin === next) {
      setError('Enter your current PIN and a different, matching 4 or 6 digit new PIN.'); return;
    }
    setBusy(true); setError('');
    try {
      const result = await api<UnlockResult>('/app-lock/unlock', { method: 'POST', token: currentToken(), body: { pin, newPin: next } });
      updateLockStatus(result.appLock);
      setOpen(false); setPin(''); setNext(''); setConfirm('');
      showToast('Management PIN changed. Enter the new PIN to continue.');
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  };
  return <Panel title="Management PIN" note="Change the PIN used to open protected screens.">
    {open ? <>
      <TextField label="Current PIN" value={pin} onChangeText={v => setPin(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
      <TextField label="New PIN" value={next} onChangeText={v => setNext(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
      <TextField label="Confirm new PIN" value={confirm} onChangeText={v => setConfirm(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
      {error ? <Notice bad text={error} /> : null}
      <AppButton label={busy ? 'Saving…' : 'Save PIN'} disabled={busy} onPress={() => void save()} />
      <AppButton label="Cancel" variant="outline" onPress={() => { setOpen(false); setPin(''); setNext(''); setConfirm(''); setError(''); }} />
    </> : <AppButton label="Change management PIN" variant="outline" onPress={() => setOpen(true)} />}
  </Panel>;
}

function IdlePanel() {
  const minutes = useIdleStore(s => s.minutes);
  const setMinutes = useIdleStore(s => s.setMinutes);
  return <Panel title="Idle screen lock" note="After this much inactivity, show the clock and require sign-in to continue on this device.">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {[1, 5, 15, 30, 60].map(n => <AppButton key={n} label={n + ' min'} height={44} fontSize={14}
        variant={minutes === n ? 'solid' : 'outline'} onPress={() => setMinutes(n)} />)}
    </View>
  </Panel>;
}
