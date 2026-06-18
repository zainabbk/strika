import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/components/auth/AuthButton';
import { AuthTextInput } from '@/components/auth/AuthTextInput';
import { StrikaTitle } from '@/components/StrikaTitle';
import { signIn } from '@/lib/services/auth';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignIn() {
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    const { error: signInError } = await signIn(email.trim(), password);
    setLoading(false);

    if (signInError) {
      setError(signInError);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.logo}>⚽</Text>
            <StrikaTitle size={56} />
            <Text style={styles.subtitle}>World Cup Groups</Text>
            <Text style={styles.tagline}>Compete with your friends</Text>
          </View>

          <View style={styles.card}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AuthTextInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              textContentType="emailAddress"
              autoComplete="email"
            />

            <AuthTextInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Your password"
              secureTextEntry
              textContentType="password"
              autoComplete="password"
            />

            <AuthButton title="Sign In" onPress={handleSignIn} loading={loading} />
          </View>

          <Pressable onPress={() => router.push('/auth/signup')} style={styles.footerLink}>
            <Text style={styles.footerText}>
              Don&apos;t have an account? <Text style={styles.footerAccent}>Sign Up</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  flex: {
    backgroundColor: '#0A0A0A',
    flex: 1,
  },
  scroll: {
    backgroundColor: '#0A0A0A',
    flex: 1,
  },
  scrollContent: {
    backgroundColor: '#0A0A0A',
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
    marginBottom: 32,
  },
  logo: {
    fontSize: 80,
    marginBottom: 16,
  },
  subtitle: {
    color: '#AAAAAA',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  tagline: {
    color: '#AAAAAA',
    fontSize: 16,
    lineHeight: 22,
    marginTop: 8,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    gap: 16,
    padding: 24,
  },
  errorBox: {
    backgroundColor: '#2A1515',
    borderColor: '#FF5252',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 14,
    lineHeight: 20,
  },
  footerLink: {
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 8,
  },
  footerText: {
    color: '#666666',
    fontSize: 15,
  },
  footerAccent: {
    color: '#00C853',
    fontWeight: '600',
  },
});
