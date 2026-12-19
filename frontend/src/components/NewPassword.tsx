import { useState } from 'react';

import { api, messageOf } from '../api/client';
import { AppButton } from './AppButton';
import { Notice } from './manage/ManageScreen';
import { TextField } from './manage/TextField';

const MIN = 12;

/**
 * Chooses a new password. The server then ends every sign-in of this account, so `onDone` gets the password to sign
 * in again with.
 */
export function NewPassword({ token, onDone }: { token: string | null; onDone: (password: string) => Promise<void> }) {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    if ([...password].length < MIN) return setError(`Use at least ${MIN} characters.`);
    if (password !== again) return setError('The two passwords are not the same.');
    setBusy(true);
    setError(null);
    try {
      await api('/auth/change-password', { method: 'POST', body: { password }, token });
      await onDone(password);
      setPassword('');
      setAgain('');
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        placeholder={`At least ${MIN} characters`}
        secureTextEntry
        autoComplete="new-password"
        autoCapitalize="none"
        maxLength={72}
      />
      <TextField
        label="Type it again"
        value={again}
        onChangeText={setAgain}
        secureTextEntry
        autoComplete="new-password"
        autoCapitalize="none"
        maxLength={72}
        onSubmitEditing={save}
      />
      {error ? <Notice bad text={error} /> : null}
      <AppButton label={busy ? 'Saving…' : 'Save password'} onPress={save} disabled={busy} />
    </>
  );
}
