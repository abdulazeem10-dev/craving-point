import { View } from 'react-native';

import { lineTotal, type CartLine } from '../store/orderStore';
import { colors, themedStyles } from '../theme';
import { formatRupees } from '../utils/format';
import { FoodMark } from './FoodMark';
import { QtyStepper } from './QtyStepper';
import { Txt } from './Txt';

/** "Chicken · Gravy · Full" */
const detailsOf = (l: CartLine) => [l.variantLabel, l.styleLabel, l.sizeLabel, ...(l.addOns ?? []).map((x) => x.name)].filter(Boolean).join(' · ');

/** One dish with − qty + and its line total. At qty 1 the − becomes a bin. */
export function OrderLineRow({
  line,
  first,
  big,
  onDec,
  onInc,
}: {
  line: CartLine;
  first: boolean;
  big: boolean;
  onDec: () => void;
  onInc: () => void;
}) {
  const details = detailsOf(line);
  return (
    <View style={[styles.line, !first && styles.divider]}>
      <View style={styles.text}>
        <View style={styles.name}>
          {line.variant !== 'regular' ? <FoodMark variant={line.variant} size={14} /> : null}
          <Txt size={big ? 17 : 15} weight="semibold" style={{ flexShrink: 1 }}>
            {line.name}
          </Txt>
        </View>
        {details ? (
          <Txt size={13} color={colors.muted}>
            {details}
          </Txt>
        ) : null}
        <Txt size={12} color={colors.faint} tabular>
          {formatRupees(line.unitPrice)} each
        </Txt>
      </View>
      <QtyStepper value={line.qty} onDecrement={onDec} onIncrement={onInc} trashAtOne size={big ? 44 : 36} label={line.name} />
      <Txt size={big ? 17 : 15} weight="semibold" tabular style={[styles.total, { minWidth: big ? 80 : 62 }]}>
        {formatRupees(lineTotal(line))}
      </Txt>
    </View>
  );
}

/** Read-only dish row for pop-ups: "Ch. Fried Rice · Half   2 × ₹110   ₹220". */
export function OrderLineSummary({ line, first }: { line: CartLine; first: boolean }) {
  const details = detailsOf(line);
  return (
    <View style={[styles.summary, !first && styles.divider]}>
      <View style={styles.text}>
        <View style={styles.name}>
          {line.variant !== 'regular' ? <FoodMark variant={line.variant} size={13} /> : null}
          <Txt size={15} weight="medium" style={{ flexShrink: 1 }}>
            {line.name}
          </Txt>
        </View>
        <Txt size={12} color={colors.muted} tabular>
          {details ? `${details} · ` : ''}
          {line.qty} × {formatRupees(line.unitPrice)}
        </Txt>
      </View>
      <Txt size={15} weight="semibold" tabular>
        {formatRupees(lineTotal(line))}
      </Txt>
    </View>
  );
}

const styles = themedStyles(() => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.track,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  total: {
    textAlign: 'right',
  },
}));
