import { router } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { EmptyText } from '../../components/manage/ManageScreen';
import { useLook } from '../../components/platform/look';
import { Avatar, Badge, Button, Card, Metrics, Page, useWide } from '../../components/platform/parts';
import { Txt } from '../../components/Txt';
import { accessStatus, usePlatform } from '../../store/platformStore';
import { colors, themedStyles } from '../../theme';
import { formatDate } from '../../utils/format';

const INACTIVE = '#08B88D';
const PENDING = '#E5A53A';

const createdAt = (at?: string) => (at ? Date.parse(at) : 0);

/** Start page of the super admin: how many restaurants there are, how many work, and the newest ones. */
export default function PlatformDashboard() {
  const restaurants = usePlatform((s) => s.restaurants);
  const wide = useWide();
  const { accent } = useLook();
  const total = restaurants.length;
  const active = restaurants.filter((r) => r.active !== false && !r.subscription?.locked).length;
  const pending = restaurants.filter((r) => r.mustChangePassword).length;
  const recent = [...restaurants].sort((a, b) => createdAt(b.createdAt) - createdAt(a.createdAt)).slice(0, 5);
  const legend: [string, string, number][] = [
    [accent, 'Active accounts', active],
    [INACTIVE, 'Inactive accounts', total - active],
    [PENDING, 'Owner setup pending', pending],
  ];

  return (
    <Page title="Platform overview" note="Manage restaurants and owner accounts across your billing platform.">
      <Metrics
        items={[
          ['Total restaurants', total],
          ['Active restaurants', active],
          ['Restaurant admins', total],
          ['Owner setup pending', pending],
        ]}
      />
      <View style={[styles.columns, wide && styles.row]}>
        <Card title="Restaurant account status" note="Current access across the platform" style={wide && styles.flex}>
          <View style={[styles.chart, wide && styles.row]}>
            <Ring share={total ? active / total : 0} empty={!total} color={accent} />
            <View style={styles.legend}>
              {legend.map(([color, label, n]) => (
                <View key={label} style={styles.legendRow}>
                  <View style={[styles.dot, { backgroundColor: color }]} />
                  <Txt size={14} color={colors.muted} style={styles.flex}>
                    {label}
                  </Txt>
                  <Txt size={14} weight="bold" tabular>
                    {n}
                  </Txt>
                </View>
              ))}
            </View>
          </View>
        </Card>
        <Card
          title="Recent restaurants"
          note="Latest accounts added to the platform"
          style={wide && styles.flex}
          action={<Button label="All restaurants" onPress={() => router.push('/platform/organizations')} />}
        >
          {recent.length === 0 ? <EmptyText>Create the first restaurant account to get started.</EmptyText> : null}
          <View>
            {recent.map((r, i) => (
              <View key={r.id} style={[styles.recent, i > 0 && styles.line]}>
                <Avatar name={r.name} />
                <View style={styles.flex}>
                  <Txt size={15} weight="semibold" numberOfLines={1}>
                    {r.name}
                  </Txt>
                  <Txt size={13} color={colors.muted} numberOfLines={1}>
                    {r.ownerName} · Created {r.createdAt ? formatDate(createdAt(r.createdAt)) : '—'}
                  </Txt>
                </View>
                <Badge {...accessStatus(r)} />
              </View>
            ))}
          </View>
        </Card>
      </View>
    </Page>
  );
}

const SIZE = 184;
const STROKE = 30;
const R = (SIZE - STROKE) / 2;
const AROUND = 2 * Math.PI * R;

function Ring({ share, empty, color }: { share: number; empty: boolean; color: string }) {
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: R, strokeWidth: STROKE, fill: 'none' };
  return (
    <View style={styles.ring}>
      <View style={styles.ringArt}>
        <Svg width={SIZE} height={SIZE}>
          <Circle {...circle} stroke={empty ? colors.track : INACTIVE} />
          {share > 0 ? (
            <Circle {...circle} stroke={color} strokeDasharray={[AROUND * share, share < 1 ? AROUND : 0]} />
          ) : null}
        </Svg>
      </View>
      <Txt size={24} weight="bold">
        {Math.round(share * 100)}%
      </Txt>
      <Txt size={13} weight="medium" color={colors.muted}>
        active
      </Txt>
    </View>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
  columns: {
    gap: 16,
  },
  chart: {
    flexGrow: 1,
    minHeight: 255,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  ring: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Turned so the ring starts at the top.
  ringArt: {
    position: 'absolute',
    transform: [{ rotate: '-90deg' }],
  },
  legend: {
    width: 200,
    gap: 14,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  line: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
}));
