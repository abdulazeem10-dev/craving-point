import { ReactNode, memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Pressable, ViewStyle, TextStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fonts } from '../theme';
import { usePosTheme } from './theme';
import { usePos } from './store';
import { FastSvg, PosIcon } from './icons';

export function Screen({ children, edges }: { children: ReactNode; edges?: ('top' | 'bottom' | 'left' | 'right')[] }) {
  const C = usePosTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={edges ?? ['top', 'bottom', 'left', 'right']}>
      {/* on tablets and in landscape the content stays a comfortable reading width, centred */}
      <View style={{ flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center' }}>{children}</View>
    </SafeAreaView>
  );
}

// Back arrow + title (+ optional subtitle / right-side content), like the website's pos-topbar.
export function Header({ title, subtitle, right, onBack }: { title: string; subtitle?: string; right?: ReactNode; onBack?: () => void }) {
  const C = usePosTheme();
  const router = useRouter();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={s.header}>
      <TouchableOpacity onPress={back} style={[s.iconBtn, { backgroundColor: C.card, borderColor: C.border }]} accessibilityLabel="Back">
        <PosIcon name="back" color={C.ink} size={20} />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={[s.title, { color: C.ink }]} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[s.sub, { color: C.muted }]} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const C = usePosTheme();
  const base: ViewStyle = { backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: 18, padding: 14 };
  if (onPress) return <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={[base, style]}>{children}</TouchableOpacity>;
  return <View style={[base, style]}>{children}</View>;
}

export function PrimaryButton({ label, onPress, disabled, style }: { label: string; onPress: () => void; disabled?: boolean; style?: ViewStyle }) {
  const C = usePosTheme();
  return (
    <TouchableOpacity activeOpacity={0.9} disabled={disabled} onPress={onPress}
      style={[s.btn, { backgroundColor: C.red, opacity: disabled ? 0.45 : 1 }, style]}>
      <Text style={[s.btnText, { color: '#fff' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function SecondaryButton({ label, onPress, disabled, style, danger, icon }: { label: string; onPress: () => void; disabled?: boolean; style?: ViewStyle; danger?: boolean; icon?: string }) {
  const C = usePosTheme();
  return (
    <TouchableOpacity activeOpacity={0.9} disabled={disabled} onPress={onPress}
      style={[s.btn, { flexDirection: 'row', gap: 8, backgroundColor: C.card, borderColor: danger ? C.red : C.border, borderWidth: 1.5, opacity: disabled ? 0.45 : 1 }, style]}>
      {icon ? <PosIcon name={icon} color={danger ? C.red : C.ink} size={18} /> : null}
      <Text style={[s.btnText, { color: danger ? C.red : C.ink }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Chip({ label, active, onPress, style }: { label: string; active?: boolean; onPress: () => void; style?: ViewStyle }) {
  const C = usePosTheme();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9}
      style={[s.chip, { backgroundColor: active ? C.red : C.card, borderColor: active ? C.red : C.border }, style]}>
      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: active ? '#fff' : C.ink }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  const C = usePosTheme();
  return (
    <View style={{ alignItems: 'center', padding: 32 }}>
      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: C.ink, textAlign: 'center' }}>{title}</Text>
      {hint ? <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted, marginTop: 4, textAlign: 'center' }}>{hint}</Text> : null}
    </View>
  );
}

// Bottom sheet used for the website's popcards/modals (dish options, order popup, settlement, confirm).
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const C = usePosTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: C.overlay, justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable style={[s.sheet, { backgroundColor: C.card, borderColor: C.border }]} onPress={() => {}}>
          {title ? (
            <View style={s.sheetHead}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: C.ink, flex: 1 }}>{title}</Text>
              <TouchableOpacity onPress={onClose} style={{ padding: 6 }} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8}><Text style={{ color: C.muted, fontSize: 18 }}>✕</Text></TouchableOpacity>
            </View>
          ) : null}
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Veg / Egg / Non-veg mark: the exact SVGs from the website's foodMarkSvg.
const MARK_VEG = '<svg viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2.5" fill="#fff" stroke="#1e8e3e" stroke-width="1.6"/><circle cx="8" cy="8" r="3.4" fill="#1e8e3e"/></svg>';
const MARK_EGG = '<svg viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2.5" fill="#fff" stroke="#d97706" stroke-width="1.6"/><circle cx="8" cy="8" r="3.4" fill="#eab308"/></svg>';
const MARK_NONVEG = '<svg viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2.5" fill="#fff" stroke="#d92e2e" stroke-width="1.6"/><polygon points="8,4 12,11.5 4,11.5" fill="#d92e2e"/></svg>';
export const FoodMark = memo(function FoodMark({ diet, size = 15 }: { diet: string; size?: number }) {
  const xml = diet === 'Veg' ? MARK_VEG : diet === 'Egg' ? MARK_EGG : MARK_NONVEG;
  return <FastSvg xml={xml} width={size} height={size} />;
});

export function Toast() {
  const msg = usePos((st) => st.toast);
  const C = usePosTheme();
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={s.toastWrap}>
      <View style={[s.toast, { backgroundColor: C.isDark ? '#fff' : '#1a1a1a' }]}>
        <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: C.isDark ? '#1a1a1a' : '#fff' }}>{msg}</Text>
      </View>
    </View>
  );
}

export const text = {
  h1: (c: string): TextStyle => ({ fontFamily: Fonts.bold, fontSize: 20, color: c }),
  h2: (c: string): TextStyle => ({ fontFamily: Fonts.bold, fontSize: 16, color: c }),
  body: (c: string): TextStyle => ({ fontFamily: Fonts.regular, fontSize: 14, color: c }),
  small: (c: string): TextStyle => ({ fontFamily: Fonts.regular, fontSize: 12, color: c }),
};

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  iconBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: Fonts.bold, fontSize: 18 },
  sub: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 1 },
  btn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: Fonts.bold, fontSize: 15 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 18, paddingBottom: 28, maxHeight: '88%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  toastWrap: { position: 'absolute', left: 0, right: 0, bottom: 90, alignItems: 'center' },
  toast: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
});
