import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { withManagementLock } from '../../components/ManagementLock';
import { AdminSection, AdminSwitchRow } from '../../components/manage/AdminList';
import { EmptyText, ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { Txt } from '../../components/Txt';
import { findDevices, hasBluetooth, hasNetworkPrinter, validPrinterIp, type Devices } from '../../print/bluetooth';
import { printTestTicket } from '../../print/kitchen';
import { ORDER_KINDS } from '../../print/printSettings';
import { usePrinterStore, type SavedPrinter } from '../../print/printerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { colors, radius, themedStyles } from '../../theme';

/**
 * Admin → Kitchen tickets. Which orders get a ticket is the same on every device; the kitchen printer is this
 * device's own.
 */
function KitchenScreen() {
  const printing = useSettingsStore((s) => s.printing);
  const setPrinting = useSettingsStore((s) => s.setPrinting);
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);
  const [testing, setTesting] = useState(false);
  const anyOn = ORDER_KINDS.some((k) => printing.kitchen[k.key]);

  const test = async () => {
    if (testing) return;
    setTesting(true);
    setResult(null);
    try {
      setResult({ text: await printTestTicket() });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e, 'Could not print the test ticket.') });
    } finally {
      setTesting(false);
    }
  };

  return (
    <ManageScreen title="Kitchen tickets" subtitle="Admin · dishes for the kitchen" fallback="/manage/settings" maxWidth={540}>
      {!printing.enabled ? <Notice bad text="Printing is off in Admin, so no kitchen tickets print." /> : null}
      <AdminSection title="Print a ticket for">
        {ORDER_KINDS.map((k, i) => (
          <AdminSwitchRow
            key={k.key}
            first={i === 0}
            title={k.label}
            detail={k.key === 'dinein' ? 'With Send to kitchen on the table' : 'At checkout, with the whole order'}
            value={printing.kitchen[k.key]}
            onChange={(on) => setPrinting({ ...printing, kitchen: { ...printing.kitchen, [k.key]: on } })}
          />
        ))}
      </AdminSection>
      <Txt size={12} color={colors.muted}>
        A table&apos;s next ticket has only the dishes added since the last one. Changes save at once, for every device.
      </Txt>
      <KitchenPrinterPanel />
      {result ? <Notice {...result} /> : null}
      {anyOn ? <AppButton label={testing ? 'Printing…' : 'Print a test ticket'} variant="outline" disabled={testing} onPress={() => void test()} /> : null}
    </ManageScreen>
  );
}

function KitchenPrinterPanel() {
  const printer = usePrinterStore((s) => s.printer);
  const kitchenPrinter = usePrinterStore((s) => s.kitchenPrinter);
  const setKitchenPrinter = usePrinterStore((s) => s.setKitchenPrinter);
  const [found, setFound] = useState<Devices | null>(null);
  const [ip, setIp] = useState(kitchenPrinter?.transport === 'wifi' ? kitchenPrinter.address : '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!hasBluetooth) return;
    let current = true;
    findDevices().then((d) => current && setFound(d), () => current && setFound({ state: 'ready', devices: [] }));
    return () => {
      current = false;
    };
  }, []);

  const choose = (p: SavedPrinter | null) => {
    setKitchenPrinter(p);
    setError('');
  };

  return (
    <Panel title="Kitchen printer on this device" note="Tickets go to the bill printer unless you choose another one here.">
      <Choice
        label="Same as the bill printer"
        detail={printer ? printer.name : hasBluetooth ? 'No bill printer chosen yet' : 'The print dialog opens'}
        on={!kitchenPrinter}
        onPress={() => choose(null)}
      />
      {hasBluetooth ? (
        found === null ? (
          <ActivityIndicator color={colors.red} />
        ) : found.devices.length === 0 ? (
          <EmptyText>No paired Bluetooth devices.</EmptyText>
        ) : (
          found.devices.map((d) => (
            <Choice
              key={d.address}
              label={d.name}
              detail={`${d.isPrinter ? 'Printer' : 'Paired device'} · Bluetooth`}
              on={kitchenPrinter?.address === d.address}
              onPress={() => choose({ name: d.name, address: d.address, transport: 'bluetooth' })}
            />
          ))
        )
      ) : null}
      {hasNetworkPrinter ? (
        <>
          <TextField label="Wi-Fi kitchen printer IP" optional value={ip} onChangeText={setIp} keyboardType="decimal-pad" autoCapitalize="none" placeholder="192.168.1.101" />
          <AppButton
            label="Use this Wi-Fi printer"
            variant="outline"
            onPress={() => (validPrinterIp(ip) ? choose({ name: `Wi-Fi ${ip}`, address: ip, transport: 'wifi' }) : setError('Enter a valid local printer IPv4 address.'))}
          />
        </>
      ) : null}
      {error ? <Notice bad text={error} /> : null}
      {!hasBluetooth ? <Txt size={13} color={colors.muted}>Direct kitchen printers need the Android app. Here, tickets open in the print dialog.</Txt> : null}
    </Panel>
  );
}

function Choice({ label, detail, on, onPress }: { label: string; detail: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.device, on && styles.deviceOn, pressed && { backgroundColor: colors.redTint }]}
    >
      <Icon name="printer" size={22} color={on ? colors.red : colors.muted} />
      <View style={{ flex: 1 }}>
        <Txt size={15} weight="semibold">{label}</Txt>
        <Txt size={12} color={colors.muted}>{detail}</Txt>
      </View>
      {on ? <Icon name="check" size={20} color={colors.red} strokeWidth={2.6} /> : null}
    </Pressable>
  );
}

const styles = themedStyles(() => ({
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

export default withManagementLock(KitchenScreen);
