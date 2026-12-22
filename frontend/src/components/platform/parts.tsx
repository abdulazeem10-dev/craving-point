import type { ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  ScrollView,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { initials, type PlatformSettings, type Status, type Tone } from '../../store/platformStore';
import { colors, shadow, themedStyles } from '../../theme';
import { PressScale } from '../AppButton';
import { ClockLine } from '../ClockLine';
import { Txt, type TxtProps } from '../Txt';
import { textOn, useLook } from './look';

/** Wide screens get the sidebar, others the tabs at the bottom. */
export function useWide() {
  return useWindowDimensions().width >= 900;
}

export const toneColor = (tone: Tone) => (tone === 'good' ? colors.paid : tone === 'warn' ? colors.amber : colors.red);

/** Headings of the super admin's pages. */
export function Serif({ style, ...rest }: TxtProps) {
  return <Txt accessibilityRole="header" {...rest} style={[{ fontFamily: 'PlayfairDisplay_700Bold' } as TextStyle, style]} />;
}

interface PageProps {
  title: string;
  note?: string;
  action?: ReactNode;
  /** For a form: lines stay short on a wide screen. */
  narrow?: boolean;
  children: ReactNode;
}

/** A page: heading, one line about it, an action, then its cards. */
export function Page({ title, note, action, narrow, children }: PageProps) {
  const wide = useWide();
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, { padding: wide ? 32 : 16, maxWidth: narrow ? 860 : 1480 }]}
      >
        <View style={[styles.head, !wide && styles.headStack]}>
          <View style={wide && styles.flex}>
            <Serif size={wide ? 30 : 24}>{title}</Serif>
            <ClockLine />
            {note ? (
              <Txt size={15} color={colors.muted}>
                {note}
              </Txt>
            ) : null}
          </View>
          {action}
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

interface CardProps {
  title?: string;
  note?: string;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function Card({ title, note, action, style, children }: CardProps) {
  const { edge } = useLook();
  return (
    <View style={[styles.card, { borderColor: edge }, style]}>
      {title ? (
        <View style={styles.cardHead}>
          <View style={styles.cardTitle}>
            <Serif size={20}>{title}</Serif>
            {note ? (
              <Txt size={14} color={colors.muted}>
                {note}
              </Txt>
            ) : null}
          </View>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Number cards in one row, two by two on a phone. */
export function Metrics({ items }: { items: [string, string | number][] }) {
  const { accent } = useLook();
  const wide = useWide();
  return (
    <View style={styles.metrics}>
      {items.map(([label, value]) => (
        <View key={label} style={[styles.metric, { flexBasis: wide ? '20%' : '45%', borderLeftColor: accent }]}>
          <Txt size={14} weight="medium" color={colors.muted}>
            {label}
          </Txt>
          <Txt size={typeof value === 'number' ? 28 : 18} weight="bold" tabular>
            {value}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export function Badge({ text, tone }: Status) {
  return (
    <View style={[styles.badge, { borderColor: toneColor(tone) }]}>
      <Txt size={12} weight="bold" color={toneColor(tone)} numberOfLines={1}>
        {text}
      </Txt>
    </View>
  );
}

/** The first two letters of a restaurant in a tinted square. */
export function Avatar({ name }: { name: string }) {
  const { tint, edge, accentText } = useLook();
  return (
    <View style={[styles.avatar, { backgroundColor: tint, borderColor: edge }]}>
      <Txt size={12} weight="bold" color={accentText}>
        {initials(name)}
      </Txt>
    </View>
  );
}

/** The platform's logo as it is set under Platform customization. */
export function LogoMark({ settings, size = 40 }: { settings: PlatformSettings; size?: number }) {
  if (settings.logoMode === 'none') return null;
  const box = { width: size, height: size, borderRadius: size / 4 };
  if (settings.logoMode === 'image' && settings.logoImage) {
    return <Image source={{ uri: settings.logoImage }} style={box} resizeMode="contain" accessibilityIgnoresInvertColors />;
  }
  return (
    <View style={[styles.logo, box, { backgroundColor: settings.primary }]}>
      <Txt size={size * 0.32} weight="bold" color={textOn(settings.primary)} numberOfLines={1}>
        {settings.logoMode === 'text' ? settings.logoText || 'AF' : initials(settings.name)}
      </Txt>
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'danger';
  small?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function Button({ label, onPress, kind = 'soft', small, disabled, accessibilityLabel = label }: ButtonProps) {
  const look = useLook();
  const primary = kind === 'primary';
  const text = primary ? textOn(look.button) : kind === 'danger' ? colors.red : look.accentText;
  return (
    <PressScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={(pressed) => [
        styles.button,
        { minHeight: small ? 40 : 46, paddingHorizontal: small ? 12 : 18 },
        primary
          ? { backgroundColor: look.button, borderColor: look.button }
          : { backgroundColor: kind === 'danger' ? colors.redTint : look.tint, borderColor: look.edge },
        (pressed || disabled) && { opacity: disabled ? 0.5 : 0.8 },
      ]}
    >
      <Txt size={small ? 14 : 15} weight="semibold" color={text} numberOfLines={1}>
        {label}
      </Txt>
    </PressScale>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  page: {
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 4,
  },
  headStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: 13,
    padding: 20,
    gap: 14,
    ...shadow,
  },
  cardHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  cardTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 200,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  metric: {
    flexGrow: 1,
    minHeight: 100,
    gap: 6,
    padding: 16,
    borderRadius: 13,
    borderLeftWidth: 3,
    backgroundColor: colors.surface,
    ...shadow,
  },
  badge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderRadius: 999,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  button: {
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
