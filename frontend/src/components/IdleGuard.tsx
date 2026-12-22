import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';

import { accountKey, claimsOf, isPlatformToken, messageOf } from '../api/client';
import { askToken } from '../api/session';
import { currentToken, useAuthStore } from '../store/authStore';
import { checkIdle, recordActivity, resumeActivity, useIdleStore } from '../store/idleStore';
import { load, signOut, useDocStore } from '../sync/docStore';
import { colors, themedStyles } from '../theme';
import { useNow } from '../hooks/useNow';
import { AppButton } from './AppButton';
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
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('keydown', key);
      window.addEventListener('pointerdown', key);
      window.addEventListener('wheel', key);
    }
    return () => {
      clearInterval(timer); sub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('pointerdown', key);
        window.removeEventListener('wheel', key);
      }
    };
  }, [token, ready]);
  return <View style={styles.flex} onTouchStart={recordActivity}>
    {children}
    {token && !isPlatformToken(token) && ready && locked ? <IdleScreen /> : null}
  </View>;
}

function IdleScreen() {
  const [signing, setSigning] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const now = useNow(1000);
  const { width, height } = useWindowDimensions();
  const d = new Date(now);
  const time = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
  const date = `${d.getDate()} ${['January','February','March','April','May','June','July','August','September','October','November','December'][d.getMonth()]} ${d.getFullYear()}`;
  const clockSize = Math.max(28, Math.min(112, (width - 40) / 6.6, height / 4));
  useEffect(() => {
    if (signing || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const open = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      setSigning(true);
    };
    window.addEventListener('keydown', open, true);
    return () => window.removeEventListener('keydown', open, true);
  }, [signing]);

  const unlock = async () => {
    const old = currentToken();
    const login = claimsOf(old)?.sub;
    if (!old || !login || !password || busy) return;
    setBusy(true); setError('');
    try {
      const result = await askToken(login, password);
      if (accountKey(result.token) !== accountKey(old) || currentToken() !== old) throw Error('Sign in with the same account.');
      if (result.mustChangePassword || result.subscription?.locked) throw Error('Sign out and sign in again to continue.');
      const { remember, lastLogin, signIn } = useAuthStore.getState();
      signIn(result.token, remember, lastLogin || login);
      if (useDocStore.getState().syncBlocked?.kind === 'auth') {
        useDocStore.setState({ syncBlocked: null });
        void load();
      }
      resumeActivity();
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  };
  return <Modal visible animationType="none" onRequestClose={() => {}}>
    {signing ? <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.signIn}>
        <View style={styles.form}>
          <Txt size={24} weight="bold">Sign in</Txt>
          <Txt size={14} color={colors.muted}>Sign in to continue. Your current order is kept on this device.</Txt>
          <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none"
            autoComplete="current-password" onSubmitEditing={() => void unlock()} />
          {error ? <Notice bad text={error} /> : null}
          <AppButton label={busy ? 'Signing in…' : 'Sign in'} disabled={busy || !password} onPress={() => void unlock()} />
          <AppButton label="Sign out" variant="outline" disabled={busy} onPress={() => void signOut().then(done => { if (done) resumeActivity(); })} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView> : <Pressable style={styles.screen} onPress={() => setSigning(true)}
      accessibilityRole="button" accessibilityLabel="Screen locked. Tap to sign in.">
      <Txt size={clockSize} weight="bold" tabular align="center" adjustsFontSizeToFit numberOfLines={1}>{time}</Txt>
      <Txt size={Math.min(24, clockSize / 3)} color={colors.muted} align="center">{date}</Txt>
      <Txt size={22} weight="bold" align="center" style={{ marginTop: 16 }}>Screen locked</Txt>
      <Txt size={14} color={colors.muted} align="center">Sign in to continue. Your current order is kept on this device.</Txt>
    </Pressable>}
  </Modal>;
}
const styles = themedStyles(() => ({
  flex: { flex: 1 },
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 10, backgroundColor: colors.bg },
  signIn: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: colors.bg },
  form: { width: '100%', maxWidth: 420, gap: 16 },
}));
