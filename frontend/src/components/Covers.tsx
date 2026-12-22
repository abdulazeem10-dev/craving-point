import { ActivityIndicator, Linking, Pressable, View } from 'react-native';

import { api } from '../api/client';
import { currentToken } from '../store/authStore';
import { useLockStore } from '../store/lockStore';
import { showToast } from '../store/toastStore';
import { load, signOut, useDocStore } from '../sync/docStore';
import { colors, themedStyles } from '../theme';
import { ActivationForm } from './ActivationForm';
import { AppButton } from './AppButton';
import { AuthCard } from './AuthCard';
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

/** Existing sessions also receive the activation screen when a subscription ends. */
export function PlanLock() {
  const info = useLockStore(s => s.info);
  if (!info) return null;
  return <View style={styles.cover}>
    <AuthCard title="Subscription inactive" text={info.message}>
      <Txt size={14}>Your data is kept while the subscription is inactive.</Txt>
      {info.contact ? <Pressable onPress={() => {
        const phone = /\+?\d[\d\s-]{8,}\d/.exec(info.contact)?.[0].replace(/[\s-]/g, '');
        if (phone) void Linking.openURL(`tel:${phone}`);
      }} style={styles.contact}>
        <Txt size={14} color={colors.red}>Contact your platform administrator</Txt>
        <Txt size={15}>{info.contact}</Txt>
      </Pressable> : null}
      {info.canActivate ? <ActivationForm onActivate={async code => {
        await api('/subscription/activate', { method: 'POST', body: { code }, token: currentToken() });
        useLockStore.getState().clear();
        await load();
        showToast('Subscription activated.');
      }} /> : <Txt size={14}>Ask the restaurant owner to activate the subscription.</Txt>}
      <AppButton label="Sign out" variant="outline" onPress={() => void signOut().then(done => {
        if (done) useLockStore.getState().clear();
      })} />
    </AuthCard>
  </View>;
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
