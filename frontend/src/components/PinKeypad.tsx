import { useEffect, useRef, useState, type ElementRef } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { colors, themedStyles } from '../theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

export function PinKeypad({ title, busy, onComplete, onBack }: {
  title: string; busy: boolean; onComplete: (pin: string) => void; onBack?: () => void;
}) {
  const [digits, setDigits] = useState('');
  const [keyboard, setKeyboard] = useState(true);
  const value = useRef('');
  const input = useRef<ElementRef<typeof TextInput>>(null);
  useEffect(() => {
    if (keyboard) input.current?.focus();
  }, [keyboard]);
  const update = (text: string) => {
    if (busy) return;
    const next = text.replace(/\D/g, '').slice(0, 6);
    value.current = next;
    setDigits(next);
  };
  const submit = () => {
    if (busy || ![4, 6].includes(value.current.length)) return;
    const entered = value.current;
    value.current = ''; setDigits('');
    onComplete(entered);
  };
  const press = (key: string) => {
    if (busy) return;
    update(key === 'delete' ? value.current.slice(0, -1) : value.current + key);
    input.current?.focus();
  };
  return <View style={styles.body}>
    <Icon name="lock" size={30} color={colors.red} />
    <Txt size={24} weight="bold">{title}</Txt>
    <Txt size={14} color={colors.muted}>Enter your 4 or 6 digit PIN</Txt>
    <TextInput ref={input} value={digits} onChangeText={update} autoFocus editable={!busy}
      onSubmitEditing={submit} returnKeyType="done" accessibilityLabel="Enter management PIN" secureTextEntry placeholder="PIN" placeholderTextColor={colors.muted} keyboardType="number-pad"
      showSoftInputOnFocus={keyboard} inputMode={keyboard ? 'numeric' : 'none'} autoComplete="off" style={keyboard ? styles.visibleInput : styles.input} />
    {!keyboard ? <View style={styles.dots} accessibilityLabel={digits.length + ' of 6 digits entered'}>
      {Array.from({ length: 6 }, (_, i) => <View key={i} style={[styles.dot, i < digits.length && styles.filled]} />)}
    </View> : null}
    {busy ? <ActivityIndicator color={colors.red} /> : null}
    <View style={styles.grid}>
      {['1','2','3','4','5','6','7','8','9','','0','delete'].map(key =>
        key ? <Pressable key={key} accessibilityRole="button" accessibilityLabel={key === 'delete' ? 'Delete digit' : key}
          disabled={busy} onPress={() => press(key)} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
          <View style={styles.circle}>{key === 'delete' ? <Icon name="back" size={22} /> : <Txt size={25} weight="medium">{key}</Txt>}</View>
        </Pressable> : <View key="empty" style={styles.key} />)}
    </View>
    <Pressable accessibilityRole="button" disabled={busy || ![4, 6].includes(digits.length)} onPress={submit} style={styles.back}>
      <Txt size={16} color={colors.red} weight="semibold">Continue</Txt>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={() => { input.current?.blur(); setKeyboard(v => !v); }} style={styles.back}>
      <Txt size={14} color={colors.red} weight="semibold">{keyboard ? 'Show keypad' : 'Use device keyboard'}</Txt>
    </Pressable>
    {onBack ? <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
      <Txt size={14} color={colors.red} weight="semibold">Back</Txt>
    </Pressable> : null}
  </View>;
}
const styles = themedStyles(() => ({
  body: { width: '100%', maxWidth: 320, alignSelf: 'center', alignItems: 'center', gap: 16, paddingVertical: 16 },
  input: { position: 'absolute', width: 1, height: 1, opacity: 0, padding: 0 },
  visibleInput: { width: 180, height: 44, color: colors.ink, borderWidth: 1, borderColor: colors.line, borderRadius: 10, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 14 },
  dot: { width: 13, height: 13, borderRadius: 7, borderWidth: 1.5, borderColor: colors.muted },
  filled: { backgroundColor: colors.red, borderColor: colors.red },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: '100%', rowGap: 8 },
  key: { width: '33.333%', alignItems: 'center', justifyContent: 'center', minHeight: 60 },
  circle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.trackSoft, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.redTint, borderRadius: 36 },
  back: { padding: 10 },
}));
