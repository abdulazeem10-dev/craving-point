import { useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet } from 'react-native';
import { Fonts } from '../../theme';
import { usePos } from '../../pos/store';
import { usePosTheme } from '../../pos/theme';
import { money } from '../../pos/helpers';
import { Screen, Header, Card, Empty } from '../../pos/ui';
import { useShallow } from 'zustand/react/shallow';

const loyaltyPhoneKey = (value: any) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
};

type Cust = { name: string; phone: string; orders: number; spend: number; due: number; lastOrder: any };

export default function CustomersScreen() {
  const C = usePosTheme();
  const { data } = usePos(useShallow((st) => ({ data: st.data })));
  const [search, setSearch] = useState('');

  const customers = useMemo(() => {
    const map = new Map<string, Cust>();
    for (const o of (data.orders || []) as any[]) {
      const phone = String(o.customerPhone || '').replace(/\D/g, '');
      const name = String(o.customer || '').trim();
      const key = phone || name.toLowerCase();
      if (!key || name === 'Walk-in') continue;
      const x = map.get(key) || { name, phone: o.customerPhone || '', orders: 0, spend: 0, due: 0, lastOrder: o.createdAt || o.time };
      x.orders++;
      x.spend += Number(o.total || 0);
      x.due += Math.max(0, Number(o.total || 0) - Number(o.amountPaid ?? (o.payment === 'Paid' ? o.total : 0)));
      if (new Date(o.createdAt || o.time) > new Date(x.lastOrder)) x.lastOrder = o.createdAt || o.time;
      map.set(key, x);
    }
    const q = search.toLowerCase();
    return [...map.values()].filter((x) => !q || `${x.name} ${x.phone}`.toLowerCase().includes(q)).sort((a, b) => b.orders - a.orders);
  }, [data.orders, search]);

  const points = (phone: string) => {
    const key = loyaltyPhoneKey(phone);
    if (key.length < 10) return 0;
    const rec = ((data.customerLoyalty || []) as any[]).find((x) => loyaltyPhoneKey(x.phone) === key);
    return Number(rec?.points || 0);
  };

  return (
    <Screen>
      <Header title="Customers" subtitle="Guest details, visit history, sales, and outstanding balances." />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name or phone…"
          placeholderTextColor={C.muted}
          style={[s.search, { color: C.ink, borderColor: C.border, backgroundColor: C.card }]}
        />
      </View>
      <FlatList
        data={customers}
        keyExtractor={(x, i) => (x.phone || x.name) + i}
        contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10, paddingBottom: 40 }}
        ListEmptyComponent={<Empty title="No saved customer orders yet." />}
        renderItem={({ item: x }) => (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: C.ink }}>{x.name}</Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12.5, color: C.muted }}>{x.phone || '—'}</Text>
              </View>
              <View style={[s.pts, { backgroundColor: C.redSoft }]}>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: C.red }}>{points(x.phone)} pts</Text>
              </View>
            </View>
            <View style={s.stats}>
              <Stat label="ORDERS" value={String(x.orders)} />
              <Stat label="SALES" value={money(x.spend)} />
              <Stat label="OUTSTANDING" value={money(x.due)} warn={x.due > 0} />
            </View>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11.5, color: C.muted, marginTop: 8 }}>
              Last visit · {new Date(x.lastOrder).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  const C = usePosTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 10.5, color: C.muted, letterSpacing: 0.5 }}>{label}</Text>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: warn ? C.amber : C.ink, marginTop: 2 }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontFamily: Fonts.regular, fontSize: 14 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 12 },
  pts: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
