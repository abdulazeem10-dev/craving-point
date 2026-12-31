import { withManagementLock } from '../../components/ManagementLock';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Platform, Pressable, View } from 'react-native';

import { messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { Chip, EmptyText, ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { Txt } from '../../components/Txt';
import { findDevices, hasBluetooth, hasNetworkPrinter, openBluetoothSettings, printTest, validPrinterIp, type Devices } from '../../print/bluetooth';
import { TextField } from '../../components/manage/TextField';
import { printHtml } from '../../print/printHtml';
import { usePrinterStore, type Paper } from '../../print/printerStore';
import { isOwner, useProfile } from '../../store/access';
import { useSettingsStore } from '../../store/settingsStore';
import { colors, radius, themedStyles } from '../../theme';
import { router } from 'expo-router';

const PAPERS: Paper[] = [58, 80];

/** The bill printer of this device: paper width, and on Android the Bluetooth printer. */
function PrinterScreen() {
  const [mode, setMode] = useState<'bluetooth' | 'wifi' | null>(null);
  const [systemError, setSystemError] = useState('');
  const printer = usePrinterStore(s => s.printer);
  const setPrinter = usePrinterStore(s => s.setPrinter);
  const [remove, setRemove] = useState(false);
  const paper = usePrinterStore((s) => s.paper);
  const setPaper = usePrinterStore((s) => s.setPaper);
  return (
    <ManageScreen title="Devices" subtitle="Bill and kitchen printers of this device">
      <Panel title="Paper width" note="Printed on the roll's box. Most small receipt printers use 58 mm.">
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Paper width">
          {PAPERS.map((p) => (
            <Chip key={p} label={`${p} mm`} selected={p === paper} onPress={() => setPaper(p)} />
          ))}
        </View>
      </Panel>
      <Panel title="Printer devices" note="Choose the printer used for bills on this device.">
        {printer ? <Txt size={15} weight="semibold">Selected · {printer.name}</Txt> : <Txt size={14} color={colors.muted}>No direct printer selected.</Txt>}
        <AppButton label="Pair a device" onPress={() => { setMode(mode ? null : (hasBluetooth ? 'bluetooth' : 'wifi')); setRemove(false); }} />
        <AppButton label="Remove a device" variant="outline" onPress={() => { setRemove(v => !v); setMode(null); }} />
        {remove ? <>
          {printer ? <AppButton label={'Remove ' + printer.name + ' from this app'} variant="outline" onPress={() => { setPrinter(null); setRemove(false); }} />
            : <Txt size={14} color={colors.muted}>No saved printer to remove.</Txt>}
          {hasBluetooth ? <AppButton label="Manage paired Bluetooth devices" variant="outline" onPress={() => void openBluetoothSettings()} /> : null}
        </> : null}
        {mode ? <View style={styles.row}>
          <AppButton label="Bluetooth" variant={mode === 'bluetooth' ? 'solid' : 'outline'} onPress={() => setMode('bluetooth')} style={styles.flex} />
          <AppButton label="Wi-Fi" variant={mode === 'wifi' ? 'solid' : 'outline'} onPress={() => setMode('wifi')} style={styles.flex} />
        </View> : null}
      </Panel>
      <KitchenPrinterRow />
      {mode === 'bluetooth' ? hasBluetooth ? <BluetoothPanel paper={paper} /> :
        <Panel title="Bluetooth printer"><Txt size={14} color={colors.muted}>Direct Bluetooth printing requires the Android app. Pair the printer in Android Bluetooth settings, then select it in the app.</Txt></Panel> : null}
      {mode === 'wifi' ? hasNetworkPrinter ? <>
        {Platform.OS === 'android' ? <AppButton label="Open Wi-Fi settings" variant="outline" onPress={() => void Linking.sendIntent('android.settings.WIFI_SETTINGS').catch(() => Linking.openSettings())} /> : null}
        <WifiPanel paper={paper} />
      </> : <Panel title="Wi-Fi printer" note="Connect this device and the printer to the same network. Choose the printer in the system print window.">
        <AppButton label="Choose system printer" variant="outline" onPress={() => void printHtml('<html><body><h2>Craving Point</h2><p>Printer test</p></body></html>').catch(e => setSystemError(messageOf(e)))} />
        {systemError ? <Notice bad text={systemError} /> : null}
        <Txt size={13} color={colors.muted}>The browser or phone controls printer selection. Direct Wi-Fi setup is available in the Android app for ESC/POS printers.</Txt>
      </Panel> : null}
    </ManageScreen>
  );
}

/** Where kitchen tickets go. Chosen in Admin → Kitchen tickets, which only the owner opens. */
function KitchenPrinterRow() {
  const kitchenOn = useSettingsStore((s) => Object.values(s.printing.kitchen).some(Boolean));
  const kitchenPrinter = usePrinterStore((s) => s.kitchenPrinter);
  const owner = isOwner(useProfile());
  if (!kitchenOn) return null;
  return (
    <Panel title="Kitchen printer" note="Kitchen tickets print here.">
      <Txt size={15} weight="semibold">{kitchenPrinter ? kitchenPrinter.name : 'Same as the bill printer'}</Txt>
      {owner ? <AppButton label="Choose kitchen printer" variant="outline" onPress={() => router.push('/manage/kitchen')} /> : null}
    </Panel>
  );
}

const STATE_TEXT = {
  unsupported: 'This phone has no Bluetooth.',
  off: 'Bluetooth is off. Switch it on, then search again.',
  'no-permission': 'Allow “Nearby devices” for this app, then search again.',
};

function BluetoothPanel({ paper }: { paper: Paper }) {
  const printer = usePrinterStore((s) => s.printer);
  const setPrinter = usePrinterStore((s) => s.setPrinter);
  const [found, setFound] = useState<Devices | null>(null);
  const [search, setSearch] = useState(0);
  const [testing, setTesting] = useState(false);
  const beforePair = useRef<Set<string> | null>(null);
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    let current = true;
    findDevices().then(
      (d) => {
        if (!current) return;
        setFound(d);
        if (beforePair.current && d.state === 'ready') {
          const added = d.devices.filter(x => !beforePair.current?.has(x.address));
          const chosen = added.find(x => x.isPrinter) ?? (added.length === 1 ? added[0] : undefined);
          if (chosen) { setPrinter({ name: chosen.name, address: chosen.address, transport: 'bluetooth' }); setResult({ text: 'Printer selected. Print a test to check it.' }); }
          beforePair.current = null;
        }
      },
      (e) => {
        if (!current) return;
        setFound({ state: 'ready', devices: [] });
        setResult({ bad: true, text: messageOf(e) });
      },
    );
    return () => {
      current = false;
    };
  }, [search, setPrinter]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setSearch(n => n + 1);
    });
    return () => sub.remove();
  }, []);

  const test = async () => {
    if (!printer || testing) return;
    setTesting(true);
    setResult(null);
    try {
      await printTest(printer.address, paper, printer.transport);
      setResult({ text: `Sent to ${printer.name}. The numbers on the slip should fill one line.` });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Panel title="Bluetooth printer" note="Pair the printer in the phone's Bluetooth settings first, then choose it here.">
      {found === null ? <ActivityIndicator color={colors.red} /> : null}
      {found && found.state !== 'ready' ? <Notice bad text={STATE_TEXT[found.state]} /> : null}
      {found?.state === 'ready' && found.devices.length === 0 ? <EmptyText>No paired devices.</EmptyText> : null}
      {found?.devices.map((d) => {
        const on = d.address === printer?.address;
        return (
          <Pressable
            key={d.address}
            onPress={() => setPrinter({ name: d.name, address: d.address, transport: 'bluetooth' })}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={d.name}
            style={({ pressed }) => [styles.device, on && styles.deviceOn, pressed && { backgroundColor: colors.redTint }]}
          >
            <Icon name="printer" size={22} color={on ? colors.red : colors.muted} />
            <View style={styles.flex}>
              <Txt size={15} weight="semibold">
                {d.name}
              </Txt>
              <Txt size={12} color={colors.muted}>
                {d.isPrinter ? 'Printer' : 'Paired device'} · {d.address}
              </Txt>
            </View>
            {on ? <Icon name="check" size={20} color={colors.red} strokeWidth={2.6} /> : null}
          </Pressable>
        );
      })}
      {result ? <Notice {...result} /> : null}
      {printer && printer.transport !== 'wifi' ? <AppButton label={testing ? 'Printing…' : 'Print a test'} onPress={test} disabled={testing} /> : null}
      <View style={styles.row}>
        <AppButton
          label="Search again"
          variant="outline"
          fontSize={14}
          onPress={() => {
            setFound(null);
            setResult(null);
            setSearch((n) => n + 1);
          }}
          style={styles.flex}
        />
        <AppButton label="Pair new printer" variant="outline" fontSize={14} onPress={() => { beforePair.current = new Set(found?.devices.map(d => d.address) ?? []); void openBluetoothSettings(); }} style={styles.flex} />
      </View>
      {printer && printer.transport !== 'wifi' ? <AppButton label={`Stop using ${printer.name}`} variant="light" fontSize={14} onPress={() => setPrinter(null)} /> : null}
    </Panel>
  );
}

