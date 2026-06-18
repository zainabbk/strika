import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/components/auth/AuthButton';
import { AuthTextInput } from '@/components/auth/AuthTextInput';
import { ScreenHeader } from '@/components/groups/ScreenHeader';
import { useAuth } from '@/lib/context/auth';
import { joinGroup } from '@/lib/services/groups';

export default function JoinGroupScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoin() {
    if (!session?.user.id) {
      setError('You must be signed in to join a group.');
      return;
    }

    setError(null);
    setLoading(true);

    const { data, error: joinError } = await joinGroup(inviteCode, session.user.id);
    setLoading(false);

    if (joinError || !data) {
      setError(joinError ?? 'Unable to join group.');
      return;
    }

    router.replace(`/groups/${data.id}`);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Join Group" showBack />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AuthTextInput
              label="Invite Code"
              value={inviteCode}
              onChangeText={setInviteCode}
              placeholder="ABC123"
              autoCapitalize="characters"
              maxLength={6}
            />

            <AuthButton title="Join Group" onPress={handleJoin} loading={loading} />
          </View>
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
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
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
});
