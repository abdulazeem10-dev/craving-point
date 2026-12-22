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
  paper: Paper;
  setPrinter: (printer: SavedPrinter | null) => void;
  setPaper: (paper: Paper) => void;
}

/** Each device has its own printer, so this is not part of the restaurant's shared data. */
export const usePrinterStore = create<PrinterState>()(
  persist(
    (set) => ({
      printer: null,
      paper: 58,
      setPrinter: (printer) => set({ printer }),
      setPaper: (paper) => set({ paper }),
    }),
    {
      name: 'alfarooq-pos/printer',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ printer: s.printer, paper: s.paper }),
    },
  ),
);
