import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useNow } from '../../hooks/useNow';
import { addDays, parseDMY, startOfDay, startOfMonth, toDMY, type DayRange } from '../../utils/dates';
import { formatDate } from '../../utils/format';
import { Chip, ChipRow, Panel } from './ManageScreen';
import { TextField } from './TextField';

type Preset = 'today' | 'yesterday' | 'week' | 'month' | 'custom';

const PRESETS: { key: Preset; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'week', label: 'Last 7 days' },
  { key: 'month', label: 'This month' },
  { key: 'custom', label: 'Choose dates' },
];

function presetRange(preset: Exclude<Preset, 'custom'>, today: number): DayRange {
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday':
      return { from: addDays(today, -1), to: addDays(today, -1) };
    case 'week':
      return { from: addDays(today, -6), to: today };
    case 'month':
      return { from: startOfMonth(today), to: today };
  }
}

/** The chosen days. Presets follow the clock, so "Today" rolls over at midnight. */
export function usePeriod() {
  const today = startOfDay(useNow());
  const [preset, setPreset] = useState<Preset>('today');
  const [custom, setCustom] = useState<DayRange>({ from: today, to: today });
  const range = preset === 'custom' ? custom : presetRange(preset, today);

  let label = `${formatDate(range.from)} to ${formatDate(range.to)}`;
  if (range.from === range.to) label = range.from === today ? `Today, ${formatDate(today)}` : formatDate(range.from);

  const pick = (next: Preset) => {
    // Choosing dates starts from the days already on screen.
    if (next === 'custom') setCustom(range);
    setPreset(next);
  };
  return { range, label, preset, pick, setCustom };
}

export function PeriodPicker({ period }: { period: ReturnType<typeof usePeriod> }) {
  const { preset, pick, range, setCustom } = period;
  return (
    <>
      <ChipRow label="Period">
        {PRESETS.map((p) => (
          <Chip key={p.key} label={p.label} selected={preset === p.key} onPress={() => pick(p.key)} />
        ))}
      </ChipRow>
      {preset === 'custom' ? <CustomDates start={range} onChange={setCustom} /> : null}
    </>
  );
}

/** From and To, typed as 17/12/2026. The page updates as soon as both are right. */
function CustomDates({ start, onChange }: { start: DayRange; onChange: (r: DayRange) => void }) {
  const [from, setFrom] = useState(() => toDMY(start.from));
  const [to, setTo] = useState(() => toDMY(start.to));

  const change = (nextFrom: string, nextTo: string) => {
    setFrom(nextFrom);
    setTo(nextTo);
    const a = parseDMY(nextFrom);
    const b = parseDMY(nextTo);
    if (a != null && b != null && a <= b) onChange({ from: a, to: b });
  };

  const a = parseDMY(from);
  const b = parseDMY(to);
  const wrong = 'Type it like 17/12/2026.';
  return (
    <Panel>
      <View style={styles.row}>
        <TextField
          label="From"
          value={from}
          onChangeText={(t) => change(t, to)}
          placeholder="DD/MM/YYYY"
          maxLength={10}
          error={a == null ? wrong : null}
          style={styles.flex}
        />
        <TextField
          label="To"
          value={to}
          onChangeText={(t) => change(from, t)}
          placeholder="DD/MM/YYYY"
          maxLength={10}
          error={b == null ? wrong : a != null && b < a ? 'This is before the From date.' : null}
          style={styles.flex}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
});
