import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/components/auth/AuthButton';
import { AuthTextInput } from '@/components/auth/AuthTextInput';
import { ScreenHeader } from '@/components/groups/ScreenHeader';
import { useAuth } from '@/lib/context/auth';
import { createGroup } from '@/lib/services/groups';

export default function CreateGroupScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    if (!session?.user.id) {
      setError('You must be signed in to create a group.');
      return;
    }

    setError(null);
    setLoading(true);

    const { data, error: createError } = await createGroup(name, session.user.id);
    setLoading(false);

    if (createError || !data) {
      setError(createError ?? 'Unable to create group.');
      return;
    }

    router.replace(`/groups/${data.id}`);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Create Group" showBack />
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
              label="Group Name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Office World Cup"
              autoCapitalize="words"
            />

            <AuthButton title="Create Group" onPress={handleCreate} loading={loading} />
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
