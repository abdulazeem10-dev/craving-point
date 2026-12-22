import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState, Modal, Platform, View } from 'react-native';

import { accountKey, claimsOf, isPlatformToken, messageOf } from '../api/client';
import { askToken } from '../api/session';
import { currentToken, useAuthStore } from '../store/authStore';
import { checkIdle, recordActivity, resumeActivity, useIdleStore } from '../store/idleStore';
import { load, signOut, useDocStore } from '../sync/docStore';
import { colors, themedStyles } from '../theme';
import { AppButton } from './AppButton';
import { ClockLine } from './ClockLine';
import { Notice } from './manage/ManageScreen';
import { TextField } from './manage/TextField';
import { Txt } from './Txt';

const subscribe = (cb: () => void) => useIdleStore.persist.onFinishHydration(cb);
const hydrated = () => useIdleStore.persist.hasHydrated();

export function IdleGuard({ children }: { children: ReactNode }) {
  const token = useAuthStore(s => s.token);
  const locked = useIdleStore(s => s.locked);
  const ready = useSyncExternalStore(subscribe, hydrated, hydrated);
  useLayoutEffect(() => {
    if (token && !isPlatformToken(token) && ready) checkIdle();
  }, [token, ready]);
  useEffect(() => {
    if (!token || isPlatformToken(token) || !ready) return;
    checkIdle();
    const timer = setInterval(checkIdle, 1000);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') checkIdle();
    });
    const key = () => recordActivity();
    if (Platform.OS === 'web' && typeof window !== 'undefined') { window.addEventListener('keydown', key); window.addEventListener('pointerdown', key); window.addEventListener('wheel', key); }
    return () => {
      clearInterval(timer); sub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', key); window.removeEventListener('wheel', key); }
    };
  }, [token, ready]);
  return <View style={styles.flex} onTouchStart={recordActivity}>
    {children}
    {token && !isPlatformToken(token) && ready && (locked) ? <IdleScreen /> : null}
  </View>;
}

function IdleScreen() {
  const [signing, setSigning] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const unlock = async () => {
    const old = currentToken();
    const login = claimsOf(old)?.sub;
    if (!old || !login || !password || busy) return;
    setBusy(true); setError('');
    try {
      const result = await askToken(login, password);
      if (accountKey(result.token) !== accountKey(old) || currentToken() !== old) throw Error('Sign in with the same account.');
      const { remember, lastLogin, signIn } = useAuthStore.getState();
      if (result.mustChangePassword) throw Error('Your password must be changed. Sign out and sign in again to continue.');
      signIn(result.token, remember, lastLogin || login);
      if (useDocStore.getState().syncBlocked?.kind === 'auth') {
        useDocStore.setState({ syncBlocked: null });
        void load();
      }
      resumeActivity();
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  };
  return <Modal visible animationType="fade" onRequestClose={() => {}}>
    <View style={styles.screen}>
      <ClockLine />
      <Txt size={25} weight="bold">Screen locked</Txt>
      <Txt size={14} color={colors.muted}>Sign in to continue. Your current order is kept on this device.</Txt>
      {signing ? <>
        <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none"
          onSubmitEditing={() => void unlock()} />
        {error ? <Notice bad text={error} /> : null}
        <AppButton label={busy ? 'Signing in…' : 'Sign in'} disabled={busy || !password} onPress={() => void unlock()} />
      </> : <AppButton label="Sign in to unlock" onPress={() => setSigning(true)} />}
      <AppButton label="Sign out" variant="outline" disabled={busy} onPress={() => void signOut().then(done => { if (done) resumeActivity(); })} />
    </View>
  </Modal>;
}
const styles = themedStyles(() => ({
  flex: { flex: 1 },
  screen: { flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.bg },
}));
