import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Roll width in millimetres. */
export type Paper = 58 | 80;

export interface SavedPrinter {
  name: string;
  address: string;
  transport?: 'bluetooth' | 'wifi';
}

interface PrinterState {
  /** The Bluetooth printer every bill goes to. Android app only. */
  printer: SavedPrinter | null;
  /** Where kitchen tickets go. Empty: the bill printer. */
  kitchenPrinter: SavedPrinter | null;
  paper: Paper;
  setPrinter: (printer: SavedPrinter | null) => void;
  setKitchenPrinter: (printer: SavedPrinter | null) => void;
  setPaper: (paper: Paper) => void;
}

/** Each device has its own printers, so this is not part of the restaurant's shared data. */
export const usePrinterStore = create<PrinterState>()(
  persist(
    (set) => ({
      printer: null,
      kitchenPrinter: null,
      paper: 58,
      setPrinter: (printer) => set({ printer }),
      setKitchenPrinter: (kitchenPrinter) => set({ kitchenPrinter }),
      setPaper: (paper) => set({ paper }),
    }),
    {
      name: 'alfarooq-pos/printer',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ printer: s.printer, kitchenPrinter: s.kitchenPrinter, paper: s.paper }),
    },
  ),
);

/** The printer kitchen tickets go to on this device: its own, or else the bill printer. */
export const kitchenTarget = (s: Pick<PrinterState, 'printer' | 'kitchenPrinter'>) => s.kitchenPrinter ?? s.printer;
