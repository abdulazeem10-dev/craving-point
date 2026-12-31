import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { api, clearManagementProof, messageOf, setManagementProof } from '../api/client';
import { isOwner, useProfile } from '../store/access';
import { currentToken, useAuthStore } from '../store/authStore';
import { useDocStore } from '../sync/docStore';
import type { AppLockStatus } from '../sync/types';
import { ManageScreen, Notice } from './manage/ManageScreen';
import { PinKeypad } from './PinKeypad';

export interface UnlockResult {
  appLock: AppLockStatus;
  proof: string;
  expiresAt: number;
}
export const pinDigits = (s: string) => s.replace(/\D/g, '').slice(0, 6);
export function updateLockStatus(appLock: AppLockStatus) {
  useDocStore.setState(s => ({ profile: { ...s.profile, appLock } }));
}

type Grant = UnlockResult & { token: string };

/**
 * One grant for all the protected pages, so Admin's own pages (Bill header, Charges, Printer…) open without the PIN
 * again. It ends when no protected page is on screen any more, when the app goes to the background, or when the
 * server's time for it is up.
 */
const useGrantStore = create<{ grant: Grant | null }>()(() => ({ grant: null }));
let onScreen = 0;
let leaveTimer: ReturnType<typeof setTimeout> | undefined;
function endGrant() {
  const { grant } = useGrantStore.getState();
  if (grant) clearManagementProof(grant.proof);
  useGrantStore.setState({ grant: null });
}
AppState.addEventListener('change', state => { if (state === 'background') endGrant(); });

/** Children mount only after verification. Moving between protected pages keeps the grant. */
export function withManagementLock<T extends object>(Screen: ComponentType<T>) {
  return function ProtectedScreen(props: T) {
    const profile = useProfile();
    const token = useAuthStore(s => s.token);
    const lock = profile.appLock;
    const grant = useGrantStore(s => s.grant);
    const [pin, setPin] = useState('');
    const [next, setNext] = useState('');
    const [stage, setStage] = useState<'pin' | 'new' | 'confirm'>('pin');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const generation = useRef(0);
    const reset = useCallback(() => {
      generation.current++;
      setPin('');
      setNext('');
      setStage('pin');
      setError('');
      setBusy(false);
    }, []);
    useFocusEffect(useCallback(() => {
      onScreen++;
      clearTimeout(leaveTimer);
      return () => {
        onScreen--;
        reset();
        // The next protected page, if one is opening, arrives within a moment.
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(() => { if (onScreen <= 0) endGrant(); }, 400);
      };
    }, [reset]));
    useEffect(() => {
      if (!grant) return;
      const timer = setTimeout(endGrant, Math.max(0, grant.expiresAt - Date.now()));
      return () => clearTimeout(timer);
    }, [grant]);

    const enter = (value: string) => {
      if (busy) return;
      setError('');
      if (lock?.temporary && stage === 'pin') { setPin(value); setStage('new'); return; }
      if (lock?.temporary && stage === 'new') { setNext(value); setStage('confirm'); return; }
      if (lock?.temporary && value !== next) {
        setError('PINs did not match. Choose your new PIN again.'); setStage('new'); return;
      }
      void unlock(lock?.temporary ? pin : value, lock?.temporary ? next : undefined);
    };
    const unlock = async (entered: string, newPin?: string) => {
      if (!token) return;
      const request = ++generation.current;
      setBusy(true);
      try {
        const result = await api<UnlockResult>('/app-lock/unlock', {
          method: 'POST', token, body: { pin: entered, ...(newPin ? { newPin } : {}) },
        });
        if (request !== generation.current || currentToken() !== token) return;
        if (result.appLock.enabled && (!result.proof || result.expiresAt <= Date.now())) throw Error('Unable to unlock management. Try again.');
        updateLockStatus(result.appLock);
        if (result.proof) {
          setManagementProof(token, result.proof);
          useGrantStore.setState({ grant: { ...result, token } });
        }
        setPin(''); setNext(''); setStage('pin');
      } catch (e) {
        if (request === generation.current) { setError(messageOf(e)); setStage('pin'); setPin(''); setNext(''); }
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
        {setup && !isOwner(profile) ? <Notice bad text="Ask the restaurant admin to set the management PIN first." /> : <>
          <PinKeypad key={stage} busy={busy} onComplete={enter}
            title={setup ? stage === 'pin' ? 'Enter temporary PIN' : stage === 'new' ? 'Create your PIN' : 'Confirm your PIN' : 'Enter management PIN'}
            onBack={stage !== 'pin' ? () => { setStage(stage === 'confirm' ? 'new' : 'pin'); setError(''); } : undefined} />
          {error ? <Notice bad text={error} /> : null}
        </>}
      </ManageScreen>
    );
  };
}
