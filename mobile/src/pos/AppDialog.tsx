import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { create } from 'zustand';
import { Fonts } from '../theme';
import { usePosTheme } from './theme';

// In-app confirm dialog in the POS look (replaces the Android system alert).
// Open it with confirmDialog() from orderActions.ts; it is mounted once in GlobalModals.
type DialogReq = {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  altLabel?: string; // optional third choice, shown between confirm and cancel
  resolve: (choice: DialogChoice) => void;
};
export type DialogChoice = 'confirm' | 'alt' | 'cancel';

export const useAppDialog = create<{ req: DialogReq | null; open: (r: DialogReq) => void; close: (c: DialogChoice) => void }>()((set, get) => ({
  req: null,
  open: (r) => {
    get().req?.resolve('cancel'); // a dialog already open counts as cancelled
    set({ req: r });
  },
  close: (c) => {
    const r = get().req;
    set({ req: null });
    r?.resolve(c);
  },
}));

// Resolves with the button pressed: 'confirm', 'alt' or 'cancel' (also back button / tap outside).
export function choiceDialog(o: Omit<DialogReq, 'resolve'>): Promise<DialogChoice> {
  return new Promise((resolve) => useAppDialog.getState().open({ ...o, resolve }));
}

export function AppDialog() {
  const C = usePosTheme();
  const { req, close } = useAppDialog();
  const [scale] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    if (!req) return;
    scale.setValue(0.92);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 16, stiffness: 260, mass: 0.6 }).start();
  }, [req, scale]);

  return (
    <Modal visible={Boolean(req)} transparent animationType="fade" statusBarTranslucent onRequestClose={() => close('cancel')}>
      <Pressable style={[s.backdrop, { backgroundColor: C.overlay }]} onPress={() => close('cancel')}>
        <Animated.View style={{ width: '100%', maxWidth: 420, transform: [{ scale }] }}>
          <Pressable style={[s.card, { backgroundColor: C.card, borderColor: C.border }]} onPress={() => {}}>
            <Text style={[s.title, { color: C.ink }]}>{req?.title}</Text>
            {req?.body ? <Text style={[s.body, { color: C.muted }]}>{req.body}</Text> : null}
            {req?.altLabel ? (
              // three choices: stacked full-width buttons, main action first
              <View style={{ gap: 8, marginTop: 20 }}>
                <TouchableOpacity activeOpacity={0.85} onPress={() => close('confirm')} style={[s.btn, { backgroundColor: C.red }]}>
                  <Text style={[s.btnText, { color: '#fff' }]}>{req.confirmLabel}</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} onPress={() => close('alt')}
                  style={[s.btn, { backgroundColor: C.redSoft, borderColor: C.red, borderWidth: 1.5 }]}>
                  <Text style={[s.btnText, { color: C.red }]}>{req.altLabel}</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} onPress={() => close('cancel')} style={[s.btn, { minHeight: 42 }]}>
                  <Text style={[s.btnText, { color: C.muted }]}>{req.cancelLabel}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={s.actions}>
                <TouchableOpacity activeOpacity={0.85} onPress={() => close('cancel')}
                  style={[s.btn, { backgroundColor: C.card, borderColor: C.border, borderWidth: 1.5 }]}>
                  <Text style={[s.btnText, { color: C.ink }]}>{req?.cancelLabel}</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} onPress={() => close('confirm')} style={[s.btn, { backgroundColor: C.red }]}>
                  <Text style={[s.btnText, { color: '#fff' }]}>{req?.confirmLabel}</Text>
                </TouchableOpacity>
              </View>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 22, borderWidth: 1, padding: 20 },
  title: { fontFamily: Fonts.bold, fontSize: 18 },
  body: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  btn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  btnText: { fontFamily: Fonts.bold, fontSize: 14, textAlign: 'center' },
});
