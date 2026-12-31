import { View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { withManagementLock } from '../../components/ManagementLock';
import { ManageScreen, Panel } from '../../components/manage/ManageScreen';
import { useIdleStore } from '../../store/idleStore';

const IDLE_CHOICES = [1, 5, 15, 30, 60];

/** Admin → Idle screen lock, for this device. */
function IdleScreen() {
  const minutes = useIdleStore((s) => s.minutes);
  const setMinutes = useIdleStore((s) => s.setMinutes);
  return (
    <ManageScreen title="Idle screen lock" subtitle="Admin · this device" fallback="/manage/settings" maxWidth={540}>
      <Panel title="Lock after" note="After this much inactivity, show the clock and require sign-in to continue on this device.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {IDLE_CHOICES.map((n) => (
            <AppButton key={n} label={`${n} min`} height={44} fontSize={14} variant={minutes === n ? 'solid' : 'outline'} onPress={() => setMinutes(n)} />
          ))}
        </View>
      </Panel>
    </ManageScreen>
  );
}

export default withManagementLock(IdleScreen);
