import { View, Text, TextInput, TextInputProps, Share, StyleSheet } from 'react-native';
import { Fonts } from '../theme';
import { usePosTheme } from '../pos/theme';
import { Sheet, PrimaryButton, SecondaryButton } from '../pos/ui';
import { toast } from './store';

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  const C = usePosTheme();
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[s.label, { color: C.ink }]}>{label}</Text>
      <TextInput
        placeholderTextColor={C.muted}
        autoCorrect={false}
        {...props}
        style={[s.input, { borderColor: C.border, color: C.ink, backgroundColor: C.bg }, props.style]}
      />
      {hint ? <Text style={[s.hint, { color: C.muted }]}>{hint}</Text> : null}
    </View>
  );
}

export type LoginDetails = { title: string; restaurant: string; id: string; username: string; email: string; password: string; extra?: string };

// Website: showTemporaryPassword() / "Restaurant organization created". The app shares the details instead of copying.
export function LoginDetailsSheet({ details, onClose }: { details: LoginDetails | null; onClose: () => void }) {
  const C = usePosTheme();
  const d = details;
  const share = async () => {
    if (!d) return;
    try {
      await Share.share({ message: `Restaurant: ${d.restaurant}\nRestaurant ID: ${d.id}\nUsername: ${d.username}\nEmail: ${d.email}\nTemporary password: ${d.password}` });
    } catch (e: any) {
      toast(e?.message || 'Could not share');
    }
  };
  return (
    <Sheet visible={!!d} onClose={onClose} title={d?.title}>
      {d ? (
        <View>
          <Text style={[s.line, { color: C.ink }]}><Text style={s.b}>{d.restaurant}</Text></Text>
          {d.extra ? <Text style={[s.line, { color: C.ink }]}>{d.extra}</Text> : null}
          <Text style={[s.line, { color: C.ink }]}>Restaurant ID: <Text style={s.b}>{d.id}</Text></Text>
          <Text style={[s.line, { color: C.ink }]}>Username: <Text style={s.b}>{d.username || '—'}</Text></Text>
          <Text style={[s.line, { color: C.ink }]}>Admin email: <Text style={s.b}>{d.email}</Text></Text>
          <Text style={[s.label, { color: C.ink, marginTop: 10 }]}>Temporary password (shown once)</Text>
          <TextInput value={d.password} editable={false} selectTextOnFocus style={[s.input, s.code, { borderColor: C.border, color: C.ink, backgroundColor: C.bg }]} />
          <Text style={[s.hint, { color: C.muted }]}>They can sign in with the Restaurant ID, username, or email and this password, then choose a new one.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <SecondaryButton label="Share login details" onPress={share} style={{ flex: 1 }} />
            <PrimaryButton label="Done" onPress={onClose} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: Fonts.medium, fontSize: 13, marginBottom: 6 },
  input: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontFamily: Fonts.regular, fontSize: 14 },
  hint: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 4 },
  line: { fontFamily: Fonts.regular, fontSize: 14, marginBottom: 4 },
  b: { fontFamily: Fonts.bold },
  code: { fontFamily: Fonts.bold, fontSize: 18, letterSpacing: 1.5 },
});
