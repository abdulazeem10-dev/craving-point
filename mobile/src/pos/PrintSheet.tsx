import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import { billHtml, layoutBill, type BillFormat, type BillOrder, type BillShop } from '../../../frontend/src/print/billFormat';
import { getBillFormat, getBillSettings, toBillShop } from './billSettings';
import { toBillOrder } from './print';
import { Fonts } from '../theme';
import { usePos } from './store';
import { usePosTheme } from './theme';
import { Sheet, PrimaryButton } from './ui';
import { orderNoOf, type Order } from './helpers';
import { BT_PRINTING, ensureBtPermission, openBluetoothSettings, printBillLayout, printOrder, readPrinters, usePrinterPrefs, type BtState, type PairedPrinter } from './btPrinter';

// "Print bill". When a printer is already set up (Settings -> Printer), the bill goes straight to it:
// no questions asked. The printer list only shows when no printer is set yet, or the saved one failed.
// Pairing and paper width live in Settings -> Printer.
type Preview = { order: BillOrder; shop: BillShop; format: BillFormat };

export function PrintSheet({ order, preview, onClose }: { order: Order | null; preview?: Preview | null; onClose: () => void }) {
  const C = usePosTheme();
  const { printer: saved, setPrinter } = usePrinterPrefs();
  const [mode, setMode] = useState<'auto' | 'pick'>('pick');
  const [state, setState] = useState<BtState | 'loading'>('loading');
  const [printers, setPrinters] = useState<PairedPrinter[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const activeMode = saved ? mode : 'pick';

  // start fresh every time the sheet opens (adjusted during render, not in an effect)
  const visible = Boolean(order || preview);
  const [wasVisible, setWasVisible] = useState(false);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setMode(BT_PRINTING && usePrinterPrefs.getState().printer ? 'auto' : 'pick');
      setState('loading');
      setError('');
      setBusy(false);
    }
  }

  const apply = useCallback((r: Awaited<ReturnType<typeof readPrinters>>) => {
    setState(r.state);
    setPrinters(r.printers);
    setError((cur) => cur || r.error);
    setSelected((cur) => {
      const list = r.printers;
      if (cur && list.some((p) => p.address === cur)) return cur;
      const last = usePrinterPrefs.getState().printer;
      if (last && list.some((p) => p.address === last.address)) return last.address;
      return list.find((p) => p.isPrinter)?.address ?? list[0]?.address ?? null;
    });
  }, []);
  const load = useCallback(() => readPrinters().then(apply), [apply]);

  // Saved printer: print right away.
  useEffect(() => {
    if ((!order && !preview) || activeMode !== 'auto' || !saved) return;
    const target = saved;
    let alive = true;
    const { paper } = usePrinterPrefs.getState();
    (preview ? printBillLayout(layoutBill(preview.order, preview.shop, preview.format, paper), target.address, paper) : printOrder(order!, target.address, paper))
      .then(() => {
        if (!alive) return;
        usePos.getState().showToast(`Printed on ${target.name}`);
        closeRef.current();
      })
      .catch((e: any) => {
        if (!alive) return;
        setError(e?.message || `Could not print on ${target.name}.`);
        setMode('pick');
      });
    return () => {
      alive = false;
    };
  }, [order, preview, activeMode, saved]);

  // No saved printer (or it failed): list the paired printers.
  useEffect(() => {
    if (!visible || activeMode !== 'pick') return;
    let alive = true;
    const refresh = () => readPrinters().then((r) => alive && apply(r));
    refresh();
    // coming back from Bluetooth settings (turned on / paired a printer): refresh the list
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, [visible, activeMode, apply]);

  const chosen = printers.find((p) => p.address === selected) || null;

  const print = async () => {
    if ((!order && !preview) || !chosen) return;
    setBusy(true);
    setError('');
    try {
      const { paper } = usePrinterPrefs.getState();
      if (preview) await printBillLayout(layoutBill(preview.order, preview.shop, preview.format, paper), chosen.address, paper);
      else await printOrder(order!, chosen.address, paper);
      setPrinter({ address: chosen.address, name: chosen.name });
      usePos.getState().showToast(`Printed on ${chosen.name}`);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not print.');
    } finally {
      setBusy(false);
    }
  };

  const printSystem = async () => {
    const { paper } = usePrinterPrefs.getState();
    const bill = preview ?? (order ? { order: toBillOrder(order), shop: toBillShop(getBillSettings()), format: getBillFormat() } : null);
    if (!bill) return;
    try {
      await Print.printAsync({ html: billHtml(layoutBill(bill.order, bill.shop, bill.format, paper), paper) });
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not open the print dialog.');
    }
  };

  const openSettings = () => {
    onClose();
    router.push('/printer-settings');
  };

  const message = (title: string, body: string, action?: { label: string; onPress: () => void }) => (
    <View style={{ borderWidth: 1.5, borderColor: C.border, borderRadius: 14, padding: 14, marginBottom: 12 }}>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{title}</Text>
      <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, marginTop: 4, lineHeight: 18 }}>{body}</Text>
      {action ? (
        <TouchableOpacity onPress={action.onPress} style={{ alignSelf: 'flex-start', marginTop: 10, backgroundColor: C.red, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: '#fff' }}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  let body;
  if (activeMode === 'auto') {
    body = (
      <View style={{ alignItems: 'center', paddingVertical: 28 }}>
        <ActivityIndicator color={C.red} />
        <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted, marginTop: 10 }}>
          Printing on {saved?.name || 'printer'}…
        </Text>
      </View>
    );
  } else if (state === 'loading') {
    body = (
      <View style={{ alignItems: 'center', paddingVertical: 28 }}>
        <ActivityIndicator color={C.red} />
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted, marginTop: 8 }}>Looking for printers…</Text>
      </View>
    );
  } else if (state === 'unsupported') {
    body = message('Bluetooth printing needs the new app', 'Install the latest Craving Point POS app to print straight to a Bluetooth printer.');
  } else if (state === 'no-permission') {
    body = message('Allow Nearby devices', 'The app needs the Nearby devices (Bluetooth) permission to see your printer.', {
      label: 'Allow',
      onPress: async () => {
        // asked again; if Android no longer shows the prompt ("don't ask again"), open the app's settings
        if (await ensureBtPermission()) load();
        else Linking.openSettings();
      },
    });
  } else if (state === 'off') {
    body = message('Bluetooth is off', 'Turn on Bluetooth, then come back here.', { label: 'Turn on Bluetooth', onPress: openBluetoothSettings });
  } else if (!printers.length) {
    body = message('No printer set up', 'Connect your printer once in Settings → Printer. After that, bills print straight away.', { label: 'Open printer settings', onPress: openSettings });
  } else {
    body = (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Text style={{ flex: 1, fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.8, color: C.muted }}>PRINTER</Text>
          <TouchableOpacity onPress={load} hitSlop={8}>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12.5, color: C.red }}>Refresh</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ maxHeight: 260, marginBottom: 12 }}>
          {printers.map((p) => {
            const on = p.address === selected;
            return (
              <TouchableOpacity
                key={p.address}
                activeOpacity={0.85}
                onPress={() => setSelected(p.address)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: on ? C.red : C.border, backgroundColor: on ? C.redSoft : 'transparent', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 8, opacity: p.isPrinter || on ? 1 : 0.7 }}
              >
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? C.red : C.muted, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.red }} /> : null}
                </View>
                <Text style={{ fontSize: 20 }}>{p.isPrinter ? '🖨️' : '📶'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: C.ink }} numberOfLines={1}>{p.name}</Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: C.muted }}>
                    {p.address}
                    {saved?.address === p.address ? '  ·  default' : ''}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: C.muted, marginBottom: 12 }}>
          This printer will be used for every bill from now on.
        </Text>
      </>
    );
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={preview ? 'Test bill' : order ? `Print bill #${orderNoOf(order)}` : 'Print bill'}>
      {body}
      {activeMode === 'pick' ? <PrimaryButton label="Other printer or PDF" onPress={() => void printSystem()} /> : null}
      {activeMode === 'pick' && error ? <Text style={{ fontFamily: Fonts.medium, fontSize: 12.5, color: C.red, marginBottom: 10 }}>{error}</Text> : null}
      {activeMode === 'pick' && state === 'ready' && printers.length ? (
        <PrimaryButton label={busy ? 'Printing…' : chosen ? `Print on ${chosen.name}` : 'Choose a printer'} onPress={print} disabled={busy || !chosen} style={{ marginBottom: 8 }} />
      ) : null}
    </Sheet>
  );
}
