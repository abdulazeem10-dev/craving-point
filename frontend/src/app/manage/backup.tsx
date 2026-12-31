import { withManagementLock } from '../../components/ManagementLock';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Keyboard, Linking, Platform, Switch, View } from 'react-native';

import { api, messageOf } from '../../api/client';
import { AppButton } from '../../components/AppButton';
import { Icon } from '../../components/Icon';
import { ManageScreen, Notice, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { ConfirmDialog } from '../../components/PopCard';
import { Txt } from '../../components/Txt';
import { currentToken } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import { colors } from '../../theme';
import {
  createBackup,
  ordersCsv,
  ordersLost,
  readBackup,
  restoreBackup,
  undoCopyAt,
  undoRestore,
  type PickedBackup,
} from '../../utils/backup';
import { backupFolder, chooseBackupFolder, forgetBackupFolder, hasFolders, saveToFolder } from '../../utils/backupFolder';
import { pickTextFile, readTextAt, saveTextFile } from '../../utils/files';
import { formatDate, formatTime, plural } from '../../utils/format';

interface Result {
  text: string;
  bad?: boolean;
}

const when = (ms: number) => `${formatDate(ms)}, ${formatTime(ms)}`;

/** The nightly email from the server, backup files, and restoring one. */
function BackupScreen() {
  return (
    <ManageScreen title="Google Sheets & Backup" subtitle="Copies of everything, outside the server">
      <SchedulePanel />
      <EmailPanel />
      <DrivePanel />
      <FilePanel />
      {hasFolders ? <FolderPanel /> : null}
      <RestorePanel />
    </ManageScreen>
  );
}

interface DriveStatus {
  serverReady: boolean;
  connected: boolean;
  gmailReady: boolean;
  lastSentAt: string | null;
  lastError: string;
  sheet?: { enabled: boolean; url: string; lastSentAt: string | null; lastError: string };
}

/** The daily sales sheet in the restaurant's Google Drive, one row per day. */
function SalesSheet({ status, onStatus }: { status: DriveStatus; onStatus: (s: DriveStatus) => void }) {
  const sheet = status.sheet ?? { enabled: false, url: '', lastSentAt: null, lastError: '' };
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const toggle = async (enabled: boolean) => {
    setBusy(true);
    setResult(null);
    try {
      onStatus(await api<DriveStatus>('/backup/drive/sheet', { method: 'PUT', token: currentToken(), body: { enabled } }));
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setBusy(false);
    }
  };
  const update = async () => {
    setBusy(true);
    setResult(null);
    try {
      await api('/backup/drive/sheet/send-now', { method: 'POST', token: currentToken() });
      onStatus(await api<DriveStatus>('/backup/drive', { token: currentToken() }));
      setResult({ text: 'Sales sheet updated in your Google Drive.' });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setBusy(false);
    }
  };
  const last = sheet.lastSentAt ? Date.parse(sheet.lastSentAt) : 0;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Txt size={15} weight="semibold">Google Sheets sales sheet</Txt>
          <Txt size={12} color={sheet.lastError ? colors.red : colors.muted}>
            {sheet.lastError || (last ? `Updated ${when(last)}. Updated every night with the backup.` : 'One row per day: bills, sales by order type, Cash and UPI. Updated every night.')}
          </Txt>
        </View>
        <Switch accessibilityLabel="Google Sheets sales sheet" value={sheet.enabled} disabled={busy}
          onValueChange={(on) => void toggle(on)} trackColor={{ true: colors.red }} />
      </View>
      {result ? <Notice {...result} /> : null}
      {sheet.enabled ? <AppButton label={busy ? 'Working…' : 'Update sales sheet now'} variant="outline" onPress={() => void update()} disabled={busy} /> : null}
      {sheet.url ? <AppButton label="Open sales sheet" variant="light" height={44} fontSize={14} onPress={() => void Linking.openURL(sheet.url)} /> : null}
    </>
  );
}

