import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { isOwner, useProfile } from '../store/access';
import { discardLocalChanges, saveNow, signOut, useDocStore } from '../sync/docStore';
import { colors, radius, themedStyles } from '../theme';
import { plural } from '../utils/format';
import { AppButton } from './AppButton';
import { ConfirmDialog } from './PopCard';
import { Txt } from './Txt';

/** Things the counter must know, above the cards on Home. Draws nothing when all is well. */
export function HomeNotices() {
  const profile = useProfile();
  const blocked = useDocStore((s) => s.syncBlocked);
  const storageError = useDocStore((s) => s.storageError);
  const pending = useDocStore((s) => s.pendingSync);
  const [discarding, setDiscarding] = useState(false);
  const plan = profile.subscription;
  const backup = profile.backupHealth;
  const days = plan?.daysLeft ?? Infinity;
  const ending = plan != null && !plan.locked && (plan.plan === 'trial' || (plan.plan === 'paid' && days <= 5)) && Number.isFinite(days);

  return (
    <>
      {storageError && pending ? (
        <NoticeBox text={storageError} tone="bad">
          <AppButton label="Try saving again" height={44} fontSize={14} onPress={() => void saveNow()} />
        </NoticeBox>
      ) : null}
      {blocked ? (
        <NoticeBox text={blocked.message} tone="bad">
          <AppButton
            label={blocked.kind === 'auth' ? 'Sign in again' : 'Drop the changes on this device'}
            height={44}
            fontSize={14}
            onPress={() => (blocked.kind === 'auth' ? void signOut() : setDiscarding(true))}
          />
        </NoticeBox>
      ) : null}
      {ending ? (
        <NoticeBox
          tone={days <= 1 ? 'bad' : 'warn'}
          text={`${plan.plan === 'trial' ? 'Free trial' : 'Subscription'}: ${days <= 0 ? 'ends today' : `${plural(days, 'day')} left`}. ${
            isOwner(profile)
              ? `After that the app stops until it is ${plan.plan === 'trial' ? 'bought' : 'renewed'}. Your data stays safe.${
                  plan.contact ? ` Contact: ${plan.contact}` : ''
                }`
              : 'Tell the restaurant owner.'
          }`}
        />
      ) : null}
      {isOwner(profile) && backup && !backup.ok ? (
        <NoticeBox text={backup.message ?? 'The daily backup is not working.'} tone="warn">
          <AppButton label="Open Backup" variant="outline" height={44} fontSize={14} onPress={() => router.push('/manage/backup')} />
        </NoticeBox>
      ) : null}
      {discarding ? (
        <ConfirmDialog
          title="Drop the changes on this device?"
          message="The server refused them. The latest data from the server replaces what is here."
          confirmLabel="Drop them"
          cancelLabel="Keep them for now"
          onConfirm={() => {
            setDiscarding(false);
            void discardLocalChanges();
          }}
          onCancel={() => setDiscarding(false)}
        />
      ) : null}
    </>
  );
}

function NoticeBox({ text, tone, children }: { text: string; tone: 'bad' | 'warn'; children?: React.ReactNode }) {
  const bad = tone === 'bad';
  return (
    <View style={[styles.box, { backgroundColor: bad ? colors.redTint : colors.amberTint }]} accessibilityRole="alert">
      <Txt size={13} weight="medium" color={bad ? colors.red : colors.amber}>
        {text}
      </Txt>
      {children}
    </View>
  );
}

const styles = themedStyles(() => ({
  box: {
    gap: 10,
    padding: 14,
    borderRadius: radius.card,
  },
}));
