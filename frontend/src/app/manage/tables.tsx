import { useState } from 'react';
import { View } from 'react-native';

import { withManagementLock } from '../../components/ManagementLock';
import { ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { QtyStepper } from '../../components/QtyStepper';
import { Txt } from '../../components/Txt';
import { AREAS, MAX_TABLES_PER_AREA, areaIn, type Area, type TableSetup } from '../../data/tables';
import { busyTables, useOrderStore } from '../../store/orderStore';
import { useSettingsStore } from '../../store/settingsStore';
import { colors } from '../../theme';

const rangeText = (from: number, count: number) =>
  count === 0 ? 'None' : count === 1 ? `Table ${from}` : `Tables ${from} to ${from + count - 1}`;

/** Admin → Tables: how many tables each room has. */
function TablesScreen() {
  const setup = useSettingsStore((s) => s.tables);
  const acCharge = useSettingsStore((s) => s.acCharge);
  const setTables = useSettingsStore((s) => s.setTables);
  const orders = useOrderStore((s) => s.orders);
  const [error, setError] = useState<string | null>(null);

  const change = (area: Area, by: number) => {
    const next: TableSetup = { ...setup, [area]: setup[area] + by };
    if (next.nonac + next.ac === 0) {
      setError('Keep at least one table.');
      return;
    }
    // A table with an open order must stay, and stay in its room: the room decides its prices.
    const stuck = [...busyTables(orders)].filter((t) => areaIn(setup, t) !== areaIn(next, t)).sort((a, b) => a - b);
    if (stuck.length) {
      setError(
        `${stuck.length === 1 ? 'Table' : 'Tables'} ${stuck.join(', ')} would change or go away, but still ${
          stuck.length === 1 ? 'has' : 'have'
        } an open order. Check it out first.`,
      );
      return;
    }
    setError(null);
    setTables(next, acCharge);
  };

  return (
    <ManageScreen title="Tables" subtitle="Admin · Non-AC and AC" fallback="/manage/settings" maxWidth={540}>
      <Panel title="Tables" note="AC tables are numbered after the Non-AC ones. Changes save at once.">
        {AREAS.map((a) => (
          <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="semibold">
                {a.label}
              </Txt>
              <Txt size={13} color={colors.muted} tabular>
                {rangeText(a.id === 'nonac' ? 1 : setup.nonac + 1, setup[a.id])}
              </Txt>
            </View>
            <QtyStepper
              value={setup[a.id]}
              max={MAX_TABLES_PER_AREA}
              size={46}
              label={`${a.label} tables`}
              onDecrement={() => change(a.id, -1)}
              onIncrement={() => change(a.id, 1)}
            />
          </View>
        ))}
        {error ? <Notice bad text={error} /> : null}
      </Panel>
    </ManageScreen>
  );
}

export default withManagementLock(TablesScreen);
