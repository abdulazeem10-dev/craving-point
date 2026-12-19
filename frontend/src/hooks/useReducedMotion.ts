import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

/*
 * The device's "Remove animations / Reduce motion" setting, read once at startup and
 * kept up to date, so a sheet opening later already knows the answer.
 */
let reduced = false;
const listeners = new Set<() => void>();

function set(value: boolean) {
  if (value === reduced) return;
  reduced = value;
  listeners.forEach((l) => l());
}

AccessibilityInfo.isReduceMotionEnabled()
  .then(set)
  .catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', set);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const read = () => reduced;

/**
 * True when the user asked for less motion. Reduced motion means gentler, not none:
 * keep fades, drop movement (slides, scaling).
 */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, read, read);
}
