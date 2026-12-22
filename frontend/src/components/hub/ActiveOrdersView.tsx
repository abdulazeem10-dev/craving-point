import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '../../hooks/useLayout';
import { can, useProfile } from '../../store/access';
import { activeOfType, useOrderStore, type CounterType } from '../../store/orderStore';
import { colors, shadowLifted, themedStyles } from '../../theme';
import { AppButton } from '../AppButton';
import { Icon, orderTypeIcon } from '../Icon';
import { ParcelList } from '../ParcelList';
import { Txt } from '../Txt';

const COPY: Record<CounterType, { hint: string; empty: string; emptyHint: string }> = {
  takeaway: {
    hint: 'Tap an order to see its dishes. Drag the cart left when it is handed over.',
    empty: 'No takeaway orders waiting',
    emptyHint: 'Orders show here after checkout until they are handed over.',
  },
  delivery: {
    hint: 'Tap an order to see its dishes. Drag the cart left when it is delivered.',
    empty: 'No deliveries waiting',
    emptyHint: 'Orders show here after checkout until they are delivered.',
  },
};

/** Screen 13: takeaway orders waiting to be handed over, or delivery orders waiting to be delivered. */
export function ActiveOrdersView({ type }: { type: CounterType }) {
  const insets = useSafeAreaInsets();
  const { isTablet, gutter, maxContent } = useLayout();
  const bills = can(useProfile(), 'billing');
  const orders = useOrderStore((s) => s.orders);
  const startNewOrder = useOrderStore((s) => s.startNewOrder);
  const list = useMemo(() => activeOfType(orders, type), [orders, type]);
  const copy = COPY[type];

  const newOrder = () => {
    startNewOrder(type);
    router.push('/menu');
  };

  return (
    <View style={styles.flex}>
      {list.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name={orderTypeIcon(type)} size={34} color={colors.red} />
          </View>
          <Txt size={18} weight="semibold">
            {copy.empty}
          </Txt>
          <Txt size={14} color={colors.muted} align="center">
            {copy.emptyHint}
          </Txt>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter, maxWidth: maxContent }]}
        >
          <Txt size={13} color={colors.muted} style={styles.hint}>
            {copy.hint}
          </Txt>
          <ParcelList orders={list} />
        </ScrollView>
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>
        <View style={[styles.actions, { maxWidth: maxContent - gutter * 2 }]}>
          <AppButton
            label="Closed orders"
            variant="outline"
            onPress={() => router.push('/closed')}
            height={isTablet ? 60 : 54}
            fontSize={isTablet ? 16 : 15}
            // No icon on phones: the label needs the room.
            left={isTablet ? <Icon name="archive" size={20} color={colors.red} /> : undefined}
            style={styles.flex}
          />
          {bills ? <AppButton
            label="New order"
            onPress={newOrder}
            height={isTablet ? 60 : 54}
            left={<Icon name="plus" size={20} color="#FFFFFF" strokeWidth={2.4} />}
            style={styles.flex}
          /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  list: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 12,
    paddingBottom: 24,
  },
  hint: {
    marginBottom: 10,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 6,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  footer: {
    backgroundColor: colors.surface,
    paddingTop: 12,
    alignItems: 'center',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    ...shadowLifted,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
  },
}));
