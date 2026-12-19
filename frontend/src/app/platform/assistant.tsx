import { router } from 'expo-router';
import { View } from 'react-native';

import { Icon } from '../../components/Icon';
import { useLook } from '../../components/platform/look';
import { Button, Card, Metrics, Page, Serif, useWide } from '../../components/platform/parts';
import { Txt } from '../../components/Txt';
import { usePlatform } from '../../store/platformStore';
import { colors, themedStyles } from '../../theme';

const HELP = [
  [
    'Onboard a restaurant',
    'Open Organizations, then Add restaurant. The owner receives a temporary password and chooses a new one at first sign-in.',
  ],
  ['Restore owner access', 'Open Settings, then Admin accounts, and generate a new temporary password for the restaurant owner.'],
  ['Pause an account', 'Open Organizations and choose Deactivate. The restaurant can no longer sign in until you activate it again.'],
];

/** Place for an AI assistant. None is connected yet, so it says so. */
export default function Assistant() {
  const restaurants = usePlatform((s) => s.restaurants);
  const { tint, edge, accentText } = useLook();
  const wide = useWide();
  return (
    <Page title="AI Assistant" note="Platform wide assistant monitoring and restaurant support.">
      <Metrics
        items={[
          ['Assistant status', 'Not connected'],
          ['Restaurants', restaurants.length],
          ['Owner setups pending', restaurants.filter((r) => r.mustChangePassword).length],
          ['Assistant answers', '—'],
        ]}
      />
      <Card>
        <View style={[styles.intro, wide && styles.row]}>
          <View style={[styles.mark, { backgroundColor: tint, borderColor: edge }]}>
            <Icon name="sparkle" size={26} color={accentText} />
          </View>
          <View style={[styles.text, wide && styles.flex]}>
            <Serif size={20}>Connect an AI provider to enable assistant monitoring</Serif>
            <Txt size={14} color={colors.muted}>
              This software does not have an AI provider configured yet. Assistant usage, answers, failures, and token costs will
              appear here after an integration is set up.
            </Txt>
            <View style={styles.row}>
              <Button label="Open platform settings" onPress={() => router.replace('/platform/settings')} />
            </View>
          </View>
        </View>
      </Card>
      <Card title="Platform help">
        <View style={[styles.help, wide && styles.row]}>
          {HELP.map(([title, text]) => (
            <View key={title} style={[styles.tip, wide && styles.flex]}>
              <Txt size={15} weight="semibold">
                {title}
              </Txt>
              <Txt size={14} color={colors.muted}>
                {text}
              </Txt>
            </View>
          ))}
        </View>
      </Card>
    </Page>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
  intro: {
    gap: 18,
  },
  mark: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    gap: 10,
  },
  help: {
    gap: 16,
  },
  tip: {
    padding: 14,
    gap: 4,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.trackSoft,
  },
}));
