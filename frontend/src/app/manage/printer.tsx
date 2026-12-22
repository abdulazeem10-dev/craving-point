import { withManagementLock } from '../../components/ManagementLock';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';

import { messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { Chip, EmptyText, ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { Txt } from '../../components/Txt';
import { findDevices, hasBluetooth, openBluetoothSettings, printTest, type Devices } from '../../print/bluetooth';
import { usePrinterStore, type Paper } from '../../print/printerStore';
import { colors, radius, themedStyles } from '../../theme';

const PAPERS: Paper[] = [58, 80];

/** The bill printer of this device: paper width, and on Android the Bluetooth printer. */
function PrinterScreen() {
  const paper = usePrinterStore((s) => s.paper);
  const setPaper = usePrinterStore((s) => s.setPaper);
  return (
    <ManageScreen title="Printer" subtitle="For this device">
      <Panel title="Paper width" note="Printed on the roll's box. Most small receipt printers use 58 mm.">
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Paper width">
          {PAPERS.map((p) => (
            <Chip key={p} label={`${p} mm`} selected={p === paper} onPress={() => setPaper(p)} />
          ))}
        </View>
      </Panel>
      {hasBluetooth ? (
        <BluetoothPanel paper={paper} />
      ) : (
        <Panel title="How bills print here">
          <Txt size={14} color={colors.muted}>
            {Platform.OS === 'web'
              ? 'Print opens the browser’s print window. Choose your receipt printer there once, with the paper size above and no margins. Bluetooth printers work in the Android app.'
              : 'Print opens the phone’s print window. Direct Bluetooth printing works in the installed Android app.'}
          </Txt>
        </Panel>
      )}
    </ManageScreen>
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
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    let current = true;
    findDevices().then(
      (d) => current && setFound(d),
      (e) => {
        if (!current) return;
        setFound({ state: 'ready', devices: [] });
        setResult({ bad: true, text: messageOf(e) });
      },
    );
    return () => {
      current = false;
    };
  }, [search]);

  const test = async () => {
    if (!printer || testing) return;
    setTesting(true);
    setResult(null);
    try {
      await printTest(printer.address, paper);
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
            onPress={() => setPrinter({ name: d.name, address: d.address })}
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
      {printer ? <AppButton label={testing ? 'Printing…' : 'Print a test'} onPress={test} disabled={testing} /> : null}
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
        <AppButton label="Pair a printer" variant="outline" fontSize={14} onPress={() => void openBluetoothSettings()} style={styles.flex} />
      </View>
      {printer ? <AppButton label={`Stop using ${printer.name}`} variant="light" fontSize={14} onPress={() => setPrinter(null)} /> : null}
    </Panel>
  );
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
