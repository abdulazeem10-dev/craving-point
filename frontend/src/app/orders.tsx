import { router } from 'expo-router';
import { View } from 'react-native';

import { ActiveOrdersView } from '../components/hub/ActiveOrdersView';
import { TablesView } from '../components/hub/TablesView';
import { ModeTabs } from '../components/ModeTabs';
import { useLayout } from '../hooks/useLayout';
import { useActiveCount, useBusyTableCount, useOrderStore } from '../store/orderStore';
import { colors, themedStyles } from '../theme';

/** Dine In (tables), Take Away and Delivery (active orders) under one row of tabs. */
export default function OrdersHubScreen() {
  const { isTablet } = useLayout();
  const hub = useOrderStore((s) => s.hub);
  const setHub = useOrderStore((s) => s.setHub);
  const dinein = useBusyTableCount();
  const takeaway = useActiveCount('takeaway');
  const delivery = useActiveCount('delivery');

  return (
    <View style={styles.screen}>
      <ModeTabs
        value={hub}
        onChange={setHub}
        counts={{ dinein, takeaway, delivery }}
        onHome={() => (router.canGoBack() ? router.dismissTo('/') : router.replace('/'))}
        big={isTablet}
      />
      {/* Keyed by tab: switching is a fresh list, not rows animating out of the old one. */}
      {hub === 'dinein' ? <TablesView /> : <ActiveOrdersView key={hub} type={hub} />}
    </View>
  );
}

const styles = themedStyles(() => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
}));
