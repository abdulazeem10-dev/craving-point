import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { messageOf, wakeServer } from '../api/client';
import { askToken, openSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { AuthCard } from '../components/AuthCard';
import { CheckRow } from '../components/manage/CheckRow';
import { Notice } from '../components/manage/ManageScreen';
import { TextField } from '../components/manage/TextField';
import { NewPassword } from '../components/NewPassword';
import { Txt } from '../components/Txt';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme';

/** Sign in for the owner, staff and the super admin. A first sign-in with a given password asks for an own one. */
export default function LoginScreen() {
  const [login, setLogin] = useState(() => useAuthStore.getState().lastLogin);
  const [remember, setRemember] = useState(() => useAuthStore.getState().remember);
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Signed in with a temporary password: it only works for choosing a new one. */
  const [setupToken, setSetupToken] = useState<string | null>(null);

  useEffect(wakeServer, []);

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [busy]);

  const signIn = async () => {
    if (busy) return;
    if (!login.trim() || !password) return setError('Enter your login and your password.');
    setBusy(true);
    setError(null);
    try {
      const answer = await askToken(login, password);
      if (answer.mustChangePassword) setSetupToken(answer.token);
      else await openSession(answer.token, remember, login);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  if (setupToken) {
    return (
      <AuthCard title="Choose your own password" text="The password you were given is only for the first sign-in.">
        <NewPassword
          token={setupToken}
          onDone={async (next) => {
            const answer = await askToken(login, next);
            await openSession(answer.token, remember, login);
          }}
        />
        <AppButton label="Back" variant="outline" onPress={() => setSetupToken(null)} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Sign in" text="Use the login of your restaurant.">
      <TextField
        label="Email, username or Restaurant ID"
        value={login}
        onChangeText={setLogin}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        keyboardType="email-address"
        icon="person"
      />
      <View style={{ gap: 4 }}>
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!shown}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          icon="lock"
          onSubmitEditing={signIn}
        />
        <Pressable
          onPress={() => setShown((s) => !s)}
          accessibilityRole="button"
          hitSlop={8}
          style={{ alignSelf: 'flex-end', paddingVertical: 4 }}
        >
          <Txt size={13} weight="semibold" color={colors.red}>
            {shown ? 'Hide password' : 'Show password'}
          </Txt>
        </Pressable>
      </View>
      <CheckRow label="Keep me signed in on this device" checked={remember} onChange={setRemember} />
      {error ? <Notice bad text={error} /> : null}
      {slow ? (
        <Txt size={13} color={colors.muted}>
          Waking up the server. The first sign-in after a quiet time can take a minute.
        </Txt>
      ) : null}
      <AppButton label={busy ? 'Signing in…' : 'Sign in'} onPress={signIn} disabled={busy} />
    </AuthCard>
  );
}
