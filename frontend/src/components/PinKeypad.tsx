import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { colors, themedStyles } from '../theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

export function PinKeypad({ title, busy, onComplete, onBack }: {
  title: string; busy: boolean; onComplete: (pin: string) => void; onBack?: () => void;
}) {
  const [digits, setDigits] = useState('');
  const press = (key: string) => {
    if (busy) return;
    if (key === 'delete') { setDigits(v => v.slice(0, -1)); return; }
    const next = digits + key;
    if (next.length === 6) { setDigits(''); onComplete(next); }
    else setDigits(next);
  };
  return <View style={styles.body}>
    <Icon name="lock" size={30} color={colors.red} />
    <Txt size={24} weight="bold">{title}</Txt>
    <Txt size={14} color={colors.muted}>Enter your six-digit PIN</Txt>
    <View style={styles.dots} accessibilityLabel={digits.length + ' of 6 digits entered'}>
      {Array.from({ length: 6 }, (_, i) => <View key={i} style={[styles.dot, i < digits.length && styles.filled]} />)}
    </View>
    {busy ? <ActivityIndicator color={colors.red} /> : null}
    <View style={styles.grid}>
      {['1','2','3','4','5','6','7','8','9','','0','delete'].map(key =>
        key ? <Pressable key={key} accessibilityRole="button" accessibilityLabel={key === 'delete' ? 'Delete digit' : key}
          disabled={busy} onPress={() => press(key)} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
          <View style={styles.circle}>{key === 'delete' ? <Icon name="back" size={22} /> : <Txt size={25} weight="medium">{key}</Txt>}</View>
        </Pressable> : <View key="empty" style={styles.key} />)}
    </View>
    {onBack ? <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
      <Txt size={14} color={colors.red} weight="semibold">Back</Txt>
    </Pressable> : null}
  </View>;
}
const styles = themedStyles(() => ({
  body: { width: '100%', maxWidth: 320, alignSelf: 'center', alignItems: 'center', gap: 16, paddingVertical: 16 },
  dots: { flexDirection: 'row', gap: 14 },
  dot: { width: 13, height: 13, borderRadius: 7, borderWidth: 1.5, borderColor: colors.muted },
  filled: { backgroundColor: colors.red, borderColor: colors.red },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: '100%', rowGap: 8 },
  key: { width: '33.333%', alignItems: 'center', justifyContent: 'center', minHeight: 60 },
  circle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.trackSoft, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.redTint, borderRadius: 36 },
  back: { padding: 10 },
}));
