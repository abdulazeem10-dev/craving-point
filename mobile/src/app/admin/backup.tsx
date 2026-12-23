import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { Screen, Header, Card, PrimaryButton, SecondaryButton } from '../../pos/ui';
import {
  type AutoBackupStatus, getAutoBackup, sendAutoBackupNow, setAutoBackupEmail, setAutoBackupTime, backupAllNow,
  chooseBackupFolder, clearSafetyCopy, compareWithCurrent, folderSupported, getSafetyCopy, saveSafetyCopy, forgetBackupFolder, getBackupEmail, getBackupFolder, getLastBackup,
  isDailyBackupDue, pickBackup, readBackupFile, saveBackupToFolder, setBackupEmail, shareBackup, shareOrdersCsv,
  type PickedBackup,
} from '../../pos/backup';
import { choiceDialog } from '../../pos/AppDialog';
import { getOrders } from '../../pos/helpers';
import { useAuthStore } from '../../store/authStore';

const when = (d: Date | null) =>
  d ? `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : 'Never';

export default function BackupScreen() {
  const C = usePosTheme();
  const data = usePos((s) => s.data);
  const showToast = usePos((s) => s.showToast);
  const [last, setLast] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);
  const [folder, setFolder] = useState<{ uri: string; label: string } | null>(null);
  const [email, setEmail] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [safety, setSafety] = useState<{ at: Date; uri: string } | null>(null);
  const [auto, setAuto] = useState<AutoBackupStatus | null | 'error'>(null);
  const [backupTime, setBackupTime] = useState('02:00');
  const token = useAuthStore((s) => s.token);
  const loaded = usePos((s) => s.loaded);
  const router = useRouter();
  const { import: importUri } = useLocalSearchParams<{ import?: string }>();

  const refresh = useCallback(() => {
    getLastBackup().then(setLast);
    getBackupFolder().then(setFolder);
    getBackupEmail().then((e) => { setEmail(e); setEmailDraft(e); });
    getSafetyCopy().then(setSafety);
    getAutoBackup().then(async (s) => {
      // a Gmail address saved on this phone before automatic backups existed: hand it to the server once
      const local = await getBackupEmail();
      if (!s.email && local) s = await setAutoBackupEmail(local).catch(() => s);
      setAuto(s);
      setBackupTime(s.backupTime || '02:00');
    }, () => setAuto('error'));
  }, []);
  useEffect(refresh, [refresh, token]);

  const run = async (fn: () => Promise<void>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      if (done) showToast(done);
    } catch (e: any) {
      showToast(e?.message || 'Something went wrong');
    } finally {
      setBusy(false);
      refresh();
    }
  };

  // Restore replaces everything, so: say what would be lost, keep a copy of the current data first (undo).
  const confirmRestore = async (b: PickedBackup, isUndo = false) => {
    const date = b.exportedAt ? when(new Date(b.exportedAt)) : 'unknown date';
    const { currentCount, lostCount, olderThanData } = compareWithCurrent(b);
    const lines = [
      `${isUndo ? 'Your data as it was before the last restore' : `Backup of ${date}`}: ${b.orderCount} orders.`,
      `Everything on this phone now (${currentCount} orders, menu, cash flow) will be replaced.`,
    ];
    if (lostCount > 0) {
      lines.push(`⚠ ${lostCount} order${lostCount === 1 ? '' : 's'} saved now ${lostCount === 1 ? 'is' : 'are'} not in this backup and will be lost.${olderThanData ? ' This backup is older than your data: use your newest backup instead.' : ''}`);
    }
    if (!b.sameRestaurant) lines.push(`This backup is from a different restaurant (${b.restaurant}).`);
    if (currentCount > 0) lines.push('A copy of your current data is kept first, so you can undo this.');
    const choice = await choiceDialog({
      title: isUndo ? 'Undo the last restore?' : lostCount > 0 ? 'Older backup: restore anyway?' : 'Restore this backup?',
      body: lines.join('\n\n'),
      confirmLabel: isUndo ? 'Undo restore' : 'Restore',
      cancelLabel: 'Cancel',
    });
    if (choice !== 'confirm') return;
    await run(async () => {
      if (currentCount > 0 && !isUndo) await saveSafetyCopy();
      await usePos.getState().replaceAllData(b.data);
      if (isUndo) await clearSafetyCopy();
    }, isUndo ? 'Restore undone' : 'Backup restored');
  };

  const undoRestore = () => {
    if (!safety) return;
    readBackupFile(safety.uri).then((b) => confirmRestore(b, true), (e) => showToast(e?.message || 'Could not open the saved copy'));
  };

  const restore = () =>
    run(async () => {
      const b = await pickBackup();
      if (b) confirmRestore(b);
    });

  // A backup opened from a Gmail attachment (or the Files app) lands here as ?import=<file link>.
  useEffect(() => {
    if (!importUri) return;
    if (!token) {
      showToast('Sign in first, then open the backup from Gmail again');
      router.replace('/login');
      return;
    }
    if (!loaded) {
      usePos.getState().load();
      return; // runs again once the phone data is loaded, so the restore does not get overwritten by it
    }
    const uri = String(importUri);
    router.setParams({ import: undefined });
    readBackupFile(uri).then(confirmRestore, (e) => showToast(e?.message || 'Could not open that backup'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [importUri, token, loaded]);

  const saveEmail = () =>
    run(async () => {
      await setBackupEmail(emailDraft);
      setAuto(await setAutoBackupEmail(emailDraft));
      setEditingEmail(false);
    }, emailDraft.trim() ? 'Gmail address saved · automatic daily backup on' : 'Gmail address removed');

  const sendNow = () =>
    run(async () => {
      const d = await sendAutoBackupNow();
      showToast(`Backup emailed to ${d.to}`);
    });

  const due = isDailyBackupDue(last);
  const orderCount = getOrders(data).length;
  const p = { fontFamily: Fonts.regular, fontSize: 13, color: C.muted, lineHeight: 19 };

  return (
    <Screen>
      <Header title="Backup" subtitle="Your data is saved on this phone and in your restaurant account. A daily Gmail backup keeps an extra copy." />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Backup schedule</Text>
          <Text style={[p, { marginBottom: 8 }]}>Daily backup time in India Standard Time (IST). Enter HH:MM in 24-hour format.</Text>
          <TextInput value={backupTime} onChangeText={setBackupTime} maxLength={5} autoCapitalize="none" autoCorrect={false}
            placeholder="02:00" placeholderTextColor={C.muted}
            style={{ borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 15, color: C.ink, backgroundColor: C.bg, marginBottom: 10 }} />
          <PrimaryButton label="Save backup time" disabled={busy || !auto || auto === 'error'} onPress={() => run(async () => {
            if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(backupTime.trim())) throw Error('Enter a time like 02:00 or 18:30.');
            const s = await setAutoBackupTime(backupTime.trim()); setAuto(s); setBackupTime(s.backupTime);
          }, 'Daily backup time saved')} />
          <SecondaryButton label="Back up now" disabled={busy || !auto || auto === 'error'} style={{ marginTop: 8 }} onPress={() => run(async () => {
            const { results } = await backupAllNow();
            const failures = Object.entries(results).filter(([, r]) => !r.ok);
            if (failures.length) throw Error(failures.map(([name, r]) => `${name}: ${r.error || 'failed'}`).join(' · '));
            showToast('Backup saved to configured destinations');
          })} />
          {auto && auto !== 'error' ? <View style={{ marginTop: 10, gap: 4 }}>
            <Text style={p}>Last automatic Drive backup · {auto.lastScheduledDriveAt ? when(new Date(auto.lastScheduledDriveAt)) : 'Not recorded yet'}</Text>
            <Text style={p}>Last automatic email · {auto.lastScheduledEmailAt ? when(new Date(auto.lastScheduledEmailAt)) : 'Not recorded yet'}</Text>
            <Text style={p}>External backup trigger · {auto.lastCronPingAt ? when(new Date(auto.lastCronPingAt)) : 'Not recorded yet'}</Text>
          </View> : null}
        </Card>
        <Card style={due ? { borderColor: C.red, backgroundColor: C.redSoft } : undefined}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: due ? C.red : C.ink }}>{due ? "Today's backup is due" : 'Backed up today'}</Text>
          <Text style={[p, { marginTop: 4 }]}>Last saved: {when(last)}</Text>
          <Text style={p}>On this phone: {orderCount} orders, {(data.menu || []).length} menu items</Text>
        </Card>

        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 4 }}>Automatic daily backup</Text>
          {auto === null ? (
            <Text style={p}>Checking…</Text>
          ) : auto === 'error' ? (
            <Text style={p}>Could not check it right now. Open this screen again later.</Text>
          ) : !auto.email ? (
            <Text style={p}>Off. Save your Gmail address below and the full backup is emailed to it every night, with nothing to press.</Text>
          ) : (
            <>
              <Text style={[p, { color: C.ink }]}>
                <Text style={{ fontFamily: Fonts.bold, color: C.green }}>On</Text> · every night to <Text style={{ fontFamily: Fonts.bold }}>{auto.email}</Text>
              </Text>
              <Text style={p}>Last sent: {auto.lastSentAt ? when(new Date(auto.lastSentAt)) : 'Not sent yet'}{auto.lastBytes ? ` · ${(auto.lastBytes / 1048576).toFixed(2)} MB` : ''}</Text>
              {auto.lastError ? <Text style={[p, { color: C.red }]}>Last try failed: {auto.lastError}</Text> : null}
              {!auto.serverReady ? <Text style={[p, { color: '#b45309' }]}>The server is not set up to send email yet, so nothing is sent. Ask your software provider to finish the setup.</Text> : null}
              <View style={{ marginTop: 10 }}>
                <SecondaryButton label="Send a backup now" disabled={busy || !auto.serverReady} onPress={sendNow} />
              </View>
            </>
          )}
        </Card>

        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Backup Gmail</Text>
          {email && !editingEmail ? (
            <>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: C.ink }}>{email}</Text>
              <Text style={[p, { marginBottom: 10 }]}>Every backup is sent to this address.</Text>
              <SecondaryButton label="Change Gmail" disabled={busy} onPress={() => { setEmailDraft(email); setEditingEmail(true); }} />
            </>
          ) : (
            <>
              <Text style={[p, { marginBottom: 8 }]}>Enter the Gmail address where your daily backups should go.</Text>
              <TextInput
                value={emailDraft}
                onChangeText={setEmailDraft}
                placeholder="yourname@gmail.com"
                placeholderTextColor={C.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={{ borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 15, color: C.ink, backgroundColor: C.bg, marginBottom: 10 }}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <PrimaryButton label="Save Gmail" disabled={busy} onPress={saveEmail} style={{ flex: 1 }} />
                {!!email && <SecondaryButton label="Cancel" disabled={busy} onPress={() => { setEmailDraft(email); setEditingEmail(false); }} style={{ flex: 1 }} />}
              </View>
              {!!email && <SecondaryButton label="Remove Gmail" danger disabled={busy} onPress={() => { setEmailDraft(''); run(async () => { await setBackupEmail(''); setEditingEmail(false); }, 'Gmail address removed'); }} style={{ marginTop: 8 }} />}
            </>
          )}
        </Card>

        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Back up now</Text>
          <Text style={[p, { marginBottom: 12 }]}>
            {email
              ? `Saves everything (orders, menu, cash flow) in one file and opens Gmail with ${email} and the file already filled in. Just tap Send. Do this every day after closing.`
              : 'Saves everything (orders, menu, cash flow) in one file. Add your Gmail above so it goes there in one tap, or choose Gmail or Drive in the menu that opens.'}
          </Text>
          <PrimaryButton label={busy ? 'Please wait…' : email ? 'Back up to Gmail' : 'Save backup now'} disabled={busy}
            onPress={() => run(async () => { if (!(await shareBackup())) showToast('Backup not sent'); })} />
          {!!email && <SecondaryButton label="Save to Google Drive / other app" disabled={busy} onPress={() => run(async () => { await shareBackup('share'); })} style={{ marginTop: 8 }} />}
        </Card>

        {folderSupported && (
          <Card>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Phone folder</Text>
            <Text style={p}>
              {folder
                ? `A copy of each day's backup is saved in: ${folder.label}. You can see these files in the phone's Files app (last 30 days are kept).`
                : "Choose a folder on this phone (for example Documents › Craving Point). Each day's backup is also saved there, so you can see it in the Files app."}
            </Text>
            <Text style={[p, { marginBottom: 12 }]}>Note: this folder is on the same phone, so also send the backup to Gmail or Drive.</Text>
            <View style={{ gap: 8 }}>
              {folder && <SecondaryButton label="Save copy to folder now" disabled={busy} onPress={() => run(async () => { await saveBackupToFolder(); }, 'Saved in phone folder')} />}
              <SecondaryButton label={folder ? 'Change folder' : 'Choose folder'} disabled={busy}
                onPress={() => run(async () => { if (await chooseBackupFolder()) showToast('Backup folder set'); })} />
              {folder && <SecondaryButton label="Stop saving to folder" disabled={busy} onPress={() => run(forgetBackupFolder, 'Folder copy turned off')} />}
            </View>
          </Card>
        )}

        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Orders spreadsheet</Text>
          <Text style={[p, { marginBottom: 12 }]}>All orders as a sheet you can open in Google Sheets or Excel (for viewing; it cannot be restored).</Text>
          <SecondaryButton label="Share orders spreadsheet" disabled={busy} onPress={() => run(shareOrdersCsv)} />
        </Card>

        <Card>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Import data from Gmail</Text>
          <Text style={p}>On a new phone:</Text>
          <Text style={p}>1. Install this app and sign in.</Text>
          <Text style={p}>2. Open Gmail and find the latest “Craving Point POS backup” email{email ? ` (sent to ${email})` : ''}.</Text>
          <Text style={p}>3. Tap the attached file and choose “Craving Point POS”. The app asks before restoring.</Text>
          <Text style={[p, { marginTop: 6, marginBottom: 12 }]}>Or tap below and pick the file from Google Drive, Downloads or the backup folder. Importing replaces the data on this phone.</Text>
          <Text style={[p, { marginBottom: 12, fontFamily: Fonts.bold }]}>Always pick the newest backup. Each backup already has all earlier days, and restoring replaces everything (it does not add to it).</Text>
          <SecondaryButton label="Pick backup file" danger disabled={busy} onPress={restore} />
          {safety ? (
            <View style={{ marginTop: 10 }}>
              <SecondaryButton label="Undo last restore" disabled={busy} onPress={undoRestore} />
              <Text style={[p, { marginTop: 6 }]}>Puts back the data from before the restore of {when(safety.at)}.</Text>
            </View>
          ) : null}
        </Card>
      </ScrollView>
    </Screen>
  );
}
