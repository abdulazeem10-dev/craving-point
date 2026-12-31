import { useState } from 'react';

import { api, messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { pinDigits, updateLockStatus, withManagementLock, type UnlockResult } from '../../components/ManagementLock';
import { ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { useProfile } from '../../store/access';
import { currentToken } from '../../store/authStore';
import { showToast } from '../../store/toastStore';

/** Admin → Management PIN: the PIN that opens Admin and the other protected pages. */
function PinScreen() {
  const profile = useProfile();
  const [pin, setPin] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    if (![4, 6].includes(pin.length) || ![4, 6].includes(next.length) || next !== confirm || pin === next) {
      setError('Enter your current PIN and a different, matching 4 or 6 digit new PIN.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await api<UnlockResult>('/app-lock/unlock', { method: 'POST', token: currentToken(), body: { pin, newPin: next } });
      updateLockStatus(result.appLock);
      setPin('');
      setNext('');
      setConfirm('');
      showToast('Management PIN changed. Enter the new PIN to continue.');
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ManageScreen title="Management PIN" subtitle="Admin · opens the protected pages" fallback="/manage/settings" maxWidth={540}>
      {profile.appLock?.enabled ? (
        <Panel title="Change the PIN" note="Change the PIN used to open protected screens.">
          <TextField label="Current PIN" value={pin} onChangeText={(v) => setPin(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
          <TextField label="New PIN" value={next} onChangeText={(v) => setNext(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
          <TextField label="Confirm new PIN" value={confirm} onChangeText={(v) => setConfirm(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
          {error ? <Notice bad text={error} /> : null}
          <AppButton label={busy ? 'Saving…' : 'Save PIN'} disabled={busy} onPress={() => void save()} />
        </Panel>
      ) : (
        <Panel
          title="App lock is off"
          note="App lock is disabled for this restaurant. A platform admin can enable it under Organizations → Edit restaurant → App lock."
        >
          <Notice text="Once enabled, use the temporary PIN from the platform admin to create your own PIN." />
        </Panel>
      )}
    </ManageScreen>
  );
}

export default withManagementLock(PinScreen);
