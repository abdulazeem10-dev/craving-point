import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { Screen, Header, Card, Chip, PrimaryButton, SecondaryButton } from '../pos/ui';
import {
  ensureBtPermission, openBluetoothSettings, printTestPage, readPrinters, usePrinterPrefs,
  type BtState, type PairedPrinter,
} from '../pos/btPrinter';

// Default bill printer: pick one of the phone's paired Bluetooth printers, set the paper width, test it.
export default function PrinterSettingsScreen() {
  const C = usePosTheme();
  const { printer, paper, setPrinter, setPaper } = usePrinterPrefs();
  const [state, setState] = useState<BtState | 'loading'>('loading');
  const [printers, setPrinters] = useState<PairedPrinter[]>([]);
  const [testing, setTesting] = useState<string | null>(null);

  const apply = useCallback((r: Awaited<ReturnType<typeof readPrinters>>) => {
    setState(r.state);
    setPrinters(r.printers);
  }, []);
  const load = useCallback(() => readPrinters().then(apply), [apply]);

  useEffect(() => {
    let alive = true;
    const refresh = () => readPrinters().then((r) => alive && apply(r));
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, [apply]);

  const test = async (p: PairedPrinter) => {
    setTesting(p.address);
    try {
      await printTestPage(p.address, paper);
      usePos.getState().showToast(`Test page sent to ${p.name}`);
    } catch (e: any) {
      usePos.getState().showToast(e?.message || 'Could not print');
    } finally {
      setTesting(null);
    }
  };

  const notice = (title: string, body: string, label: string, onPress: () => void) => (
    <Card>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{title}</Text>
      <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, marginTop: 4, lineHeight: 18 }}>{body}</Text>
      <PrimaryButton label={label} onPress={onPress} style={{ marginTop: 12 }} />
    </Card>
  );

  return (
    <Screen>
      <Header title="Printer" subtitle={printer ? `Default: ${printer.name}` : 'No default printer yet'} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, paddingBottom: 40 }}>
        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.8, color: C.muted, marginBottom: 8 }}>PAPER WIDTH</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="58 mm (2 inch)" active={paper === 58} onPress={() => setPaper(58)} style={{ flex: 1, alignItems: 'center' }} />
            <Chip label="80 mm (3 inch)" active={paper === 80} onPress={() => setPaper(80)} style={{ flex: 1, alignItems: 'center' }} />
          </View>
        </Card>

        {state === 'loading' ? (
          <ActivityIndicator color={C.red} style={{ marginTop: 24 }} />
        ) : state === 'unsupported' ? (
          notice('Needs the new app', 'Install the latest Craving Point POS app to print to a Bluetooth printer.', 'OK', () => {})
        ) : state === 'no-permission' ? (
          notice('Allow Nearby devices', 'The app needs the Nearby devices (Bluetooth) permission to see your printer.', 'Allow', async () => {
            if (await ensureBtPermission()) load();
            else Linking.openSettings();
          })
        ) : state === 'off' ? (
          notice('Bluetooth is off', 'Turn on Bluetooth, then come back here.', 'Turn on Bluetooth', openBluetoothSettings)
        ) : (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ flex: 1, fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.8, color: C.muted }}>PAIRED DEVICES</Text>
              <TouchableOpacity onPress={load} hitSlop={8}><Text style={{ fontFamily: Fonts.semiBold, fontSize: 12.5, color: C.red }}>Refresh</Text></TouchableOpacity>
            </View>
            {printers.length ? (
              printers.map((p) => {
                const isDefault = printer?.address === p.address;
                return (
                  <View key={p.address} style={{ borderWidth: 1.5, borderColor: isDefault ? C.red : C.border, backgroundColor: isDefault ? C.redSoft : 'transparent', borderRadius: 14, padding: 12, marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ fontSize: 20 }}>{p.isPrinter ? '🖨️' : '📶'}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: C.ink }} numberOfLines={1}>{p.name}</Text>
                        <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: C.muted }}>{p.address}{isDefault ? '  ·  default' : ''}</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      <SecondaryButton label={testing === p.address ? 'Printing…' : 'Test print'} disabled={Boolean(testing)} onPress={() => test(p)} style={{ flex: 1, paddingVertical: 10 }} />
                      {isDefault ? (
                        <SecondaryButton label="Remove default" onPress={() => setPrinter(null)} style={{ flex: 1, paddingVertical: 10 }} />
                      ) : (
                        <PrimaryButton label="Set as default" onPress={() => setPrinter({ address: p.address, name: p.name })} style={{ flex: 1, paddingVertical: 10 }} />
                      )}
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, lineHeight: 18 }}>
                No paired devices. Switch the printer on and pair it once in Bluetooth settings (the PIN is usually 0000 or 1234).
              </Text>
            )}
            <SecondaryButton label="Pair a new printer" onPress={openBluetoothSettings} style={{ marginTop: 6 }} />
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}
