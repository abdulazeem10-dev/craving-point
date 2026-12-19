import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { isPlatformToken } from '../../services/api';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, SecondaryButton } from '../../pos/ui';
import { usePlatform } from '../../platform/store';

// Website: platformPage() 'assistant'. No AI provider is connected yet, same as on the website.
export default function Assistant() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const C = usePosTheme();
  const restaurants = usePlatform((s) => s.restaurants);
  if (!token) return <Redirect href="/login" />;
  if (!isPlatformToken(token)) return <Redirect href="/" />;
  const pending = restaurants.filter((r) => r.mustChangePassword).length;

  const help = [
    ['Onboard a restaurant', 'Open Organizations → Add restaurant. The owner receives a temporary password and chooses a new password at first sign-in.'],
    ['Restore owner access', 'Open Settings → Admin accounts and generate a new temporary password for the restaurant owner.'],
    ['Pause an account', 'Open Organizations and choose Deactivate. The restaurant can no longer sign in until you activate it again.'],
  ];

  return (
    <Screen>
      <Header title="AI Assistant" subtitle="Assistant monitoring and restaurant support" />
      <ScrollView contentContainerStyle={s.stack}>
        <View style={s.metrics}>
          {[['Assistant status', 'Not connected'], ['Restaurants', String(restaurants.length)], ['Owner setups pending', String(pending)], ['Assistant answers', '—']].map(([l, v]) => (
            <Card key={l} style={s.metric}>
              <Text style={[s.small, { color: C.muted }]}>{l}</Text>
              <Text style={[s.value, { color: C.ink }]}>{v}</Text>
            </Card>
          ))}
        </View>
        <Card>
          <Text style={{ fontSize: 28, color: C.red }}>✧</Text>
          <Text style={[s.h2, { color: C.ink }]}>Connect an AI provider to enable assistant monitoring</Text>
          <Text style={[s.p, { color: C.muted }]}>This software does not have an AI provider configured yet. Assistant usage, answers, failures, and token costs will appear here after an integration is set up.</Text>
          <SecondaryButton label="Open platform settings" onPress={() => router.push('/platform/settings')} style={{ marginTop: 12 }} />
        </Card>
        <Card>
          <Text style={[s.h2, { color: C.ink }]}>Platform help</Text>
          {help.map(([t, d]) => (
            <View key={t} style={{ marginTop: 10 }}>
              <Text style={[s.b, { color: C.ink }]}>{t}</Text>
              <Text style={[s.p, { color: C.muted }]}>{d}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  stack: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { flexBasis: '47%', flexGrow: 1 },
  value: { fontFamily: Fonts.bold, fontSize: 18, marginTop: 4 },
  h2: { fontFamily: Fonts.bold, fontSize: 16, marginTop: 4 },
  p: { fontFamily: Fonts.regular, fontSize: 13, marginTop: 4 },
  small: { fontFamily: Fonts.regular, fontSize: 12 },
  b: { fontFamily: Fonts.bold, fontSize: 14 },
});
