import { withManagementLock } from '../../components/ManagementLock';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { api, messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { CheckRow } from '../../components/manage/CheckRow';
import { EmptyText, ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { SecretCard, type Secret } from '../../components/manage/SecretCard';
import { TextField } from '../../components/manage/TextField';
import { ConfirmDialog, PopCard } from '../../components/PopCard';
import { Txt } from '../../components/Txt';
import { useProfile, type Permission } from '../../store/access';
import { currentToken } from '../../store/authStore';
import { showToast } from '../../store/toastStore';
import { colors, themedStyles } from '../../theme';

const PERMISSIONS: { key: Permission; label: string; detail: string }[] = [
  { key: 'billing', label: 'Billing & POS', detail: 'Take orders, check out and print bills' },
  { key: 'orders', label: 'Order management', detail: 'Change and cancel orders' },
  { key: 'payments', label: 'Payments', detail: 'Payments & bills page' },
  { key: 'menu', label: 'Menu management', detail: 'Dishes, prices and sold out' },
  { key: 'inventory', label: 'Inventory management', detail: 'Used by the first website only' },
  { key: 'purchases', label: 'Suppliers & purchases', detail: 'Used by the first website only' },
  { key: 'expenses', label: 'Expense tracking', detail: 'Used by the first website only' },
  { key: 'reports', label: 'Sales reports', detail: 'Reports page' },
];
const labelOf = (key: string) => PERMISSIONS.find((p) => p.key === key)?.label ?? key;

interface Staff {
  id: string;
  name: string;
  email: string;
  username: string;
  permissions: string[];
  active?: boolean;
  mustChangePassword?: boolean;
}

const call = <T,>(path: string, method?: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: unknown) =>
  api<T>(path, { method, body, token: currentToken() });

const passwordCard = (title: string, who: Pick<Staff, 'name' | 'username'>, password: string): Secret => ({
  title,
  lines: [who.name, `Username: ${who.username}`],
  label: 'Temporary password',
  value: password,
  note: 'They sign in with the username and this password, then choose their own.',
  message: `Craving Point POS\nUsername: ${who.username}\nTemporary password: ${password}`,
});

/** Separate sign-ins for staff, each with only the parts of the app that are ticked. */
function StaffScreen() {
  const [staff, setStaff] = useState<Staff[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Staff | 'new' | null>(null);
  const [asking, setAsking] = useState<{ staff: Staff; what: 'reset' | 'remove' } | null>(null);
  const [secret, setSecret] = useState<Secret | null>(null);

  const refresh = useCallback(
    () =>
      call<Staff[]>('/staff').then(
        (list) => {
          setStaff(list);
          setError(null);
        },
        (e) => setError(messageOf(e)),
      ),
    [],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** One change on the server, then the fresh list. */
  const run = async (work: () => Promise<void>) => {
    try {
      await work();
      await refresh();
    } catch (e) {
      showToast(messageOf(e));
    }
  };

  const pathOf = (s: Staff) => `/staff/${encodeURIComponent(s.id)}`;

  return (
    <ManageScreen title="Staff" subtitle="Own sign-in, only what you allow">
      <AppButton label="Add staff" onPress={() => setEditing('new')} />
      {error ? (
        <>
          <Notice bad text={error} />
          <AppButton label="Try again" variant="outline" onPress={() => void refresh()} />
        </>
      ) : null}
      {staff === null && !error ? <ActivityIndicator color={colors.red} size="large" /> : null}
      {staff?.length === 0 ? (
        <Panel>
          <EmptyText>No staff yet. Add one to give them their own sign-in.</EmptyText>
        </Panel>
      ) : null}

      {staff?.map((s) => (
        <Panel key={s.id}>
          <View style={styles.head}>
            <View style={styles.flex}>
              <Txt size={16} weight="semibold">
                {s.name}
              </Txt>
              <Txt size={13} color={colors.muted}>
                {s.username} · {s.email}
              </Txt>
            </View>
            <StatusTag staff={s} />
          </View>
          <Txt size={13} color={colors.muted}>
            {s.permissions.map(labelOf).join(', ') || 'No access'}
          </Txt>
          <View style={styles.actions}>
            <AppButton label="Access" variant="outline" height={44} fontSize={14} onPress={() => setEditing(s)} style={styles.action} />
            <AppButton
              label="New password"
              variant="outline"
              height={44}
              fontSize={14}
              onPress={() => setAsking({ staff: s, what: 'reset' })}
              style={styles.action}
            />
            <AppButton
              label={s.active === false ? 'Let in again' : 'Switch off'}
              variant="light"
              height={44}
              fontSize={14}
              onPress={() =>
                void run(async () => {
                  await call(pathOf(s), 'PATCH', { permissions: s.permissions, active: s.active === false });
                })
              }
              style={styles.action}
            />
            <AppButton
              label="Remove"
              variant="light"
              height={44}
              fontSize={14}
              onPress={() => setAsking({ staff: s, what: 'remove' })}
              style={styles.action}
            />
          </View>
        </Panel>
      ))}

      {editing ? (
        <StaffForm
          staff={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(created) => {
            setEditing(null);
            if (created) setSecret(created);
            else showToast('Access saved');
            void refresh();
          }}
        />
      ) : null}
      {asking ? (
        <ConfirmDialog
          title={asking.what === 'reset' ? `New password for ${asking.staff.name}?` : `Remove ${asking.staff.name}?`}
          message={
            asking.what === 'reset'
              ? 'The old password stops working at once and they are signed out.'
              : 'Their sign-in stops working at once. Orders they took stay.'
          }
          confirmLabel={asking.what === 'reset' ? 'Make a new password' : 'Remove'}
          cancelLabel="Cancel"
          onConfirm={() => {
            const { staff: s, what } = asking;
            setAsking(null);
            void run(async () => {
              if (what === 'remove') {
                await call(pathOf(s), 'DELETE');
              } else {
                const r = await call<{ temporaryPassword: string }>(`${pathOf(s)}/reset-password`, 'POST');
                setSecret(passwordCard('New password made', s, r.temporaryPassword));
              }
            });
          }}
          onCancel={() => setAsking(null)}
        />
      ) : null}
      {secret ? <SecretCard secret={secret} onClose={() => setSecret(null)} /> : null}
    </ManageScreen>
  );
}

function StatusTag({ staff }: { staff: Staff }) {
  const [text, color] =
    staff.active === false
      ? ['Off', colors.red]
      : staff.mustChangePassword
        ? ['Not signed in yet', colors.amber]
        : ['Active', colors.paid];
  return (
    <Txt size={12} weight="semibold" color={color}>
      {text}
    </Txt>
  );
}

/** Adds a staff member, or changes what one may do. */
function StaffForm({
  staff,
  onClose,
  onSaved,
}: {
  staff: Staff | null;
  onClose: () => void;
  onSaved: (created?: Secret) => void;
}) {
  const { features } = useProfile();
  // Parts the super admin switched off for this restaurant cannot be given to staff.
  const choices = PERMISSIONS.filter((p) => ['billing', 'orders', 'reports'].includes(p.key) || features?.[p.key] !== false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [permissions, setPermissions] = useState<string[]>(staff?.permissions ?? ['billing', 'orders']);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    if (!staff) {
      if (!name.trim()) return setError('Enter their name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
      if (!/^[A-Za-z0-9._-]{3,32}$/.test(username.trim())) {
        return setError('The username needs 3 to 32 letters, numbers, dots, dashes or underscores.');
      }
    }
    if (permissions.length === 0) return setError('Tick at least one thing they may do.');
    setBusy(true);
    setError(null);
    try {
      if (staff) {
        await call(`/staff/${encodeURIComponent(staff.id)}`, 'PATCH', { permissions, active: staff.active !== false });
        onSaved();
      } else {
        const r = await call<{ staff: Staff & { temporaryPassword: string } }>('/staff', 'POST', {
          name: name.trim(),
          email: email.trim(),
          username: username.trim(),
          permissions,
        });
        onSaved(passwordCard('Staff added', r.staff, r.staff.temporaryPassword));
      }
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <PopCard modal onDismiss={onClose} maxWidth={440}>
      {(close) => (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
          <Txt size={18} weight="semibold">
            {staff ? `What ${staff.name} may do` : 'Add staff'}
          </Txt>
          {staff ? null : (
            <>
              <TextField label="Name" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
              <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={120} />
              <TextField label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={32} />
            </>
          )}
          <View>
            {choices.map((p) => (
              <CheckRow
                key={p.key}
                label={p.label}
                detail={p.detail}
                checked={permissions.includes(p.key)}
                onChange={(on) => setPermissions((list) => (on ? [...list, p.key] : list.filter((k) => k !== p.key)))}
              />
            ))}
          </View>
          {error ? <Notice bad text={error} /> : null}
          <AppButton label={busy ? 'Saving…' : staff ? 'Save access' : 'Add staff'} onPress={save} disabled={busy} />
          <AppButton label="Cancel" variant="outline" onPress={() => close(onClose)} height={50} />
        </ScrollView>
      )}
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  action: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  form: {
    padding: 20,
    gap: 12,
  },
}));

export default withManagementLock(StaffScreen);
