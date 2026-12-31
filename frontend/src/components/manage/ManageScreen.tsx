import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '../../hooks/useLayout';
import { colors, radius, shadow, themedStyles } from '../../theme';
import { ScreenHeader } from '../ScreenHeader';
import { Txt } from '../Txt';

type Fallback = '/' | '/manage/menu' | '/manage/settings' | '/platform/organizations';

/** Back, or to `fallback` when the page was opened directly (a reload on the website). */
export const goBack = (fallback: Fallback = '/') => (router.canGoBack() ? router.back() : router.replace(fallback));

interface Props {
  title: string;
  subtitle?: string;
  fallback?: Fallback;
  maxWidth?: number;
  footer?: ReactNode;
  children: ReactNode;
}

/** Frame of the pages behind the Home menu button: header, then a scrolling column of panels. */
export function ManageScreen({ title, subtitle, fallback, maxWidth, footer, children }: Props) {
  const insets = useSafeAreaInsets();
  const { gutter, maxContent } = useLayout();
  return (
    <View style={styles.screen}>
      <ScreenHeader title={title} subtitle={subtitle} onBack={() => goBack(fallback)} />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: gutter, maxWidth: maxWidth ?? maxContent, paddingBottom: footer ? 18 : insets.bottom + 32 },
          ]}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View style={{ backgroundColor: colors.surface, borderTopColor: colors.dash, borderTopWidth: 1 }}>
            <View style={{ width: '100%', maxWidth: maxWidth ?? maxContent, alignSelf: 'center', paddingHorizontal: gutter, paddingTop: 12, paddingBottom: Math.max(12, insets.bottom) }}>
              {footer}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** White card, usually with a heading. */
export function Panel({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  return (
    <View style={styles.panel}>
      {title ? (
        <View>
          <Txt size={16} weight="semibold" accessibilityRole="header">
            {title}
          </Txt>
          {note ? (
            <Txt size={13} color={colors.muted}>
              {note}
            </Txt>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Label on the left, amount on the right, with a hairline above all but the first. */
export function KeyRow({
  label,
  detail,
  value,
  first,
  strong,
  color = colors.ink,
}: {
  label: string;
  detail?: string;
  value: string;
  first?: boolean;
  strong?: boolean;
  color?: string;
}) {
  return (
    <View style={[styles.keyRow, !first && styles.divider]}>
      <View style={styles.flex}>
        <Txt size={14} weight={strong ? 'semibold' : 'medium'}>
          {label}
        </Txt>
        {detail ? (
          <Txt size={12} color={colors.muted} tabular>
            {detail}
          </Txt>
        ) : null}
      </View>
      <Txt size={strong ? 17 : 15} weight={strong ? 'bold' : 'semibold'} color={color} tabular>
        {value}
      </Txt>
    </View>
  );
}

/** Small number card. Two or three share a TileRow. */
export function StatTile({ label, value, color = colors.ink }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.tile}>
      <Txt size={12} color={colors.muted} numberOfLines={1}>
        {label}
      </Txt>
      <Txt size={18} weight="bold" color={color} tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </View>
  );
}

export function TileRow({ children }: { children: ReactNode }) {
  return <View style={styles.tileRow}>{children}</View>;
}

/** Filter button: red when chosen. */
export function Chip({
  label,
  selected,
  onPress,
  role = 'radio',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  role?: 'radio' | 'checkbox';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipOn,
        pressed && { backgroundColor: selected ? colors.redPressed : colors.redTint },
      ]}
    >
      <Txt size={14} weight={selected ? 'semibold' : 'medium'} color={selected ? '#FFFFFF' : colors.ink}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** One line of chips that scrolls sideways, out to the screen edge. */
export function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  const { gutter } = useLayout();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ marginHorizontal: -gutter, flexGrow: 0 }}
      contentContainerStyle={[styles.chipRow, { paddingHorizontal: gutter }]}
    >
      {children}
    </ScrollView>
  );
}

/** Result of the last action, in words: green when it worked, red when it did not. */
export function Notice({ text, bad }: { text: string; bad?: boolean }) {
  return (
    <View style={[styles.notice, bad && styles.noticeBad]} accessibilityRole="alert">
      <Txt size={13} weight="medium" color={bad ? colors.red : colors.paid}>
        {text}
      </Txt>
    </View>
  );
}

export function EmptyText({ children }: { children: string }) {
  return (
    <Txt size={14} color={colors.muted} style={styles.empty}>
      {children}
    </Txt>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 14,
    gap: 14,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 16,
    gap: 12,
    ...shadow,
  },
  keyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  tileRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: 12,
    paddingVertical: 12,
    ...shadow,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    borderColor: colors.red,
    backgroundColor: colors.red,
  },
  notice: {
    borderRadius: radius.button,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.paidTint,
  },
  noticeBad: {
    backgroundColor: colors.redTint,
  },
  empty: {
    paddingVertical: 8,
  },
}));
