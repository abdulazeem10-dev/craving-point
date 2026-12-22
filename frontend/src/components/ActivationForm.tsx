import { useRef, useState } from 'react';

import { messageOf } from '../api/client';
import { AppButton } from './AppButton';
import { Notice } from './manage/ManageScreen';
import { TextField } from './manage/TextField';

export function ActivationForm({ onActivate }: { onActivate: (code: string) => Promise<void> }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const submit = async () => {
    if (submitting.current || code.replace(/[^A-Z0-9]/g, '').length !== 10) return;
    submitting.current = true;
    setBusy(true); setError('');
    try { await onActivate(code); }
    catch (e) { setError(messageOf(e)); }
    finally { submitting.current = false; setBusy(false); }
  };
  return <>
    <TextField label="Activation code" value={code} onChangeText={t => setCode(t.toUpperCase())}
      placeholder="XXXXX-XXXXX" autoCapitalize="characters" autoCorrect={false} maxLength={20}
      onSubmitEditing={() => void submit()} />
    {error ? <Notice bad text={error} /> : null}
    <AppButton label={busy ? 'Activating…' : 'Activate subscription'} onPress={() => void submit()}
      disabled={busy || code.replace(/[^A-Z0-9]/g, '').length !== 10} />
  </>;
}
