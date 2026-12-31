import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api } from '../../api/client';
import { withManagementLock } from '../../components/ManagementLock';
import { AdminRow, AdminSection, AdminSwitchRow } from '../../components/manage/AdminList';
import { ManageScreen } from '../../components/manage/ManageScreen';
import { ORDER_KINDS } from '../../print/printSettings';
import { kitchenTarget, usePrinterStore } from '../../print/printerStore';
import { useProfile } from '../../store/access';
import { currentToken } from '../../store/authStore';
import { useIdleStore } from '../../store/idleStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatRupees } from '../../utils/format';

const rangeText = (from: number, count: number) =>
  count === 0 ? 'none' : count === 1 ? `Table ${from}` : `Tables ${from} to ${from + count - 1}`;

interface DriveStatus {
  connected: boolean;
  sheet?: { enabled: boolean };
}

/** Admin: every setting of the restaurant, one row each. Each row opens its own page. */
function AdminScreen() {
  const restaurant = useSettingsStore((s) => s.restaurant);
  const look = useSettingsStore((s) => s.billFormat.look);
  const acCharge = useSettingsStore((s) => s.acCharge);
  const charges = useSettingsStore((s) => s.charges);
  const printing = useSettingsStore((s) => s.printing);
  const setPrinting = useSettingsStore((s) => s.setPrinting);
  const tables = useSettingsStore((s) => s.tables);
  const printer = usePrinterStore((s) => s.printer);
  const kitchenPrinter = usePrinterStore((s) => s.kitchenPrinter);
  const paper = usePrinterStore((s) => s.paper);
  const idle = useIdleStore((s) => s.minutes);
  const profile = useProfile();
  const [drive, setDrive] = useState<DriveStatus | null>(null);

  useFocusEffect(useCallback(() => {
    let current = true;
    api<DriveStatus>('/backup/drive', { token: currentToken() }).then((s) => current && setDrive(s), () => undefined);
    return () => {
      current = false;
    };
  }, []));

  const chargeText = [
    acCharge.value > 0 ? `AC charge ${acCharge.type === 'percent' ? `${acCharge.value}%` : formatRupees(acCharge.value)}` : '',
    charges.delivery > 0 ? `Delivery charge ${formatRupees(charges.delivery)}` : '',
    charges.packaging > 0 && charges.packagingFor.length ? `Packaging and cutlery ${formatRupees(charges.packaging)}` : '',
  ].filter(Boolean).join(' · ') || 'No charges';
  const kitchenTypes = ORDER_KINDS.filter((k) => printing.kitchen[k.key]).map((k) => k.label);
  const kitchenText = kitchenTypes.length
    ? kitchenTypes.length === 3 ? 'Dine In, Takeaway and Delivery' : kitchenTypes.join(' and ')
    : 'Off';
  const kitchenDevice = kitchenTarget({ printer, kitchenPrinter });
  const devicesText = [
    printer ? `Bills: ${printer.name}` : 'No bill printer',
    kitchenTypes.length && kitchenPrinter && kitchenDevice ? `Kitchen: ${kitchenDevice.name}` : '',
    `${paper} mm paper`,
  ].filter(Boolean).join(' · ');
  const driveText = !drive
    ? 'Sales sheet and Drive backup in your own Google account'
    : drive.connected
      ? `Connected · sales sheet ${drive.sheet?.enabled ? 'on' : 'off'}`
      : 'Not connected · sales sheet and Drive backup in your own Google account';

  return (
    <ManageScreen title="Admin" subtitle="Locks again when you leave" fallback="/" maxWidth={560}>
      <AdminSection title="Bill">
        <AdminRow first icon="receipt" title="Bill header"
          detail={`${restaurant.name} · ${restaurant.gstNo ? `GST ${restaurant.gstNo}` : 'No GST number yet'}`}
          onPress={() => router.push('/manage/bill-header')} />
        <AdminRow icon="book" title="Bill format" detail={look} onPress={() => router.push('/manage/bill-format')} />
        <AdminRow icon="cash" title="Charges" detail={chargeText} onPress={() => router.push('/manage/charges')} />
      </AdminSection>

      <AdminSection title="Google Sheets & Backup">
        <AdminRow first icon="upload" title="Google Sheets & Backup" detail={driveText} onPress={() => router.push('/manage/backup')} />
      </AdminSection>

      <AdminSection title="Printing">
        <AdminSwitchRow first title="Printing"
          detail="Off: nothing prints at all, no bills and no kitchen tickets. Orders go on as usual."
          value={printing.enabled} onChange={(enabled) => setPrinting({ ...printing, enabled })} />
        <AdminSwitchRow title="Delivery copy" detail="A second bill for the rider on delivery orders"
          value={printing.deliveryCopy} disabled={!printing.enabled}
          onChange={(deliveryCopy) => setPrinting({ ...printing, deliveryCopy })} />
        <AdminRow icon="receipt" title="Kitchen tickets" detail={kitchenText} onPress={() => router.push('/manage/kitchen')} />
        <AdminRow icon="printer" title="Devices" detail={devicesText} onPress={() => router.push('/manage/printer')} />
      </AdminSection>

      <AdminSection title="Tables">
        <AdminRow first icon="dine-in" title="Tables"
          detail={`Non-AC: ${rangeText(1, tables.nonac)} · AC: ${rangeText(tables.nonac + 1, tables.ac)}`}
          onPress={() => router.push('/manage/tables')} />
      </AdminSection>

      <AdminSection title="Lock & password">
        <AdminRow first icon="lock" title="Management PIN"
          detail={profile.appLock?.enabled ? 'The PIN that opens Admin' : 'App lock is off'}
          onPress={() => router.push('/manage/pin')} />
        <AdminRow icon="person" title="Password" detail="Changing it signs out every other device" onPress={() => router.push('/manage/password')} />
        <AdminRow icon="clock" title="Idle screen lock" detail={`After ${idle} min`} onPress={() => router.push('/manage/idle')} />
      </AdminSection>
    </ManageScreen>
  );
}

export default withManagementLock(AdminScreen);
