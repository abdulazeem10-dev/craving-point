import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { messageOf } from '../../api/client';
import { Chip, EmptyText, Notice } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { ColorField } from '../../components/platform/ColorField';
import { textOn } from '../../components/platform/look';
import { Badge, Button, Card, LogoMark, Page, useWide } from '../../components/platform/parts';
import { useOwnerPassword } from '../../components/platform/useOwnerPassword';
import { Txt } from '../../components/Txt';
import { useAuthStore } from '../../store/authStore';
import {
  accessStatus,
  DEFAULT_SETTINGS,
  platformApi,
  usePlatform,
  type PlatformSettings,
  type Status,
} from '../../store/platformStore';
import { showToast } from '../../store/toastStore';
import { colors, themedStyles } from '../../theme';
import { pickLogo } from '../../utils/photo';

/** Owner sign-ins, the name, logo and colours of these pages, and the super admin's password. */
export default function PlatformSettingsScreen() {
  const settings = usePlatform((s) => s.settings) ?? DEFAULT_SETTINGS;
  return (
    <Page title="Platform settings" note="Manage restaurant owner accounts, platform appearance, and security.">
      <Accounts />
      <Customization settings={settings} />
      <Password />
    </Page>
  );
}

const COLUMNS = [{ flex: 3 }, { flex: 2.5 }, { flex: 1.4 }, { width: 150 }];

function Accounts() {
  const restaurants = usePlatform((s) => s.restaurants);
  const { askReset, dialogs } = useOwnerPassword();
  const wide = useWide();
  return (
    <Card
      title="Admin accounts"
      note="Restaurant owner login accounts and first sign-in status."
      action={<Button label="+ Add restaurant" kind="primary" onPress={() => router.push('/platform/restaurant')} />}
    >
      {restaurants.length === 0 ? <EmptyText>No restaurant admin accounts yet.</EmptyText> : null}
      <View>
        {wide && restaurants.length ? (
          <View style={[styles.row, styles.tableHead]}>
            {['RESTAURANT', 'OWNER ADMIN', 'ACCESS', 'ACTION'].map((h, i) => (
              <Txt key={h} size={12} weight="bold" color={colors.muted} style={COLUMNS[i]}>
                {h}
              </Txt>
            ))}
          </View>
        ) : null}
        {restaurants.map((r) => {
          const now = accessStatus(r);
          const access: Status = now.tone === 'good' && r.mustChangePassword ? { text: 'Setup pending', tone: 'warn' } : now;
          return (
            <View key={r.id} style={[styles.account, wide && styles.row]}>
              <View style={wide && COLUMNS[0]}>
                <Txt size={15} weight="semibold">
                  {r.name}
                </Txt>
                <Txt size={12} color={colors.muted} selectable>
                  {r.id}
                </Txt>
              </View>
              <View style={wide && COLUMNS[1]}>
                <Txt size={14}>{r.ownerName}</Txt>
                <Txt size={13} color={colors.muted} selectable>
                  {r.email}
                </Txt>
              </View>
              <View style={[styles.start, wide && COLUMNS[2]]}>
                <Badge {...access} />
              </View>
              <View style={wide && COLUMNS[3]}>
                <Button small label="Reset password" accessibilityLabel={`Reset password of ${r.name}`} onPress={() => askReset(r)} />
              </View>
            </View>
          );
        })}
      </View>
      {dialogs}
    </Card>
  );
}

const LOGOS: { key: PlatformSettings['logoMode']; label: string }[] = [
  { key: 'text', label: 'Logo text' },
  { key: 'initials', label: 'Application initials' },
  { key: 'image', label: 'Upload image' },
  { key: 'none', label: 'No logo mark' },
];

const COLORS: { key: 'primary' | 'sidebar' | 'accent' | 'button'; label: string }[] = [
  { key: 'primary', label: 'Primary color' },
  { key: 'sidebar', label: 'Sidebar color' },
  { key: 'accent', label: 'Accent color' },
  { key: 'button', label: 'Button color' },
];