function DrivePanel() {
  const [status, setStatus] = useState<DriveStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [authorizationUrl, setAuthorizationUrl] = useState('');
  const refresh = useCallback(async () => {
    try {
      const next = await api<DriveStatus>('/backup/drive', { token: currentToken() });
      setStatus(next);
      if (next.connected) setAuthorizationUrl('');
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(refresh);
    const sub = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const connect = async () => {
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      const { url } = await api<{ url: string }>('/backup/drive/connect', { method: 'POST', token: currentToken() });
      setAuthorizationUrl(url);
      if (Platform.OS !== 'web') await Linking.openURL(url);
      setResult({ text: 'Authorize your Google account, then return here and refresh the connection status.' });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setBusy(false);
    }
  };
  const send = async () => {
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      await api('/backup/drive/send-now', { method: 'POST', token: currentToken() });
      await refresh();
      setResult({ text: 'Backup saved to your Google Drive.' });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setBusy(false);
    }
  };
  const last = status?.lastSentAt ? Date.parse(status.lastSentAt) : 0;
  return (
    <Panel title="Every night to Google Drive" note="Connect once. The server saves a daily backup to your Drive, even with the app closed.">
      {status && !status.serverReady ? <Notice bad text="Google Drive is awaiting server configuration." /> : null}
      {status?.connected ? (
        <Txt size={13} color={status.lastError ? colors.red : colors.muted}>
          {last ? `Last saved ${when(last)}.` : 'Connected. No backup saved yet.'}
          {status.lastError ? ` ${status.lastError}` : ''}
        </Txt>
      ) : null}
      {status?.connected && !status.gmailReady ? <Notice bad text="Reconnect and allow Gmail sending to enable automatic email backups." /> : null}
      {result ? <Notice {...result} /> : null}
      {authorizationUrl ? <AppButton label="Open Google authorization" onPress={() => void Linking.openURL(authorizationUrl)} /> : null}
      {status?.serverReady ? (
        <>
          <AppButton label={status.connected ? 'Reconnect Google Drive' : 'Connect Google Drive'} variant={status.connected ? 'outline' : 'solid'} onPress={() => void connect()} disabled={busy} />
          {status.connected ? <AppButton label={busy ? 'Working…' : 'Back up to Drive now'} variant="outline" onPress={() => void send()} disabled={busy} /> : null}
          {status.connected ? <SalesSheet status={status} onStatus={setStatus} /> : null}
        </>
      ) : null}
      <AppButton label="Refresh connection status" variant="light" height={44} fontSize={14} onPress={() => void refresh()} disabled={busy} />
      <Txt size={12} color={colors.muted}>Google authorization allows Drive backup and Gmail sending. Finished bills older than 30 days are reduced to daily sales totals after both backups succeed.</Txt>
    </Panel>
  );
}

interface EmailStatus {
  email: string;
  serverReady: boolean;
  lastSentAt: string | null;
  lastError: string;
  backupTime: string;
  lastScheduledEmailAt?: string | null;
  lastScheduledDriveAt?: string | null;
  lastCronPingAt?: string | null;
}

function SchedulePanel() {
  const [time, setTime] = useState('02:00');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [status, setStatus] = useState<EmailStatus | null>(null);
  useEffect(() => {
    let active = true;
    api<EmailStatus>('/backup-settings', { token: currentToken() }).then(s => {
      if (active) { setStatus(s); setTime(s.backupTime || '02:00'); setReady(true); }
    }, e => { if (active) setResult({ bad: true, text: messageOf(e) }); });
    return () => { active = false; };
  }, []);
  const save = async () => {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) {
      setResult({ bad: true, text: 'Enter a time like 02:00 or 18:30.' }); return;
    }
    setBusy(true); setResult(null);
    try {
      const s = await api<EmailStatus>('/backup-settings', { method: 'PUT', token: currentToken(), body: { backupTime: time.trim() } });
      setStatus(s); setTime(s.backupTime); setResult({ text: 'Daily backup time saved.' });
    } catch (e) { setResult({ bad: true, text: messageOf(e) }); }
    finally { setBusy(false); }
  };
  const now = async () => {
    setBusy(true); setResult(null);
    try {
      const { results } = await api<{ results: Record<string, { ok: boolean; error?: string }> }>('/backup/now', { method: 'POST', token: currentToken() });
      const entries = Object.entries(results);
      setResult({ bad: entries.some(([, r]) => !r.ok), text: entries.map(([name, r]) => `${name === 'drive' ? 'Google Drive' : 'Email'}: ${r.ok ? 'saved' : r.error || 'failed'}`).join(' · ') });
    } catch (e) { setResult({ bad: true, text: messageOf(e) }); }
    finally { setBusy(false); }
  };
  return <Panel title="Backup schedule" note="Choose a daily time in India Standard Time (IST). Use 24-hour format.">
    <TextField label="Daily backup time (HH:MM)" value={time} onChangeText={setTime} placeholder="02:00" autoCapitalize="none" maxLength={5} />
    {result ? <Notice {...result} /> : null}
    <AppButton label={busy ? 'Working…' : 'Save backup time'} onPress={() => void save()} disabled={!ready || busy} />
    <AppButton label="Back up now" variant="outline" onPress={() => void now()} disabled={busy} />
    {status ? <>
      <Txt size={13} color={colors.muted}>Last automatic Drive backup · {status.lastScheduledDriveAt ? when(Date.parse(status.lastScheduledDriveAt)) : 'Not recorded yet'}</Txt>
      <Txt size={13} color={colors.muted}>Last automatic email · {status.lastScheduledEmailAt ? when(Date.parse(status.lastScheduledEmailAt)) : 'Not recorded yet'}</Txt>
      <Txt size={13} color={colors.muted}>External backup trigger · {status.lastCronPingAt ? when(Date.parse(status.lastCronPingAt)) : 'Not recorded yet'}</Txt>
      <Txt size={12} color={colors.muted}>The server also checks schedules while awake. Keep-alive requests to the home URL do not appear as backup triggers.</Txt>
    </> : null}
  </Panel>;
}

