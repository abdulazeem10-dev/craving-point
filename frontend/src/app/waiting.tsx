import { withManagementLock } from '../components/ManagementLock';
import { useMemo } from 'react';
import { View } from 'react-native';

import { EmptyText, ManageScreen, Panel } from '../components/manage/ManageScreen';
import { ParcelList } from '../components/ParcelList';
import { Txt } from '../components/Txt';
import { useOrderStore, waitingOrders } from '../store/orderStore';
import { colors } from '../theme';
import { formatRupees, plural } from '../utils/format';

/** Every parcel the customer does not have yet, takeaway and delivery together, longest waiting first. */
function WaitingScreen() {
  const orders = useOrderStore((s) => s.orders);
  const list = useMemo(() => waitingOrders(orders), [orders]);
  const unpaid = list.filter((o) => !o.paid);
  return (
    <ManageScreen
      title="Waiting"
      subtitle={`${plural(list.length, 'order')} to hand over${
        unpaid.length ? ` · ${formatRupees(unpaid.reduce((s, o) => s + o.total - o.amountPaid, 0))} to collect` : ''
      }`}
    >
      {list.length === 0 ? (
        <Panel title="Nobody is waiting">
          <EmptyText>Takeaway and delivery orders show here until the customer has them.</EmptyText>
        </Panel>
      ) : (
        <View>
          <Txt size={13} color={colors.muted} style={{ marginBottom: 10 }}>
            Drag the cart left when the customer has the order. Tap NP to take the payment.
          </Txt>
          <ParcelList orders={list} showType />
        </View>
      )}
    </ManageScreen>
  );
}

export default withManagementLock(WaitingScreen);
