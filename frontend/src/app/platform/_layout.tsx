import { PlayfairDisplay_700Bold, useFonts } from '@expo-google-fonts/playfair-display';
import { router, Stack, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '../../components/AppButton';
import { Icon, type IconName } from '../../components/Icon';
import { Notice } from '../../components/manage/ManageScreen';
import { mix, textOn, useLook } from '../../components/platform/look';
import { Button, LogoMark, Serif, useWide } from '../../components/platform/parts';
import { ConfirmDialog } from '../../components/PopCard';
import { Txt } from '../../components/Txt';
import { platformSignOut, usePlatform } from '../../store/platformStore';
import { useThemeStore } from '../../store/themeStore';
import { colors, themedStyles } from '../../theme';
import { formatDayHeading } from '../../utils/format';

type PagePath = '/platform' | '/platform/organizations' | '/platform/assistant' | '/platform/settings';

const PAGES: { path: PagePath; icon: IconName; label: string; group: string }[] = [
  { path: '/platform', icon: 'grid', label: 'Dashboard', group: 'MAIN' },
  { path: '/platform/organizations', icon: 'building', label: 'Organizations', group: 'PLATFORM' },
  { path: '/platform/assistant', icon: 'sparkle', label: 'AI Assistant', group: 'ADMINISTRATION' },
  { path: '/platform/settings', icon: 'settings', label: 'Settings', group: 'ADMINISTRATION' },
];

/** Back always leads to the dashboard, however many pages were opened. */
function open(path: PagePath, from: string) {
  if (path === from) return;
  if (path === '/platform') router.dismissTo(path);
  else if (from === '/platform') router.push(path);
  else router.replace(path);
}

/** Frame of the super admin's pages: sidebar and top bar, or tabs at the bottom on a phone. */
export default function PlatformLayout() {
  const [fontsReady, fontError] = useFonts({ PlayfairDisplay_700Bold });
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const wide = useWide();
  const { loaded, error, load, loadRestaurants } = usePlatform();
  const [leaving, setLeaving] = useState(false);
  // The form to add or change a restaurant belongs to Organizations.
  const current = path === '/platform/restaurant' ? '/platform/organizations' : path;
  const page = PAGES.find((p) => p.path === current) ?? PAGES[0];

  useEffect(() => {
    void load();
  }, [load]);

  const go = (to: PagePath) => {
    open(to, path);
    // Plan changes made by owners (codes) show without a reload.
    if (loaded && (to === '/platform' || to === '/platform/organizations')) void loadRestaurants().catch(() => {});
  };

  return (
    <View style={[styles.screen, wide && styles.row]}>
      {wide ? <Sidebar current={current} go={go} onSignOut={() => setLeaving(true)} /> : null}
      <View style={styles.flex}>
        <TopBar page={page.label} wide={wide} onSignOut={() => setLeaving(true)} />
        {loaded && (fontsReady || fontError) ? (
          <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: colors.bg } }} />
        ) : (
          <View style={[styles.flex, styles.waiting]}>
            {error ? (
              <>
                <Notice bad text={error} />
                <Button label="Try again" kind="primary" onPress={() => void load()} />
              </>
            ) : (
              <ActivityIndicator color={colors.red} size="large" />
            )}
          </View>
        )}
        {wide ? null : <Tabs current={current} go={go} bottom={insets.bottom} />}
      </View>
      {leaving ? (
        <ConfirmDialog
          title="Sign out?"
          message="You will need your super admin password to sign in again."
          confirmLabel="Yes, sign out"
          onConfirm={() => void platformSignOut()}
          onCancel={() => setLeaving(false)}
        />
      ) : null}
    </View>
  );
}

interface NavProps {
  current: string;
  go: (path: PagePath) => void;
}