function EmailPanel() {
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<'save' | 'send' | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let current = true;
    const refresh = (initial: boolean) => api<EmailStatus>('/backup-settings', { token: currentToken() }).then(
      (s) => {
        if (!current) return;
        setStatus(s);
        if (initial) setEmail(s.email);
      },
      (e) => current && setResult({ bad: true, text: messageOf(e) }),
    );
    void refresh(true);
    const sub = AppState.addEventListener('change', state => { if (state === 'active') void refresh(false); });
    return () => {
      current = false;
      sub.remove();
    };
  }, []);

  const run = async (what: 'save' | 'send', work: () => Promise<string>) => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(what);
    setResult(null);
    try {
      setResult({ text: await work() });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run('save', async () => {
      const s = await api<EmailStatus>('/backup-settings', {
        method: 'PUT',
        body: { email: email.trim().toLowerCase() },
        token: currentToken(),
      });
      setStatus(s);
      setEmail(s.email);
      return s.email ? `A backup goes to ${s.email} every night.` : 'No nightly backup is sent.';
    });

  const send = () =>
    run('send', async () => {
      const r = await api<{ to: string; sentAt: string }>('/backup/send-now', { method: 'POST', token: currentToken() });
      setStatus((s) => (s ? { ...s, lastSentAt: r.sentAt, lastError: '' } : s));
      return `Sent to ${r.to}.`;
    });

  const last = status?.lastSentAt ? Date.parse(status.lastSentAt) : 0;
  return (
    <Panel title="Every night by email" note="The server emails a full backup. It works with all phones switched off.">
      {status && !status.serverReady ? (
        <Notice bad text="Connect Google Drive and allow Gmail sending below to enable automatic email backups." />
      ) : null}
      <TextField
        label="Send it to"
        value={email}
        onChangeText={setEmail}
        placeholder="name@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={120}
      />
      {status?.email ? (
        <Txt size={13} color={status.lastError ? colors.red : colors.muted}>
          {last ? `Last sent ${when(last)}.` : 'Nothing sent yet.'}
          {status.lastError ? ` ${status.lastError}` : ''}
        </Txt>
      ) : null}
      {result ? <Notice {...result} /> : null}
      <AppButton label={busy === 'save' ? 'Saving…' : 'Save email'} onPress={save} disabled={busy != null || !status} />
      {status?.email && status.serverReady ? (
        <AppButton label={busy === 'send' ? 'Sending…' : 'Send one now'} variant="outline" onPress={send} disabled={busy != null} />
      ) : null}
    </Panel>
  );
}

function FilePanel() {
  const [error, setError] = useState<string | null>(null);
  const run = async (work: () => Promise<void>) => {
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    }
  };
  return (
    <Panel
      title="Backup file"
      note={Platform.OS === 'web' ? 'Downloads to this computer.' : 'Opens the share menu: send it to Google Drive, email or WhatsApp.'}
    >
      <AppButton
        label="Save a backup file"
        onPress={() =>
          run(async () => {
            const { name, json } = createBackup();
            await saveTextFile(name, json, 'application/json');
          })
        }
        left={<Icon name="download" size={20} color="#FFFFFF" />}
      />
      <AppButton
        label="Orders for Excel (CSV)"
        variant="outline"
        onPress={() =>
          run(async () => {
            const { name, text } = ordersCsv();
            await saveTextFile(name, text, 'text/csv');
          })
        }
      />
      {error ? <Notice bad text={error} /> : null}
    </Panel>
  );
}

