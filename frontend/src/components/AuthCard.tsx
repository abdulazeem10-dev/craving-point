import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RESTAURANT } from '../data/menu';
import { colors, radius, shadow, themedStyles } from '../theme';
import { ClockLine } from './ClockLine';
import { Txt } from './Txt';

/** Centred white card under the logo: signing in, a new password, and the lock screen. */
export function AuthCard({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.brand}>
          <Image source={require('../../assets/icon.png')} style={styles.logo} resizeMode="cover" accessibilityLabel="Craving Point logo" />
          <View>
            <Txt size={24} weight="bold">
              {RESTAURANT.name}
            </Txt>
            <Txt size={13} color={colors.muted}>
              {RESTAURANT.subtitle}
            </Txt>
            <ClockLine />
          </View>
        </View>
        <View style={styles.card}>
          <View>
            <Txt size={20} weight="semibold" accessibilityRole="header">
              {title}
            </Txt>
            {text ? (
              <Txt size={14} color={colors.muted}>
                {text}
              </Txt>
            ) : null}
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 24,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: 20,
    gap: 16,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    ...shadow,
  },
}));
