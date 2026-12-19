import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { messageOf } from '../../api/client';
import { change, planStatus, platformApi, restaurantPath, usePlatform, type Restaurant } from '../../store/platformStore';
import { colors, themedStyles } from '../../theme';
import { plural } from '../../utils/format';
import { Chip, Notice } from '../manage/ManageScreen';
import { SecretCard, type Secret } from '../manage/SecretCard';
import { TextField } from '../manage/TextField';
import { ConfirmDialog, PopCard } from '../PopCard';
import { Txt } from '../Txt';
import { Button, Serif, toneColor } from './parts';

type Period = [days: number, label: string];

const PAID: Period[] = [
  [30, '1 month'],
  [90, '3 months'],
  [180, '6 months'],
  [365, '1 year'],
];
const CODE: Period[] = [
  [30, '1 month'],
  [90, '3 months'],
  [365, '1 year'],
  [0, 'Lifetime'],
];

type Action = { action: 'full' | 'block' } | { action: 'paid' | 'extend'; days: number };

interface Question {
  title: string;
  message: string;
  confirmLabel: string;
  body: Action;
  done: string;
}

/** Subscription of one restaurant: give days or a lifetime plan, make a code, extend the free trial, or block it. */
export function PlanSheet({ restaurant: r, onClose }: { restaurant: Restaurant; onClose: () => void }) {
  const [paid, setPaid] = useState('30');
  const [code, setCode] = useState('30');
  const [trial, setTrial] = useState('2');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<Question | null>(null);
  const [secret, setSecret] = useState<Secret | null>(null);
  const status = planStatus(r);
  const path = restaurantPath(r);

  const send = async (body: Action, done: string) => {
    if (busy) return;
    setAsking(null);
    setBusy(true);
    if (await change(() => platformApi(`${path}/subscription`, { method: 'PATCH', body }), done)) onClose();
    else setBusy(false);
  };

  const withDays = (text: string, min: number, then: (days: number) => void) => {
    const days = Number(text);
    const ok = text !== '' && Number.isInteger(days) && days >= min && days <= 3650;
    setError(ok ? null : `Enter the number of days (${min} to 3650).`);
    if (ok) then(days);
  };

  const makeCode = async (days: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const made = await platformApi<{ code: string; days: number }>(`${path}/activation-code`, {
        method: 'POST',
        body: { days },
      });
      setSecret({
        title: 'Activation code',
        lines: [r.name, made.days ? `Works once, for ${plural(made.days, 'day')}` : 'Works once, for a lifetime plan'],
        label: 'Code',
        value: made.code,
        note: 'The owner types it on the lock screen. A new code replaces this one.',
        message: `Activation code for ${r.name}: ${made.code}`,
      });
      void usePlatform
        .getState()
        .loadRestaurants()
        .catch(() => {});
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  return (
    <>
      <PopCard modal onDismiss={onClose} maxWidth={560}>
        {(close) => (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            <View>
              <Serif size={22}>Subscription · {r.name}</Serif>
              <Txt size={15} color={colors.muted}>
                Now:{' '}
                <Txt size={15} weight="semibold" color={toneColor(status.tone)}>
                  {status.text}
                </Txt>
              </Txt>
            </View>
            {error ? <Notice bad text={error} /> : null}
            <Section
              title="1. Give a subscription now"
              note="They paid: unlocks the app and website at once. Days are added after the current paid period ends."
            >
              <Periods label="Subscription length" list={PAID} value={paid} onChange={setPaid} />
              <Days label="Subscription days" value={paid} onChange={setPaid} />
              <View style={styles.wrap}>
                <Button
                  label="Give these days"
                  kind="primary"
                  disabled={busy}
                  onPress={() =>
                    withDays(paid, 1, (days) =>
                      setAsking({
                        title: 'Give subscription?',
                        message: `Give ${r.name} a subscription for ${plural(days, 'day')}? Their app unlocks straight away.`,
                        confirmLabel: 'Give subscription',
                        body: { action: 'paid', days },
                        done: `Subscription given for ${plural(days, 'day')}`,
                      }),
                    )
                  }
                />
                <Button
                  label="Lifetime (never ends)"
                  disabled={busy}
                  onPress={() =>
                    setAsking({
                      title: 'Give a lifetime plan?',
                      message: `Give ${r.name} a lifetime plan? Their app unlocks straight away and never ends.`,
                      confirmLabel: 'Give lifetime plan',
                      body: { action: 'full' },
                      done: 'Lifetime plan activated',
                    })
                  }
                />
              </View>
            </Section>
            <Section
              title="2. Activation code"
              note="A one-time code to send the owner (WhatsApp / call). They type it on the lock screen and the app goes live for the days you choose. A new code replaces the old one."
            >
              <Periods label="Code length" list={CODE} value={code} onChange={setCode} />
              <Days label="Days for the code (0 = lifetime)" value={code} onChange={setCode} />
              <View style={styles.wrap}>
                <Button
                  label="Generate code"
                  kind="primary"
                  disabled={busy}
                  onPress={() => withDays(code, 0, (days) => void makeCode(days))}
                />
              </View>
            </Section>
            <Section title="3. Free trial" note="Give more free days (from today if the trial already ended).">
              <Days label="Trial days" value={trial} onChange={setTrial} />
              <View style={styles.wrap}>
                <Button
                  label="Extend free trial"
                  disabled={busy}
                  onPress={() =>
                    withDays(trial, 1, (days) => void send({ action: 'extend', days }, `Trial extended by ${plural(days, 'day')}`))
                  }
                />
              </View>
            </Section>
            <Section
              title="4. Block now"
              note="Locks the app and website at once (for example, payment not received). Their data is kept. Unlock any time with option 1 or 2."
            >
              <View style={styles.wrap}>
                <Button
                  label="Block this restaurant"
                  kind="danger"
                  disabled={busy}
                  onPress={() =>
                    setAsking({
                      title: 'Block this restaurant?',
                      message: `Block ${r.name} now? Their app and website stop working until you unlock them. Their data is kept.`,
                      confirmLabel: 'Block now',
                      body: { action: 'block' },
                      done: 'Restaurant blocked',
                    })
                  }
                />
              </View>
            </Section>
            <Button label="Close" accessibilityLabel="Close subscription" onPress={() => close(onClose)} />
          </ScrollView>
        )}
      </PopCard>
      {asking ? (
        <ConfirmDialog
          title={asking.title}
          message={asking.message}
          confirmLabel={asking.confirmLabel}
          onConfirm={() => void send(asking.body, asking.done)}
          onCancel={() => setAsking(null)}
        />
      ) : null}
      {secret ? <SecretCard secret={secret} onClose={() => setSecret(null)} /> : null}
    </>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View>
        <Txt size={16} weight="semibold">
          {title}
        </Txt>
        <Txt size={14} color={colors.muted}>
          {note}
        </Txt>
      </View>
      {children}
    </View>
  );
}

interface DaysProps {
  label: string;
  value: string;
  onChange: (days: string) => void;
}

function Periods({ label, list, value, onChange }: DaysProps & { list: Period[] }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {list.map(([days, text]) => (
        <Chip key={days} label={text} selected={value === String(days)} onPress={() => onChange(String(days))} />
      ))}
    </View>
  );
}

function Days({ label, value, onChange }: DaysProps) {
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={(t) => onChange(t.replace(/\D/g, ''))}
      keyboardType="number-pad"
      maxLength={4}
    />
  );
}

const styles = themedStyles(() => ({
  body: {
    padding: 22,
    gap: 14,
  },
  section: {
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 13,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
}));
