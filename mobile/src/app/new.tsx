import { View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Fonts } from '../theme';
import { usePos } from '../pos/store';
import { usePosTheme } from '../pos/theme';
import { PosIcon } from '../pos/icons';

const OPTIONS = [
  { key: 'dinein', icon: 'dinein', title: 'Dine In', sub: 'Pick a table' },
  { key: 'takeaway', icon: 'takeaway', title: 'Takeaway', sub: 'Go to menu' },
  { key: 'delivery', icon: 'delivery', title: 'Delivery', sub: 'Go to menu' },
] as const;

// Transparent modal route (registered in _layout with presentation 'transparentModal').
export default function NewOrderChooser() {
  const router = useRouter();
  const C = usePosTheme();

  const choose = (key: (typeof OPTIONS)[number]['key']) => {
    if (key === 'dinein') {
      router.replace('/orders?tab=dinein' as any);
      return;
    }
    const pos = usePos.getState();
    pos.clearCart();
    pos.setCartType(key);
    router.replace('/menu?kind=cart' as any);
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={[s.overlay, { backgroundColor: C.overlay }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
      <View style={[s.card, { backgroundColor: C.card }]}>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Text style={[s.title, { color: C.ink }]}>New order</Text>
            <Text style={[s.sub, { color: C.muted }]}>Dine In, Takeaway or Delivery?</Text>
          </View>
          <TouchableOpacity onPress={close} style={[s.close, { backgroundColor: C.card, borderColor: C.border }]} accessibilityLabel="Close">
            <Text style={{ color: C.ink, fontSize: 16 }}>✕</Text>
          </TouchableOpacity>
        </View>
        <View style={s.grid}>
          {OPTIONS.map((o) => (
            <TouchableOpacity key={o.key} activeOpacity={0.9} onPress={() => choose(o.key)}
              style={[s.opt, { borderColor: C.isDark ? C.red : '#f5b8b8', backgroundColor: C.isDark ? '#241416' : '#fff7f7' }]}>
              <View style={[s.modeIcon, { backgroundColor: C.redSoft }]}><PosIcon name={o.icon} color={C.red} size={21} /></View>
              <Text style={[s.optTitle, { color: C.ink }]}>{o.title}</Text>
              <Text style={[s.optSub, { color: C.muted }]}>{o.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 440, borderRadius: 22, padding: 18, elevation: 12 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { fontFamily: Fonts.bold, fontSize: 18 },
  sub: { fontFamily: Fonts.regular, fontSize: 12.5, marginTop: 2 },
  close: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', gap: 10, marginTop: 14 },
  opt: { flex: 1, minHeight: 128, borderRadius: 18, borderWidth: 2, paddingVertical: 16, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', gap: 6 },
  modeIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  optTitle: { fontFamily: Fonts.bold, fontSize: 14, textAlign: 'center' },
  optSub: { fontFamily: Fonts.medium, fontSize: 11, textAlign: 'center' },
});
