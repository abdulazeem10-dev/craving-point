import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { AppState, Keyboard } from 'react-native';

import { api, clearManagementProof, messageOf, setManagementProof } from '../api/client';
import { isOwner, useProfile } from '../store/access';
import { currentToken, useAuthStore } from '../store/authStore';
import { useDocStore } from '../sync/docStore';
import type { AppLockStatus } from '../sync/types';
import { AppButton } from './AppButton';
import { ManageScreen, Notice, Panel } from './manage/ManageScreen';
import { TextField } from './manage/TextField';

export interface UnlockResult {
  appLock: AppLockStatus;
  proof: string;
  expiresAt: number;
}
export const pinDigits = (s: string) => s.replace(/\D/g, '').slice(0, 6);
export function updateLockStatus(appLock: AppLockStatus) {
  useDocStore.setState(s => ({ profile: { ...s.profile, appLock } }));
}

/** Each visit gets its own grant. Children mount only after verification. */
export function withManagementLock<T extends object>(Screen: ComponentType<T>) {
  return function ProtectedScreen(props: T) {
    const profile = useProfile();
    const token = useAuthStore(s => s.token);
    const lock = profile.appLock;
    const [grant, setGrant] = useState<(UnlockResult & { token: string }) | null>(null);
    const [pin, setPin] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const grantRef = useRef<UnlockResult | null>(null);
    const generation = useRef(0);
    const reset = useCallback(() => {
      generation.current++;
      if (grantRef.current) clearManagementProof(grantRef.current.proof);
      grantRef.current = null;
      setGrant(null);
      setPin('');
      setNext('');
      setConfirm('');
      setError('');
      setBusy(false);
    }, []);
    useFocusEffect(useCallback(() => {
      const sub = AppState.addEventListener('change', state => {
        if (state === 'background') reset();
      });
      return () => { sub.remove(); reset(); };
    }, [reset]));
    useEffect(() => {
      if (!grant) return;
      const timer = setTimeout(reset, Math.max(0, grant.expiresAt - Date.now()));
      return () => clearTimeout(timer);
    }, [grant, reset]);

    const unlock = async () => {
      if (busy || !token) return;
      if (pin.length !== 6 || (lock?.temporary && (next.length !== 6 || next !== confirm))) {
        setError(lock?.temporary ? 'Enter the temporary PIN and matching six-digit new PIN.' : 'Enter your six-digit PIN.');
        return;
      }
      const request = ++generation.current;
      setBusy(true);
      setError('');
      try {
        const result = await api<UnlockResult>('/app-lock/unlock', {
          method: 'POST', token, body: { pin, ...(lock?.temporary ? { newPin: next } : {}) },
        });
        if (request !== generation.current || currentToken() !== token) return;
        if (result.appLock.enabled && (!result.proof || result.expiresAt <= Date.now())) throw Error('Unable to unlock management. Try again.');
        updateLockStatus(result.appLock);
        if (result.proof) {
          setManagementProof(token, result.proof);
          grantRef.current = result;
          setGrant({ ...result, token });
        }
        setPin(''); setNext(''); setConfirm('');
        Keyboard.dismiss();
      } catch (e) {
        if (request === generation.current) setError(messageOf(e));
      } finally {
        if (request === generation.current) setBusy(false);
      }
    };
    if (!lock?.enabled || (grant && grant.token === token && grant.appLock.version === lock.version && grant.expiresAt > Date.now())) {
      return <Screen {...props} />;
    }
    const setup = lock.temporary;
    return (
      <ManageScreen title="App lock" subtitle="Management access">
        <Panel title={setup ? 'Set your management PIN' : 'Enter management PIN'}
          note={setup ? 'The restaurant admin must replace the temporary PIN before management can be opened.' : 'Enter the six-digit PIN to open this screen.'}>
          {setup && !isOwner(profile) ? null : <>
            <TextField label={setup ? 'Temporary PIN' : 'Management PIN'} value={pin} onChangeText={v => setPin(pinDigits(v))}
              keyboardType="number-pad" secureTextEntry maxLength={6} />
            {setup ? <>
              <TextField label="New PIN" value={next} onChangeText={v => setNext(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
              <TextField label="Confirm new PIN" value={confirm} onChangeText={v => setConfirm(pinDigits(v))} keyboardType="number-pad" secureTextEntry maxLength={6} />
            </> : null}
            {error ? <Notice bad text={error} /> : null}
            <AppButton label={busy ? 'Checking PIN…' : setup ? 'Set PIN and continue' : 'Unlock'} disabled={busy} onPress={() => void unlock()} />
          </>}
          <AppButton label="Back to billing" variant="outline" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        </Panel>
      </ManageScreen>
    );
  };
}
