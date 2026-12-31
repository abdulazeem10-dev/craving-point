import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { messageOf } from '../api/client';
import { billOrder, billShop } from '../print/billData';
import { billHtml, layoutBill, type BillFormat, type BillOrder, type BillShop } from '../print/billFormat';
import { hasBluetooth, printBillLayoutOn } from '../print/bluetooth';
import { printHtml } from '../print/printHtml';
import { usePrinterStore } from '../print/printerStore';
import type { Order } from '../store/orderStore';
import { useSettingsStore } from '../store/settingsStore';
import { showToast } from '../store/toastStore';
import { colors } from '../theme';
import { AppButton } from './AppButton';
import { PopCard } from './PopCard';
import { Txt } from './Txt';

/** `copies`: 2 for a delivery with Admin → Delivery copy on. */
type BillRequest = { order: BillOrder; shop: BillShop; format: BillFormat; copies: number };

/**
 * Prints a bill. With a Bluetooth printer set up it goes straight there; otherwise (and in the browser) the print
 * dialog opens. Draw `sheet` in the screen: it says what happens on the Bluetooth printer.
 * Nothing prints while Admin → Printing is off.
 */
export function usePrintBill() {
  const [bill, setBill] = useState<BillRequest | null>(null);
  const send = useCallback((request: BillRequest) => {
    if (!useSettingsStore.getState().printing.enabled) {
      showToast('Printing is off. Turn it on in Admin → Printing.');
      return;
    }
    if (hasBluetooth) setBill(request);
    else void printWithDialog(request);
  }, []);
  const printPreview = useCallback(
    (order: BillOrder, shop: BillShop, format: BillFormat) => send({ order, shop, format, copies: 1 }),
    [send],
  );
  const print = useCallback((order: Order) => {
    const settings = useSettingsStore.getState();
    const copies = order.type === 'delivery' && settings.printing.deliveryCopy ? 2 : 1;
    send({ order: billOrder(order), shop: billShop(settings.restaurant), format: settings.billFormat, copies });
  }, [send]);
  return { print, printPreview, sheet: bill ? <PrintSheet request={bill} onClose={() => setBill(null)} /> : null };
}

async function printWithDialog({ order, shop, format, copies }: BillRequest) {
  try {
    const { paper } = usePrinterStore.getState();
    await printHtml(billHtml(layoutBill(order, shop, format, paper), paper, copies));
  } catch (e) {
    showToast(messageOf(e, 'Could not open the print dialog.'));
  }
}

function PrintSheet({ request, onClose }: { request: BillRequest; onClose: () => void }) {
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
    const layout = layoutBill(request.order, request.shop, request.format, paper);
    (async () => {
      for (let copy = 0; copy < request.copies; copy++) {
        await printBillLayoutOn(printer.address, layout, paper, printer.transport);
      }
    })().then(
      () => {
        if (!current) return;
        showToast(request.copies > 1 ? `Printed ${request.copies} copies on ${printer.name}` : `Printed on ${printer.name}`);
        done.current();
      },
      (e) => current && setError(messageOf(e, `Could not print on ${printer.name}.`)),
    );
    return () => {
      current = false;
    };
  }, [printer, request, attempt]);

  const printing = printer != null && error == null;
  return (
    <PopCard modal quick onDismiss={onClose} maxWidth={380}>
      {(close) => (
        <View style={{ padding: 20, gap: 12 }}>
          <Txt size={18} weight="semibold">
            Print bill #{request.order.no}{request.copies > 1 ? ` · ${request.copies} copies` : ''}
          </Txt>
          {printing ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <ActivityIndicator color={colors.red} />
              <Txt size={14}>Printing on {printer.name}…</Txt>
            </View>
          ) : (
            <Txt size={14} color={error ? colors.red : colors.muted}>
              {error ?? 'No printer is set up yet. Choose one and every bill prints straight away.'}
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
                label="Set up printer"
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
                    void printWithDialog(request);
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
