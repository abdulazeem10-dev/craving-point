import { useNow } from '../hooks/useNow';
import { formatDate, formatTime } from '../utils/format';
import { colors } from '../theme';
import { Txt } from './Txt';

export function ClockLine() {
  const now = useNow();
  return <Txt size={12} color={colors.muted} tabular>{formatDate(now)} · {formatTime(now)}</Txt>;
}
