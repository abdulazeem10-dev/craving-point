import { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { isPlatformToken } from '../../services/api';
import { usePosTheme } from '../../pos/theme';
import { Screen, Card } from '../../pos/ui';
import { confirmDialog } from '../../pos/orderActions';
import { usePlatform, platformSignOut, statusText } from '../../platform/store';

export default function PlatformDashboard() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const toggle = useThemeStore((s) => s.toggle);
  const C = usePosTheme();
  const { restaurants, appearance, email, loaded, loading, load } = usePlatform();

  useEffect(() => {
    if (isPlatformToken(token)) load();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!token) return <Redirect href="/login" />;
  if (!isPlatformToken(token)) return <Redirect href="/" />;

  const active = restaurants.filter((r) => r.active !== false && !r.subscription?.locked).length;
  const pending = restaurants.filter((r) => r.mustChangePassword).length;
  const total = restaurants.length;
  const ratio = total ? Math.round((active / total) * 100) : 0;
  const recent = [...restaurants].sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0)).slice(0, 5);
  const appName = appearance?.name || 'FiveM Infotech Billing Software';
  const mark = appearance?.logoMode === 'text' ? appearance.logoText || 'AF' : appName.slice(0, 2).toUpperCase();

  const signOut = async () => {
    const ok = await confirmDialog({ title: 'Sign out?', body: 'You will need your super admin password to sign in again.', confirmLabel: 'Sign out', cancelLabel: 'Cancel' });
    if (ok) platformSignOut(router);
  };

  const nav = [
    { route: '/platform/organizations', icon: '▣', title: 'Organizations', sub: 'Add and manage restaurant accounts' },
    { route: '/platform/assistant', icon: '✧', title: 'AI Assistant', sub: 'Assistant monitoring and platform help' },
    { route: '/platform/settings', icon: '⚙', title: 'Settings', sub: 'Admin accounts, appearance, password' },
  ];

  return (
    <Screen>
      <View style={s.header}>
        <View style={[s.logo, { backgroundColor: appearance?.primary || C.red }]}>
          <Text style={s.logoText}>{appearance?.logoMode === 'none' ? '' : mark}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.brand, { color: C.ink }]} numberOfLines={1}>{appName}</Text>
          <Text style={[s.brandSub, { color: C.muted }]} numberOfLines={1}>SUPER ADMIN PLATFORM</Text>
        </View>
        <TouchableOpacity onPress={toggle} style={s.iconBtn} accessibilityLabel="Toggle theme">
          <Text style={{ fontSize: 18, color: C.ink }}>{C.isDark ? '☾' : '☀'}</Text>
        </TouchableOpacity>
      </View>

      {!loaded && loading ? (
        <View style={s.center}><ActivityIndicator color={C.red} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={s.stack} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.red} />}>
          <View>
            <Text style={[s.h1, { color: C.ink }]}>Platform overview</Text>
            <Text style={[s.p, { color: C.muted }]}>Manage restaurants and owner accounts across your billing platform.</Text>
          </View>

          <View style={s.metrics}>
            {[['Total restaurants', total], ['Active restaurants', active], ['Restaurant admins', total], ['Owner setup pending', pending]].map(([l, v]) => (
              <Card key={String(l)} style={s.metric}>
                <Text style={[s.metricLabel, { color: C.muted }]}>{l}</Text>
                <Text style={[s.metricValue, { color: C.ink }]}>{v}</Text>
              </Card>
            ))}
          </View>

          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Restaurant account status</Text>
            <Text style={[s.p, { color: C.muted, marginBottom: 10 }]}>Current access across the platform</Text>
            <View style={[s.bar, { backgroundColor: C.border }]}>
              <View style={{ width: `${ratio}%`, backgroundColor: C.green, height: '100%', borderRadius: 999 }} />
            </View>
            <Text style={[s.ratio, { color: C.ink }]}>{ratio}% active</Text>
            <Text style={[s.p, { color: C.ink }]}>● Active accounts  <Text style={s.b}>{active}</Text></Text>
            <Text style={[s.p, { color: C.ink }]}>● Inactive accounts  <Text style={s.b}>{total - active}</Text></Text>
            <Text style={[s.p, { color: C.ink }]}>● Owner setup pending  <Text style={s.b}>{pending}</Text></Text>
          </Card>

          {nav.map((n) => (
            <Card key={n.route} onPress={() => router.push(n.route as any)} style={s.navCard}>
              <View style={[s.navIcon, { backgroundColor: C.redSoft }]}><Text style={{ fontSize: 20, color: C.red }}>{n.icon}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[s.h2, { color: C.ink }]}>{n.title}</Text>
                <Text style={[s.p, { color: C.muted }]}>{n.sub}</Text>
              </View>
              <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
            </Card>
          ))}

          <Card>
            <Text style={[s.h2, { color: C.ink }]}>Recent restaurants</Text>
            <Text style={[s.p, { color: C.muted, marginBottom: 8 }]}>Latest accounts added to the platform</Text>
            {recent.length ? recent.map((r) => (
              <View key={r.id} style={[s.row, { borderTopColor: C.border }]}>
                <View style={[s.avatar, { backgroundColor: C.redSoft }]}><Text style={{ fontFamily: Fonts.bold, color: C.red }}>{(r.name || 'R').slice(0, 2).toUpperCase()}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.b, { color: C.ink }]} numberOfLines={1}>{r.name}</Text>
                  <Text style={[s.small, { color: C.muted }]} numberOfLines={1}>{r.ownerName} · Created {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</Text>
                </View>
                <Text style={[s.badge, { color: r.active === false ? C.amber : C.green }]}>{r.active === false ? 'Inactive' : statusText(r)}</Text>
              </View>
            )) : <Text style={[s.p, { color: C.muted }]}>Create the first restaurant account to get started.</Text>}
          </Card>

          <Card>
            <Text style={[s.small, { color: C.muted }]}>Signed in as</Text>
            <Text style={[s.b, { color: C.ink, marginBottom: 10 }]}>{email || 'Super Admin'}</Text>
            <TouchableOpacity onPress={signOut} accessibilityRole="button">
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: C.red }}>↪  Sign out</Text>
            </TouchableOpacity>
          </Card>
        </ScrollView>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  logo: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: Fonts.bold, fontSize: 16, color: '#fff' },
  brand: { fontFamily: Fonts.bold, fontSize: 17 },
  brandSub: { fontFamily: Fonts.semiBold, fontSize: 10.5, letterSpacing: 1.5, marginTop: 1 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stack: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
  h1: { fontFamily: Fonts.bold, fontSize: 20 },
  h2: { fontFamily: Fonts.bold, fontSize: 16 },
  p: { fontFamily: Fonts.regular, fontSize: 13, marginTop: 2 },
  small: { fontFamily: Fonts.regular, fontSize: 12 },
  b: { fontFamily: Fonts.bold, fontSize: 14 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { flexBasis: '47%', flexGrow: 1 },
  metricLabel: { fontFamily: Fonts.medium, fontSize: 12 },
  metricValue: { fontFamily: Fonts.bold, fontSize: 26, marginTop: 4 },
  bar: { height: 10, borderRadius: 999, overflow: 'hidden' },
  ratio: { fontFamily: Fonts.bold, fontSize: 15, marginTop: 8, marginBottom: 4 },
  navCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  navIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
  avatar: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  badge: { fontFamily: Fonts.semiBold, fontSize: 12 },
});
