import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Linking } from 'react-native';
import { router } from 'expo-router';
import { Fonts } from '../theme';
import { usePosTheme } from './theme';
import { usePos } from './store';
import { useTrialLock } from '../store/trialLockStore';
import { useAuthStore } from '../store/authStore';
import { apiRequest } from '../services/api';

// Covers the whole app when the free trial has ended (the server answers 402). The owner can type the
// activation code they got after paying; staff see who to ask. Data is kept and comes back once active.
export function TrialLock() {
  const info = useTrialLock((s) => s.info);
  const C = usePosTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!info) return null;

  const phone = (info.contact.match(/\+?\d[\d\s-]{8,}\d/) || [''])[0].replace(/[\s-]/g, '');

  const activate = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/subscription/activate', { method: 'POST', body: JSON.stringify({ code }) }, useAuthStore.getState().token);
      useTrialLock.getState().clear();
      setCode('');
      await usePos.getState().load();
      usePos.getState().showToast('Plan activated. Welcome back!');
    } catch (e: any) {
      setError(e?.message || 'Could not activate. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const checkAgain = async () => {
    setBusy(true);
    setError('');
    try {
      await usePos.getState().load(); // clears the lock if the platform admin activated the plan
      if (useTrialLock.getState().info) setError('Still locked. Ask for the activation code, or try again later.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    useTrialLock.getState().clear();
    useAuthStore.getState().logout();
    router.replace('/login');
  };

  const box = { backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: 18, padding: 20 };
  const btn = { borderRadius: 12, paddingVertical: 13, alignItems: 'center' as const };

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg, zIndex: 1000, elevation: 1000 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22 }} keyboardShouldPersistTaps="handled">
          <View style={box}>
            <Text style={{ fontSize: 40, textAlign: 'center' }}>🔒</Text>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 21, color: C.ink, textAlign: 'center', marginTop: 6 }}>{info.plan === 'paid' ? 'Your subscription has ended' : info.plan === 'blocked' ? 'Account paused' : 'Your free trial has ended'}</Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: C.muted, textAlign: 'center', marginTop: 8 }}>{info.message}</Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.muted, textAlign: 'center', marginTop: 6 }}>
              Your data is safe. Everything comes back as soon as the plan is active.
            </Text>

            {info.contact ? (
              <TouchableOpacity
                activeOpacity={phone ? 0.8 : 1}
                onPress={() => phone && Linking.openURL(`tel:${phone}`)}
                style={{ marginTop: 16, backgroundColor: C.redSoft, borderRadius: 12, padding: 12 }}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: C.red }}>{info.plan === 'paid' ? 'To renew, contact' : 'To buy a subscription, contact'}</Text>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: C.ink, marginTop: 3 }}>{info.contact}</Text>
              </TouchableOpacity>
            ) : null}

            {info.canActivate ? (
              <>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: C.ink, marginTop: 18, marginBottom: 6 }}>Activation code</Text>
                <TextInput
                  value={code}
                  onChangeText={(t) => { setCode(t.toUpperCase()); setError(''); }}
                  placeholder="XXXXX-XXXXX"
                  placeholderTextColor={C.muted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={20}
                  onSubmitEditing={activate}
                  style={{ fontFamily: Fonts.bold, fontSize: 18, letterSpacing: 2, textAlign: 'center', color: C.ink, backgroundColor: C.bg, borderColor: C.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 11 }}
                />
                {error ? <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.red, textAlign: 'center', marginTop: 8 }}>{error}</Text> : null}
                <TouchableOpacity onPress={activate} disabled={busy || code.replace(/[^A-Za-z0-9]/g, '').length < 10} activeOpacity={0.9}
                  style={[btn, { backgroundColor: C.red, marginTop: 12, opacity: busy || code.replace(/[^A-Za-z0-9]/g, '').length < 10 ? 0.6 : 1 }]}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: '#fff' }}>Activate</Text>}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 13.5, color: C.ink, textAlign: 'center', marginTop: 16 }}>Ask the restaurant owner to activate the plan.</Text>
                {error ? <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.red, textAlign: 'center', marginTop: 8 }}>{error}</Text> : null}
              </>
            )}

            <TouchableOpacity onPress={checkAgain} disabled={busy} activeOpacity={0.9} style={[btn, { borderWidth: 1, borderColor: C.border, marginTop: 10 }]}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: C.ink }}>Check again</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={signOut} activeOpacity={0.9} style={[btn, { marginTop: 4 }]}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: C.muted }}>Sign out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
