import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';

import { api, messageOf } from '../api/client';
import { currentToken } from '../store/authStore';
import { useLockStore } from '../store/lockStore';
import { showToast } from '../store/toastStore';
import { load, signOut, useDocStore } from '../sync/docStore';
import { colors, themedStyles } from '../theme';
import { AppButton } from './AppButton';
import { AuthCard } from './AuthCard';
import { Notice } from './manage/ManageScreen';
import { TextField } from './manage/TextField';
import { Txt } from './Txt';

/* Screens that cover the whole app until something is settled. */

/** After signing in, until the restaurant's data is here. Offline with nothing saved it offers another try. */
export function LoadingCover() {
  const error = useDocStore((s) => s.loadError);
  const blocked = useDocStore((s) => s.syncBlocked);
  if (error || blocked) {
    return (
      <View style={styles.cover}>
        <AuthCard title="Could not open the restaurant" text={error ?? blocked?.message}>
          {error ? <AppButton label="Try again" onPress={() => void load()} /> : null}
          <AppButton label={blocked ? 'Sign in again' : 'Sign out'} variant={blocked ? 'solid' : 'outline'} onPress={() => void signOut()} />
        </AuthCard>
      </View>
    );
  }
  return (
    <View style={[styles.cover, styles.center]}>
      <ActivityIndicator color={colors.red} size="large" />
      <Txt size={14} color={colors.muted}>
        Opening your restaurant…
      </Txt>
    </View>
  );
}

const TITLE: Record<string, string> = {
  paid: 'Your subscription has ended',
  blocked: 'This account is paused',
};

/**
 * The trial or plan is over: the server refuses everything until it is active again. The owner can type the
 * activation code; staff see who to ask. Nothing is deleted.
 */
export function PlanLock() {
  const info = useLockStore((s) => s.info);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!info) return null;

  const phone = /\+?\d[\d\s-]{8,}\d/.exec(info.contact)?.[0].replace(/[\s-]/g, '');

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const activate = () =>
    run(async () => {
      await api('/subscription/activate', { method: 'POST', body: { code }, token: currentToken() });
      useLockStore.getState().clear();
      setCode('');
      await load();
      showToast('Plan activated. Welcome back!');
    });

  const again = () =>
    run(async () => {
      await load();
      if (useLockStore.getState().info) setError('Still locked. Ask for the activation code, or try again later.');
    });

  const leave = () =>
    run(async () => {
      await signOut();
      useLockStore.getState().clear();
    });

  return (
    <View style={styles.cover}>
      <AuthCard title={TITLE[info.plan] ?? 'Your free trial has ended'} text={info.message}>
        <Txt size={14}>Your data is safe. Everything comes back as soon as the plan is active.</Txt>
        {info.contact ? (
          <Pressable
            onPress={() => phone && Linking.openURL(`tel:${phone}`)}
            disabled={!phone}
            accessibilityRole={phone ? 'link' : 'text'}
            style={styles.contact}
          >
            <Txt size={13} weight="semibold" color={colors.red}>
              {info.plan === 'paid' ? 'To renew, contact' : 'To buy a subscription, contact'}
            </Txt>
            <Txt size={15} weight="semibold">
              {info.contact}
            </Txt>
          </Pressable>
        ) : null}
        {info.canActivate ? (
          <TextField
            label="Activation code"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            placeholder="XXXXX-XXXXX"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={20}
            onSubmitEditing={activate}
          />
        ) : (
          <Txt size={14}>Ask the restaurant owner to activate the plan.</Txt>
        )}
        {error ? <Notice bad text={error} /> : null}
        {info.canActivate ? (
          <AppButton
            label={busy ? 'Please wait…' : 'Activate'}
            onPress={activate}
            disabled={busy || code.replace(/[^A-Z0-9]/g, '').length < 10}
          />
        ) : null}
        <AppButton label="Check again" variant="outline" onPress={again} disabled={busy} />
        <AppButton label="Sign out" variant="light" onPress={leave} disabled={busy} />
      </AuthCard>
    </View>
  );
}

const styles = themedStyles(() => ({
  cover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  contact: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.redTint,
  },
}));
