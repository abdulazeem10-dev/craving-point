import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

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
export default function BackupScreen() {
  return (
    <ManageScreen title="Backup" subtitle="Copies of everything, outside the server">
      <EmailPanel />
      <FilePanel />
      {hasFolders ? <FolderPanel /> : null}
      <RestorePanel />
    </ManageScreen>
  );
}

interface EmailStatus {
  email: string;
  serverReady: boolean;
  lastSentAt: string | null;
  lastError: string;
}

function EmailPanel() {
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<'save' | 'send' | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let current = true;
    api<EmailStatus>('/backup-settings', { token: currentToken() }).then(
      (s) => {
        if (!current) return;
        setStatus(s);
        setEmail(s.email);
      },
      (e) => current && setResult({ bad: true, text: messageOf(e) }),
    );
    return () => {
      current = false;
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
        <Notice bad text="The server cannot send email yet: its email settings are missing. Until then, save backup files yourself." />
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
    <Panel title="Restore" note="Puts everything back as it was in a backup file, on every device.">
      <AppButton
        label="Choose a backup file"
        variant="outline"
        onPress={() => void read(pickTextFile)}
        left={<Icon name="upload" size={20} color={colors.red} />}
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
