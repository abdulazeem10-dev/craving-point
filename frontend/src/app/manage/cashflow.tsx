import { withManagementLock } from '../../components/ManagementLock';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { EmptyText, KeyRow, ManageScreen, Panel } from '../../components/manage/ManageScreen';
import { PeriodPicker, usePeriod } from '../../components/manage/PeriodPicker';
import { TextField } from '../../components/manage/TextField';
import { ConfirmDialog } from '../../components/PopCard';
import { Segmented } from '../../components/Segmented';
import { Txt } from '../../components/Txt';
import { CASH_KIND_LABEL, useCashStore, type CashEntry, type CashKind } from '../../store/cashStore';
import { useReport } from '../../hooks/useReport';
import { colors, themedStyles } from '../../theme';
import { inRange } from '../../utils/dates';
import { formatDate, formatRupees, formatTime, plural } from '../../utils/format';

const KINDS: CashKind[] = ['in', 'out', 'expense'];
const NOTE_HINT: Record<CashKind, string> = {
  in: 'Opening cash',
  out: 'Bank deposit',
  expense: 'Vegetables, gas, salary…',
};

/** Money received from orders, plus money added, taken out or spent, for any days. */
function CashFlowScreen() {
  const entries = useCashStore((s) => s.entries);
  const removeEntry = useCashStore((s) => s.removeEntry);
  const period = usePeriod();
  const { from, to } = period.range;
  const [deleting, setDeleting] = useState<CashEntry | null>(null);

  const sales = useReport(from, to);
  const list = useMemo(
    () => entries.filter((e) => inRange(e.at, { from, to })).sort((a, b) => b.at - a.at),
    [entries, from, to],
  );
  const sumOf = (kind: CashKind) => list.reduce((s, e) => s + (e.kind === kind ? e.amount : 0), 0);
  const [moneyIn, moneyOut, spent] = KINDS.map(sumOf);
  const received = sales.paid.amount;
  const balance = received + moneyIn - moneyOut - spent;
  const spentCash = list.reduce((s, e) => s + (e.kind === 'expense' && e.method === 'Cash' ? e.amount : 0), 0);
  const drawer = sales.received.cash + moneyIn - moneyOut - spentCash;

  return (
    <ManageScreen title="Cash flow" subtitle={period.label}>
      <PeriodPicker period={period} />

      <Panel title="Summary">
        <View>
          <KeyRow
            first
            label="Received from orders"
            detail={`Cash ${formatRupees(sales.received.cash)} · UPI ${formatRupees(sales.received.upi)}${
              sales.received.other > 0 ? ` · Other ${formatRupees(sales.received.other)}` : ''
            }`}
            value={formatRupees(received)}
          />
          <KeyRow label="Money in" value={`+ ${formatRupees(moneyIn)}`} />
          <KeyRow label="Money out" value={`− ${formatRupees(moneyOut)}`} />
          <KeyRow label="Expenses" value={`− ${formatRupees(spent)}`} />
          <KeyRow strong label="Balance" value={formatRupees(balance)} color={balance < 0 ? colors.red : colors.paid} />
          <KeyRow
            label="Cash in the drawer"
            detail="Cash received and put in, less cash taken out and spent"
            value={formatRupees(drawer)}
            color={drawer < 0 ? colors.red : colors.ink}
          />
        </View>
        {sales.unpaid.amount > 0 ? (
          <Txt size={13} color={colors.muted}>
            {formatRupees(sales.unpaid.amount)} from {plural(sales.unpaid.orders, 'order')} is not paid yet, so it is not
            counted here.
          </Txt>
        ) : null}
      </Panel>

      <AddEntry />

      <Panel title="Entries">
        {list.length === 0 ? <EmptyText>No money added, taken out or spent on these days.</EmptyText> : null}
        <View>
          {list.map((e, i) => (
            <View key={e.id} style={[styles.entry, i > 0 && styles.divider]}>
              <View style={styles.flex}>
                <Txt size={14} weight="semibold">
                  {e.note}
                </Txt>
                <Txt size={12} color={colors.muted} tabular>
                  {CASH_KIND_LABEL[e.kind]}
                  {e.kind === 'expense' ? ` (${e.method})` : ''} · {from !== to ? `${formatDate(e.at)} · ` : ''}
                  {formatTime(e.at)}
                </Txt>
              </View>
              <Txt size={15} weight="semibold" color={e.kind === 'in' ? colors.paid : colors.red} tabular>
                {e.kind === 'in' ? '+' : '−'} {formatRupees(e.amount)}
              </Txt>
              <Pressable
                onPress={() => setDeleting(e)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${e.note}, ${formatRupees(e.amount)}`}
                style={({ pressed }) => [styles.delete, pressed && { backgroundColor: colors.redTint }]}
              >
                <Icon name="trash" size={20} color={colors.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      </Panel>

      {deleting ? (
        <ConfirmDialog
          title="Delete this entry?"
          message={`${CASH_KIND_LABEL[deleting.kind]}: ${deleting.note}, ${formatRupees(deleting.amount)}. The balance changes with it.`}
          confirmLabel="Delete entry"
          cancelLabel="Keep entry"
          onConfirm={() => {
            removeEntry(deleting);
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </ManageScreen>
  );
}

function AddEntry() {
  const addEntry = useCashStore((s) => s.addEntry);
  const [kind, setKind] = useState<CashKind>('expense');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [method, setMethod] = useState<'Cash' | 'UPI'>('Cash');
  const [tried, setTried] = useState(false);

  const value = Number(amount);
  const amountError = value > 0 ? null : 'Enter an amount.';
  const noteError = note.trim() ? null : 'Say what it was for.';

  const save = () => {
    if (amountError || noteError) {
      setTried(true);
      return;
    }
    Keyboard.dismiss();
    addEntry({ kind, amount: value, note: note.trim(), method: kind === 'expense' ? method : 'Cash' });
    setAmount('');
    setNote('');
    setTried(false);
  };

  return (
    <Panel title="Add an entry" note="Saved with today's date and time.">
      <Segmented
        options={KINDS.map((k) => ({ key: k, label: CASH_KIND_LABEL[k] }))}
        value={kind}
        onChange={setKind}
        fontSize={14}
        accessibilityLabel="Kind of entry"
      />
      <TextField
        label="Amount"
        prefix="₹"
        value={amount}
        onChangeText={(t) => setAmount(t.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={8}
        placeholder="0"
        error={tried ? amountError : null}
      />
      {kind === 'expense' ? (
        <Segmented
          options={[
            { key: 'Cash', label: 'Cash' },
            { key: 'UPI', label: 'UPI' },
          ]}
          value={method}
          onChange={setMethod}
          fontSize={14}
          accessibilityLabel="Paid with"
        />
      ) : null}
      <TextField
        label="What for"
        value={note}
        onChangeText={setNote}
        maxLength={80}
        placeholder={NOTE_HINT[kind]}
        error={tried ? noteError : null}
        onSubmitEditing={save}
      />
      <AppButton label={`Save ${CASH_KIND_LABEL[kind].toLowerCase()}`} onPress={save} />
    </Panel>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  delete: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default withManagementLock(CashFlowScreen);
