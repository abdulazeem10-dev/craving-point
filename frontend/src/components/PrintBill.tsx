import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { messageOf } from '../api/client';
import { hasBluetooth, printBillOn } from '../print/bluetooth';
import { printHtml } from '../print/printHtml';
import { usePrinterStore } from '../print/printerStore';
import type { Order } from '../store/orderStore';
import { useSettingsStore } from '../store/settingsStore';
import { showToast } from '../store/toastStore';
import { colors } from '../theme';
import { AppButton } from './AppButton';
import { PopCard } from './PopCard';
import { receiptHtml } from './Receipt';
import { Txt } from './Txt';

/**
 * Prints a bill. With a Bluetooth printer set up it goes straight there; otherwise (and in the browser) the print
 * dialog opens. Draw `sheet` in the screen: it says what happens on the Bluetooth printer.
 */
export function usePrintBill() {
  const [bill, setBill] = useState<Order | null>(null);
  const print = useCallback((order: Order) => {
    if (hasBluetooth) setBill(order);
    else void printWithDialog(order);
  }, []);
  return { print, sheet: bill ? <PrintSheet order={bill} onClose={() => setBill(null)} /> : null };
}

async function printWithDialog(order: Order) {
  try {
    await printHtml(receiptHtml(order, usePrinterStore.getState().paper));
  } catch (e) {
    showToast(messageOf(e, 'Could not open the print dialog.'));
  }
}

function PrintSheet({ order, onClose }: { order: Order; onClose: () => void }) {
  const printer = usePrinterStore((s) => s.printer);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const done = useRef(onClose);
  useEffect(() => {
    done.current = onClose;
  });

  useEffect(() => {
    if (!printer) return;
    let current = true;
    const { paper } = usePrinterStore.getState();
    printBillOn(printer.address, order, useSettingsStore.getState().restaurant, paper).then(
      () => {
        if (!current) return;
        showToast(`Printed on ${printer.name}`);
        done.current();
      },
      (e) => current && setError(messageOf(e, `Could not print on ${printer.name}.`)),
    );
    return () => {
      current = false;
    };
  }, [printer, order, attempt]);

  const printing = printer != null && error == null;
  return (
    <PopCard modal quick onDismiss={onClose} maxWidth={380}>
      {(close) => (
        <View style={{ padding: 20, gap: 12 }}>
          <Txt size={18} weight="semibold">
            Print bill #{order.no}
          </Txt>
          {printing ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <ActivityIndicator color={colors.red} />
              <Txt size={14}>Printing on {printer.name}…</Txt>
            </View>
          ) : (
            <Txt size={14} color={error ? colors.red : colors.muted}>
              {error ?? 'No Bluetooth printer is set up yet. Choose it once and every bill prints straight away.'}
            </Txt>
          )}
          {error ? (
            <AppButton
              label="Try again"
              onPress={() => {
                setError(null);
                setAttempt((n) => n + 1);
              }}
            />
          ) : null}
          {printing ? null : (
            <>
              <AppButton
                label="Set up Bluetooth printer"
                variant={error ? 'outline' : 'solid'}
                onPress={() =>
                  close(() => {
                    onClose();
                    router.push('/manage/printer');
                  })
                }
              />
              <AppButton
                label="Other printer or PDF"
                variant="outline"
                onPress={() =>
                  close(() => {
                    onClose();
                    void printWithDialog(order);
                  })
                }
              />
            </>
          )}
          <AppButton label="Close" variant="light" onPress={() => close(onClose)} height={48} fontSize={15} />
        </View>
      )}
    </PopCard>
  );
}