function Customization({ settings }: { settings: PlatformSettings }) {
  const wide = useWide();
  const [form, setForm] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Goes up with every save, so the colour fields start again from the saved values. */
  const [round, setRound] = useState(0);
  const set = (part: Partial<PlatformSettings>) => setForm((f) => ({ ...f, ...part }));

  const save = async (next: PlatformSettings) => {
    if (busy) return;
    const body = {
      ...next,
      name: next.name.trim(),
      logoText: next.logoText.trim(),
      supportContact: next.supportContact?.trim() ?? '',
    };
    if (!body.name) return setError('Enter an application name.');
    if (body.logoMode === 'image' && !body.logoImage) return setError('Choose a logo image, or another logo style.');
    setBusy(true);
    setError(null);
    try {
      const saved = await platformApi<PlatformSettings>('/settings', { method: 'PUT', body });
      usePlatform.setState({ settings: saved });
      setForm(saved);
      setRound((n) => n + 1);
      showToast('Platform appearance saved');
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  const chooseLogo = async () => {
    try {
      const logoImage = await pickLogo();
      if (logoImage) set({ logoImage });
    } catch (e) {
      setError(messageOf(e));
    }
  };

  return (
    <Card
      title="Platform customization"
      note="Customize the application name, logo, and colors for platform administrators."
    >
      <TextField label="Application name" value={form.name} onChangeText={(name) => set({ name })} maxLength={60} />
      <View style={styles.tight}>
        <TextField
          label="Contact shown when a trial ends"
          optional
          value={form.supportContact ?? ''}
          onChangeText={(supportContact) => set({ supportContact })}
          placeholder="Call / WhatsApp 98765 43210"
          maxLength={120}
        />
        <Txt size={13} color={colors.muted}>
          Restaurants see this on the “trial ended” screen, to buy the full plan.
        </Txt>
      </View>
      <View style={styles.tight}>
        <Txt size={13} weight="semibold">
          Logo style
        </Txt>
        <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Logo style">
          {LOGOS.map((l) => (
            <Chip key={l.key} label={l.label} selected={form.logoMode === l.key} onPress={() => set({ logoMode: l.key })} />
          ))}
        </View>
      </View>
      {form.logoMode === 'text' ? (
        <TextField label="Logo text" value={form.logoText} onChangeText={(logoText) => set({ logoText })} maxLength={8} />
      ) : null}
      {form.logoMode === 'image' ? (
        <View style={styles.wrap}>
          <Button label={form.logoImage ? 'Choose another image' : 'Choose image'} onPress={() => void chooseLogo()} />
        </View>
      ) : null}
      <View key={round} style={styles.colors}>
        {COLORS.map((c) => (
          <View key={c.key} style={styles.color}>
            <ColorField label={c.label} value={form[c.key]} onChange={(hex) => set({ [c.key]: hex })} />
          </View>
        ))}
      </View>
      <View style={styles.preview}>
        <Txt size={13} weight="semibold" color={colors.muted}>
          Live color preview
        </Txt>
        <View style={[styles.window, wide && styles.windowWide]}>
          <View style={[styles.previewSide, { backgroundColor: form.sidebar, borderRightColor: form.accent }]}>
            <LogoMark settings={form} />
            <Txt size={13} weight="bold" color={textOn(form.sidebar)}>
              Dashboard
            </Txt>
          </View>
          <View style={[styles.previewBody, wide && styles.flex]}>
            <View style={styles.flex}>
              <Txt size={14} weight="bold">
                {form.name || DEFAULT_SETTINGS.name}
              </Txt>
              <Txt size={13} color={colors.muted}>
                Platform administrator screen
              </Txt>
            </View>
            <View style={[styles.previewButton, { backgroundColor: form.button }]}>
              <Txt size={13} weight="semibold" color={textOn(form.button)}>
                Preview button
              </Txt>
            </View>
          </View>
        </View>
      </View>
      {error ? <Notice bad text={error} /> : null}
      <View style={[styles.wrap, styles.end]}>
        <Button label={busy ? 'Saving…' : 'Save appearance'} kind="primary" disabled={busy} onPress={() => void save(form)} />
        <Button
          label="Reset defaults"
          disabled={busy}
          onPress={() => void save({ ...DEFAULT_SETTINGS, supportContact: settings.supportContact })}
        />
      </View>
    </Card>
  );
}

function Password() {
  const email = usePlatform((s) => s.email);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (busy) return;
    if (!current) return setError('Enter your current password.');
    if ([...next].length < 12) return setError('Use at least 12 characters.');
    if (next !== again) return setError('New password and confirmation do not match.');
    setBusy(true);
    setError(null);
    try {
      await platformApi('/password', { method: 'POST', body: { currentPassword: current, newPassword: next } });
      showToast('Password updated. Please sign in with your new password.');
      useAuthStore.getState().clear();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  const field = (label: string, value: string, onChange: (v: string) => void, kind: 'current-password' | 'new-password') => (
    <TextField
      label={label}
      value={value}
      onChangeText={onChange}
      secureTextEntry
      autoCapitalize="none"
      autoComplete={kind}
      maxLength={72}
    />
  );
  return (
    <Card
      title="Change super admin password"
      note={`Signed in as ${email || 'Platform admin'}. Choose a new password with at least 12 characters.`}
    >
      {field('Current password', current, setCurrent, 'current-password')}
      {field('New password', next, setNext, 'new-password')}
      {field('Confirm new password', again, setAgain, 'new-password')}
      {error ? <Notice bad text={error} /> : null}
      <View style={styles.wrap}>
        <Button
          label={busy ? 'Saving…' : 'Update super admin password'}
          kind="primary"
          disabled={busy}
          onPress={() => void save()}
        />
      </View>
    </Card>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  start: {
    alignItems: 'flex-start',
  },
  tight: {
    gap: 6,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  end: {
    justifyContent: 'flex-end',
  },
  tableHead: {
    gap: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.trackSoft,
  },
  account: {
    gap: 14,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  colors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  color: {
    flexGrow: 1,
    flexBasis: 130,
  },
  preview: {
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.trackSoft,
  },
  window: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  windowWide: {
    flexDirection: 'row',
  },
  previewSide: {
    gap: 10,
    padding: 14,
    minWidth: 140,
    borderRightWidth: 3,
  },
  previewBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  previewButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
}));