function WifiPanel({ paper }: { paper: Paper }) {
  const printer = usePrinterStore(s => s.printer);
  const setPrinter = usePrinterStore(s => s.setPrinter);
  const [ip, setIp] = useState(printer?.transport === 'wifi' ? printer.address : '');
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const test = async () => {
    if (!validPrinterIp(ip)) { setResult({ bad: true, text: 'Enter a valid local printer IPv4 address.' }); return; }
    setBusy(true); setResult(null);
    try {
      await printTest(ip, paper, 'wifi');
      setPrinter({ name: 'Wi-Fi ' + ip, address: ip, transport: 'wifi' });
      setResult({ text: 'Test sent and Wi-Fi printer saved for this device.' });
    } catch (e) { setResult({ bad: true, text: messageOf(e) }); }
    finally { setBusy(false); }
  };
  return <Panel title="Wi-Fi printer" note="Enter the printer’s local IP address. ESC/POS printers must support raw printing on port 9100.">
    <TextField label="Printer IP address" value={ip} onChangeText={setIp} keyboardType="decimal-pad" autoCapitalize="none" placeholder="192.168.1.100" />
    <AppButton label={busy ? 'Sending test…' : 'Test and save Wi-Fi printer'} disabled={busy} onPress={() => void test()} />
    {result ? <Notice {...result} /> : null}
  </Panel>;
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  device: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.button,
  },
  deviceOn: {
    borderColor: colors.red,
  },
}));

export default withManagementLock(PrinterScreen);