function FolderPanel() {
  const [folder, setFolder] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const run = async (work: () => Promise<void>, done?: string) => {
    setResult(null);
    try {
      await work();
      if (done) setResult({ text: done });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    }
    setFolder(await backupFolder());
  };
  useEffect(() => {
    void backupFolder().then(setFolder);
  }, []);

  return (
    <Panel title="Folder on this phone" note="Choose a folder once. Each day the app puts a copy there and keeps the last 30 days.">
      {folder ? (
        <Txt size={14} weight="medium">
          {folder}
        </Txt>
      ) : null}
      {result ? <Notice {...result} /> : null}
      <AppButton label={folder ? 'Choose another folder' : 'Choose a folder'} variant="outline" onPress={() => void run(chooseBackupFolder)} />
      {folder ? (
        <>
          <AppButton label="Save a copy there now" variant="outline" onPress={() => void run(saveToFolder, 'Saved.')} />
          <AppButton label="Stop using this folder" variant="light" fontSize={14} onPress={() => void run(forgetBackupFolder)} />
        </>
      ) : null}
    </Panel>
  );
}

function RestorePanel() {
  const { open } = useLocalSearchParams<{ open?: string }>();
  const orderCount = useOrderStore((s) => s.orders.length);
  const [found, setFound] = useState<PickedBackup | null>(null);
  const [undoAt, setUndoAt] = useState<number | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    undoCopyAt().then(setUndoAt, () => {});
  }, []);

  const read = useCallback(async (from: () => Promise<string | null>) => {
    try {
      const text = await from();
      setResult(null);
      if (text != null) setFound(readBackup(text));
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    }
  }, []);

  // Opened with a file from another app.
  useEffect(() => {
    if (open) void Promise.resolve(() => readTextAt(open)).then(read);
  }, [open, read]);

  const run = async (work: () => Promise<void>, text: string) => {
    try {
      await work();
      setResult({ text });
    } catch (e) {
      setResult({ bad: true, text: messageOf(e) });
    }
    setUndoAt(await undoCopyAt().catch(() => null));
  };

  const lost = found ? ordersLost(found) : 0;
  return (
    <Panel title="Restore" note="Choose the latest Drive backup or download the JSON attachment from your Gmail and select it here.">
      <AppButton
        label="Choose a backup file"
        variant="outline"
        onPress={() => void read(pickTextFile)}
        left={<Icon name="upload" size={20} color={colors.red} />}
      />
      <AppButton
        label="Restore latest Google Drive backup"
        variant="outline"
        onPress={() => void read(async () => JSON.stringify(await api('/backup/drive/latest', { token: currentToken() })))}
      />
      {result ? <Notice {...result} /> : null}
      {undoAt ? (
        <AppButton label={`Undo the restore of ${when(undoAt)}`} variant="light" fontSize={14} onPress={() => setUndoing(true)} />
      ) : null}

      {found ? (
        <ConfirmDialog
          title="Replace everything with this backup?"
          message={`${found.sameRestaurant ? '' : `This file is from another restaurant: ${found.restaurant}. `}The backup${
            found.savedAt ? ` is from ${when(found.savedAt)} and` : ''
          } has ${plural(found.data.orders.length, 'order')}; there are ${orderCount} now. ${
            lost ? `${plural(lost, 'order')} here now ${lost === 1 ? 'is' : 'are'} not in it and will be lost. ` : ''
          }Orders, menu, cash entries and settings are replaced on every device. You can undo it from this page.`}
          confirmLabel={lost ? `Replace and lose ${plural(lost, 'order')}` : 'Replace with backup'}
          cancelLabel="Keep what is here"
          onConfirm={() => {
            const b = found;
            setFound(null);
            void run(() => restoreBackup(b), `Restored ${plural(b.data.orders.length, 'order')}.`);
          }}
          onCancel={() => setFound(null)}
        />
      ) : null}
      {undoing ? (
        <ConfirmDialog
          title="Undo the restore?"
          message="Everything goes back to how it was before it. Orders taken after the restore are lost."
          confirmLabel="Undo it"
          cancelLabel="Keep as it is"
          onConfirm={() => {
            setUndoing(false);
            void run(undoRestore, 'The restore is undone.');
          }}
          onCancel={() => setUndoing(false)}
        />
      ) : null}
    </Panel>
  );
}

export default withManagementLock(BackupScreen);
