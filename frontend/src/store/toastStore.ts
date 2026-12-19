import { create } from 'zustand';

interface ToastState {
  text: string | null;
  /** Goes up with every message, so the same words twice still show twice. */
  id: number;
}

export const useToastStore = create<ToastState>()(() => ({ text: null, id: 0 }));

let timer: ReturnType<typeof setTimeout> | undefined;

/** Short message over any screen, gone after a moment. */
export function showToast(text: string) {
  clearTimeout(timer);
  useToastStore.setState((s) => ({ text, id: s.id + 1 }));
  timer = setTimeout(() => useToastStore.setState({ text: null }), 2800);
}
