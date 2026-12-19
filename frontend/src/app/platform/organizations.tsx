import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Icon, type IconName } from '../../components/Icon';
import { EmptyText } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { Avatar, Badge, Button, Card, Page, Serif, toneColor } from '../../components/platform/parts';
import { PlanSheet } from '../../components/platform/PlanSheet';
import { useOwnerPassword } from '../../components/platform/useOwnerPassword';
import { ConfirmDialog, PopCard } from '../../components/PopCard';
import { Txt } from '../../components/Txt';
import {
  accessStatus,
  backupStatus,
  businessTypeLabel,
  change,
  dataStatus,
  featureSummary,
  planStatus,
  platformApi,
  restaurantPath,
  usePlatform,
  type Restaurant,
} from '../../store/platformStore';
import { colors, themedStyles } from '../../theme';

/** Every restaurant with its owner, parts, plan, data and backup, and what the super admin can do with it. */
export default function Organizations() {
  const restaurants = usePlatform((s) => s.restaurants);
  const { width } = useWindowDimensions();
  const columns = width >= 1500 ? 3 : width >= 1080 ? 2 : 1;
  const [search, setSearch] = useState('');
  const [planFor, setPlanFor] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Restaurant | null>(null);
  const [asking, setAsking] = useState<{ what: 'off' | 'remove'; r: Restaurant } | null>(null);
  const { askReset, dialogs } = useOwnerPassword();
  const q = search.trim().toLowerCase();
  const list = restaurants.filter((r) =>
    `${r.name} ${r.ownerName} ${r.username} ${r.email} ${r.phone} ${r.id}`.toLowerCase().includes(q),
  );
  const plan = restaurants.find((r) => r.id === planFor);

  const setActive = (r: Restaurant, active: boolean) =>
    void change(
      () => platformApi(`${restaurantPath(r)}/status`, { method: 'PATCH', body: { active } }),
      active ? 'Restaurant activated' : 'Restaurant deactivated',
    );

  return (
    <View style={styles.flex}>
      <Page
        title="Organizations"
        note="Add and manage multiple restaurant accounts. Each restaurant gets its own login ID and password."
        action={<Button label="+ Add restaurant" kind="primary" onPress={() => router.push('/platform/restaurant')} />}
      >
        {restaurants.length > 3 ? (
          <TextField
            label="Search restaurants"
            hideLabel
            icon="search"
            value={search}
            onChangeText={setSearch}
            placeholder="Name, owner, phone or ID"
          />
        ) : null}
        {list.length === 0 ? (
          <Card>
            <EmptyText>
              {restaurants.length
                ? 'No restaurant matches.'
                : 'No restaurants yet. Create an account to onboard your first restaurant.'}
            </EmptyText>
          </Card>
        ) : null}
        <View style={styles.grid}>
          {list.map((r) => {
            const planNow = planStatus(r);
            const data = dataStatus(r);
            const backup = backupStatus(r);
            return (
              <View key={r.id} style={[styles.cell, { width: `${100 / columns}%` }]}>
                <Card style={styles.card}>
                  <View style={styles.head}>
                    <Avatar name={r.name} />
                    <View style={styles.title}>
                      <Txt size={16} weight="semibold">
                        {r.name}
                      </Txt>
                      <Badge text={businessTypeLabel(r.businessType)} tone="good" />
                    </View>
                    <Badge {...accessStatus(r)} />
                  </View>
                  <View style={styles.details}>
                    <Detail icon="building" text={`Restaurant ID: ${r.id}`} />
                    <Detail icon="person" text={r.username ? `${r.ownerName} (${r.username})` : r.ownerName} />
                    <Detail icon="mail" text={r.email} />
                    <Detail icon="phone" text={r.phone || '—'} />
                    <Detail icon="pin" text={r.address || '—'} />
                    <Detail icon="lock" text={r.mustChangePassword ? 'Owner setup pending' : 'Owner account ready'} />
                    <Detail icon="settings" text={featureSummary(r)} />
                    <Detail icon="clock" text={planNow.text} color={toneColor(planNow.tone)} strong />
                    <Detail icon="archive" text={data.text} color={data.tone === 'good' ? undefined : toneColor(data.tone)} />
                    <Detail icon="upload" text={backup.text} color={backup.tone === 'good' ? undefined : toneColor(backup.tone)} />
                  </View>
                  <View style={styles.actions}>
                    <Button small label="Plan / trial" kind="primary" onPress={() => setPlanFor(r.id)} />
                    <Button small label="View" onPress={() => setViewing(r)} />
                    <Button
                      small
                      label="Edit"
                      onPress={() => router.push({ pathname: '/platform/restaurant', params: { id: r.id } })}
                    />
                    <Button small label="Reset password" onPress={() => askReset(r)} />
                    {r.active === false ? (
                      <Button small label="Activate" onPress={() => setActive(r, true)} />
                    ) : (
                      <Button small label="Deactivate" onPress={() => setAsking({ what: 'off', r })} />
                    )}
                    <Button
                      small
                      label="Delete"
                      kind="danger"
                      accessibilityLabel={`Delete ${r.name}`}
                      onPress={() => setAsking({ what: 'remove', r })}
                    />
                  </View>
                </Card>
              </View>
            );
          })}
        </View>
      </Page>

      {plan ? <PlanSheet restaurant={plan} onClose={() => setPlanFor(null)} /> : null}
      {viewing ? <ViewCard r={viewing} onClose={() => setViewing(null)} /> : null}
      {asking?.what === 'off' ? (
        <ConfirmDialog
          title={`Deactivate ${asking.r.name}?`}
          message="Nobody there can sign in until you activate it again. Their data stays."
          confirmLabel="Yes, deactivate"
          onConfirm={() => {
            setAsking(null);
            setActive(asking.r, false);
          }}
          onCancel={() => setAsking(null)}
        />
      ) : null}
      {asking?.what === 'remove' ? (
        <ConfirmDialog
          title={`Delete ${asking.r.name}?`}
          message="The restaurant, its staff and all its billing data are deleted for good. This cannot be undone."
          confirmLabel="Delete for good"
          onConfirm={() => {
            setAsking(null);
            void change(() => platformApi(restaurantPath(asking.r), { method: 'DELETE' }), 'Restaurant deleted');
          }}
          onCancel={() => setAsking(null)}
        />
      ) : null}
      {dialogs}
    </View>
  );
}

