import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, View } from 'react-native';

import { api, messageOf, wakeServer } from '../api/client';
import { askToken, openSession, type LoginAnswer } from '../api/session';
import { ActivationForm } from '../components/ActivationForm';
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
  const signingIn = useRef(false);
  const [error, setError] = useState<string | null>(null);
  /** Signed in with a temporary password: it only works for choosing a new one. */
  const [setupToken, setSetupToken] = useState<string | null>(null);
  const [activation, setActivation] = useState<LoginAnswer | null>(null);

  const finishSignIn = async (answer: LoginAnswer) => {
    if (answer.subscription?.locked) setActivation(answer);
    else if (answer.mustChangePassword) setSetupToken(answer.token);
    else await openSession(answer.token, remember, login);
  };

  useEffect(wakeServer, []);

  const signIn = async () => {
    if (signingIn.current) return;
    if (!login.trim() || !password) return setError('Enter your login and your password.');
    signingIn.current = true;
    setBusy(true);
    setError(null);
    Keyboard.dismiss();
    try {
      const answer = await askToken(login, password);
      await finishSignIn(answer);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      signingIn.current = false;
      setBusy(false);
    }
  };

  if (activation) {
    return <AuthCard title="Activate subscription" text="Your subscription is inactive or has ended. Enter the code provided by your platform administrator.">
      {activation.role === 'restaurant_admin' ? <ActivationForm onActivate={async code => {
        await api('/subscription/activate', { method: 'POST', token: activation.token, body: { code } });
        setActivation(null);
        if (activation.mustChangePassword) setSetupToken(activation.token);
        else await openSession(activation.token, remember, login);
      }} /> : <Txt size={14}>Ask the restaurant owner to activate the subscription.</Txt>}
      <AppButton label="Back to sign in" variant="outline" onPress={() => {
        void api('/auth/logout', { method: 'POST', token: activation.token }).catch(() => {});
        setActivation(null);
      }} />
    </AuthCard>;
  }

  if (setupToken) {
    return (
      <AuthCard title="Choose your own password" text="The password you were given is only for the first sign-in.">
        <NewPassword
          token={setupToken}
          onDone={async (next) => {
            const answer = await askToken(login, next);
            await finishSignIn(answer);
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
      <AppButton
        label={busy ? 'Signing in…' : 'Sign in'}
        onPress={signIn}
        disabled={busy}
        accessibilityState={{ busy, disabled: busy }}
        left={busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : undefined}
      />
    </AuthCard>
  );
}
