import { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Fonts, Radius, Shadows } from '../theme';
import { useAuthStore } from '../store/authStore';
import { usePos } from '../pos/store';
import { apiRequest, wakeServer } from '../services/api';

export default function LoginScreen() {
  const router = useRouter();
  const setToken = useAuthStore((s) => s.setToken);
  const [email, setEmail] = useState(() => useAuthStore.getState().lastLogin || '');
  const [remember, setRemember] = useState(() => useAuthStore.getState().remember);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [slow, setSlow] = useState(false);
  const slowTimer = useRef<any>(null);

  useEffect(() => {
    wakeServer();
    return () => clearTimeout(slowTimer.current);
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter your login ID and password');
      return;
    }
    setLoading(true);
    setError('');
    setSlow(false);
    clearTimeout(slowTimer.current);
    slowTimer.current = setTimeout(() => setSlow(true), 5000);
    try {
      const data = await apiRequest<{ token: string; role: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setToken(data.token, remember, email.trim());
      if (data.role === 'platform_admin') {
        router.replace('/platform');
        return;
      }
      await usePos.getState().load();
      router.replace('/');
    } catch (e: any) {
      setError(e.message || 'Login failed');
    } finally {
      clearTimeout(slowTimer.current);
      setSlow(false);
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <View style={styles.brand}>
          <Text style={styles.logo}>Craving Point</Text>
          <Text style={styles.brandSub}>RESTAURANT ADMIN</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.sub}>Sign in to manage restaurant operations.</Text>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email, username, or Restaurant ID</Text>
            <TextInput
              style={styles.input}
              placeholder="admin@email.com"
              placeholderTextColor={Colors.muted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={Colors.muted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              onSubmitEditing={handleLogin}
            />
          </View>

          <TouchableOpacity
            style={styles.remember}
            onPress={() => setRemember((r) => !r)}
            activeOpacity={0.8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
          >
            <View style={[styles.box, remember && styles.boxOn]}>
              {remember ? <Text style={styles.tick}>✓</Text> : null}
            </View>
            <Text style={styles.rememberText}>Keep me signed in on this device</Text>
          </TouchableOpacity>

          {!!error && <Text style={styles.error}>{error}</Text>}
          {loading && slow && (
            <Text style={[styles.error, { color: '#78716c' }]}>
              Waking up the server… the first sign-in after a quiet period can take up to a minute.
            </Text>
          )}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnLoading]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.9}
          >
            {loading
              ? <ActivityIndicator color={Colors.white} />
              : <Text style={styles.btnText}>Sign in →</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  inner: { flex: 1, justifyContent: 'center', padding: 24 },
  brand: { alignItems: 'center', marginBottom: 32 },
  logo: {
    fontFamily: Fonts.bold,
    fontSize: 36,
    color: Colors.red,
    letterSpacing: -0.5,
  },
  brandSub: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.muted,
    letterSpacing: 2,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: 24,
    ...Shadows.md,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.ink,
    marginBottom: 4,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    marginBottom: 24,
  },
  field: { marginBottom: 16 },
  fieldLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.ink,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.ink,
    backgroundColor: Colors.bg,
  },
  error: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.red,
    marginBottom: 12,
    textAlign: 'center',
  },
  btn: {
    backgroundColor: Colors.red,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    ...Shadows.sm,
  },
  btnLoading: { opacity: 0.7 },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14, paddingVertical: 4 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  boxOn: { backgroundColor: Colors.red, borderColor: Colors.red },
  tick: { color: Colors.white, fontFamily: Fonts.bold, fontSize: 13, lineHeight: 16 },
  rememberText: { fontFamily: Fonts.regular, fontSize: 13.5, color: Colors.ink },
  btnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.white,
  },
});