function Detail({ icon, text, color = colors.muted, strong }: { icon: IconName; text: string; color?: string; strong?: boolean }) {
  return (
    <View style={styles.detail}>
      <View style={styles.detailIcon}>
        <Icon name={icon} size={15} color={color} />
      </View>
      <Txt size={14} weight={strong ? 'semibold' : 'regular'} color={color} style={styles.flex} selectable>
        {text}
      </Txt>
    </View>
  );
}

function ViewCard({ r, onClose }: { r: Restaurant; onClose: () => void }) {
  const rows: [string, string][] = [
    ['Owner', r.ownerName],
    ['Login', [r.username, r.email].filter(Boolean).join(' · ')],
    ['Phone', r.phone],
    ['Address', r.address],
    ['Website', r.website],
    ['GSTIN', r.gstin],
    ['Account', `${accessStatus(r).text} · ${r.mustChangePassword ? 'Password setup pending' : 'Owner password set'}`],
  ];
  return (
    <PopCard modal onDismiss={onClose} maxWidth={460}>
      {(close) => (
        <View style={styles.view}>
          <Serif size={22}>{r.name}</Serif>
          {rows
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <Txt key={label} size={15} selectable>
                <Txt size={15} weight="semibold">
                  {label}:{' '}
                </Txt>
                {value}
              </Txt>
            ))}
          <Button label="Close" accessibilityLabel="Close details" onPress={() => close(onClose)} />
        </View>
      )}
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    margin: -8,
  },
  cell: {
    padding: 8,
  },
  card: {
    flexGrow: 1,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  title: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 5,
  },
  details: {
    flexGrow: 1,
    gap: 8,
  },
  detail: {
    flexDirection: 'row',
    gap: 10,
  },
  detailIcon: {
    paddingTop: 2,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  view: {
    padding: 22,
    gap: 10,
  },
}));