function Sidebar({ current, go, onSignOut }: NavProps & { onSignOut: () => void }) {
  const look = useLook();
  const text = textOn(look.sidebar);
  const quiet = mix(text, 0.72, look.sidebar);
  const lifted = mix(text, 0.14, look.sidebar);
  return (
    <View style={[styles.side, { backgroundColor: look.sidebar }]}>
      <View style={styles.brand}>
        <LogoMark settings={look.settings} />
        <View style={styles.flex}>
          <Serif size={18} color={text} accessibilityRole="text">
            {look.settings.name}
          </Serif>
          <Txt size={10} weight="bold" color={quiet} style={styles.spaced}>
            SUPER ADMIN PLATFORM
          </Txt>
        </View>
      </View>
      <View style={[styles.network, { borderColor: lifted, backgroundColor: mix(text, 0.07, look.sidebar) }]}>
        <Txt size={11} weight="bold" color={quiet} style={styles.spaced}>
          PLATFORM
        </Txt>
        <Txt size={14} weight="semibold" color={text}>
          Restaurant network
        </Txt>
      </View>
      <ScrollView style={styles.flex}>
        {PAGES.map((p, i) => {
          const on = p.path === current;
          return (
            <View key={p.path}>
              {p.group !== PAGES[i - 1]?.group ? (
                <Txt size={11} weight="bold" color={quiet} style={styles.group}>
                  {p.group}
                </Txt>
              ) : null}
              <Pressable
                onPress={() => go(p.path)}
                accessibilityRole="tab"
                accessibilityLabel={p.label}
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [
                  styles.navItem,
                  on && { backgroundColor: lifted, borderLeftColor: text },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Icon name={p.icon} size={19} color={on ? text : quiet} />
                <Txt size={15} weight={on ? 'bold' : 'medium'} color={on ? text : quiet}>
                  {p.label}
                </Txt>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
      <View style={[styles.profile, { borderTopColor: lifted }]}>
        <View style={[styles.person, { backgroundColor: look.primary }]}>
          <Txt size={12} weight="bold" color={textOn(look.primary)}>
            SA
          </Txt>
        </View>
        <View style={styles.flex}>
          <Txt size={13} weight="semibold" color={text} numberOfLines={1}>
            Super Admin
          </Txt>
          <Txt size={12} color={quiet} numberOfLines={1}>
            Platform access
          </Txt>
        </View>
        <Button label="Sign out" kind="primary" small onPress={onSignOut} />
      </View>
    </View>
  );
}

function TopBar({ page, wide, onSignOut }: { page: string; wide: boolean; onSignOut: () => void }) {
  const insets = useSafeAreaInsets();
  const { settings, accentText } = useLook();
  const dark = useThemeStore((s) => s.dark);
  const toggle = useThemeStore((s) => s.toggle);
  const [today] = useState(() => formatDayHeading(Date.now()));
  return (
    <View style={[styles.top, { paddingTop: insets.top + 10, paddingHorizontal: wide ? 30 : 16 }]}>
      {wide ? (
        <>
          <Txt size={14} color={colors.muted} style={styles.flex} numberOfLines={1}>
            {settings.name}
            {'   /   '}
            <Txt size={14} weight="bold" color={accentText}>
              {page}
            </Txt>
          </Txt>
          <Txt size={14} color={colors.muted}>
            {today}
          </Txt>
        </>
      ) : (
        <>
          <LogoMark settings={settings} />
          <View style={styles.flex}>
            <Txt size={16} weight="bold" numberOfLines={1}>
              {settings.name}
            </Txt>
            <Txt size={10} weight="bold" color={colors.muted} style={styles.spaced}>
              SUPER ADMIN PLATFORM
            </Txt>
          </View>
        </>
      )}
      <Square icon={dark ? 'sun' : 'moon'} label="Night mode" onPress={toggle} />
      {wide ? null : <Square icon="logout" label="Sign out" onPress={onSignOut} />}
    </View>
  );
}

function Square({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={(pressed) => [styles.square, pressed && { backgroundColor: colors.track }]}
    >
      <Icon name={icon} size={20} />
    </PressScale>
  );
}

function Tabs({ current, go, bottom }: NavProps & { bottom: number }) {
  const { accentText } = useLook();
  return (
    <View style={[styles.tabs, { paddingBottom: bottom }]} accessibilityRole="tablist">
      {PAGES.map((p) => {
        const on = p.path === current;
        const color = on ? accentText : colors.muted;
        return (
          <Pressable
            key={p.path}
            onPress={() => go(p.path)}
            accessibilityRole="tab"
            accessibilityLabel={p.label}
            accessibilityState={{ selected: on }}
            style={[styles.tab, { borderTopColor: on ? accentText : 'transparent' }]}
          >
            <Icon name={p.icon} size={22} color={color} />
            <Txt size={11} weight={on ? 'bold' : 'medium'} color={color} numberOfLines={1}>
              {p.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  row: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
  waiting: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  side: {
    width: 276,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    marginBottom: 22,
  },
  spaced: {
    letterSpacing: 1.2,
  },
  network: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 2,
    marginBottom: 12,
  },
  group: {
    letterSpacing: 1.2,
    marginTop: 14,
    marginBottom: 6,
    marginLeft: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  person: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  square: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 58,
    borderTopWidth: 3,
  },
}));
