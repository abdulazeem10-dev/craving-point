import { withManagementLock } from '../../components/ManagementLock';
import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Icon } from '../../components/Icon';
import { EmptyText, ManageScreen, Panel } from '../../components/manage/ManageScreen';
import { TextField } from '../../components/manage/TextField';
import { Txt } from '../../components/Txt';
import { useOrderStore } from '../../store/orderStore';
import { colors, themedStyles } from '../../theme';
import { formatDate, formatRupees, plural } from '../../utils/format';
import { formatPhone, telUrl } from '../../utils/phone';
import { buildCustomers, type CustomerSummary } from '../../utils/report';

/** Everyone who has ordered a delivery, with what they ordered and owe. Built from the orders, nothing to fill in. */
function CustomersScreen() {
  const orders = useOrderStore((s) => s.orders);
  const customers = useMemo(() => buildCustomers(orders), [orders]);
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const list = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      (digits !== '' && c.phone.replace(/\D/g, '').includes(digits)),
  );

  return (
    <ManageScreen title="Customers" subtitle={plural(customers.length, 'delivery customer')}>
      {customers.length ? (
        <TextField
          label="Search name, phone or address"
          hideLabel
          icon="search"
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, phone or address"
          autoCorrect={false}
        />
      ) : null}
      {list.length === 0 ? (
        <Panel>
          <EmptyText>
            {customers.length
              ? 'No customer matches that search.'
              : 'No customers yet. They appear here after their first delivery order.'}
          </EmptyText>
        </Panel>
      ) : null}
      {list.map((c) => (
        <CustomerPanel key={c.key} customer={c} />
      ))}
    </ManageScreen>
  );
}

function CustomerPanel({ customer: c }: { customer: CustomerSummary }) {
  return (
    <Panel>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Txt size={16} weight="semibold" tabular>
            {c.name || formatPhone(c.phone)}
          </Txt>
          {c.name ? (
            <Txt size={14} color={colors.muted} tabular>
              {formatPhone(c.phone)}
            </Txt>
          ) : null}
          <Txt size={13} color={colors.muted}>
            {c.address}
          </Txt>
        </View>
        <Pressable
          onPress={() => Linking.openURL(telUrl(c.phone)).catch(() => {})}
          accessibilityRole="button"
          accessibilityLabel={`Call ${c.name || formatPhone(c.phone)}`}
          style={({ pressed }) => [styles.call, pressed && { backgroundColor: colors.redTintPressed }]}
        >
          <Icon name="phone" size={20} color={colors.red} />
        </Pressable>
      </View>
      <Txt size={13} tabular>
        {plural(c.orders, 'order')} · {formatRupees(c.total)} in all
        {c.due > 0 ? (
          <Txt size={13} weight="semibold" color={colors.red} tabular>
            {' '}
            · {formatRupees(c.due)} not paid
          </Txt>
        ) : null}
        <Txt size={13} color={colors.muted} tabular>
          {' '}
          · last {formatDate(c.lastAt)}
        </Txt>
      </Txt>
    </Panel>
  );
}

const styles = themedStyles(() => ({
  flex: {
    flex: 1,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  call: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default withManagementLock(CustomersScreen);
