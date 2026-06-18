import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/components/auth/AuthButton';
import { ScreenHeader } from '@/components/groups/ScreenHeader';
import { fetchWorldCupMatches, updateFinishedMatchScores } from '@/lib/services/apiFootball';

export default function AdminScreen() {
  const [syncing, setSyncing] = useState(false);
  const [updatingScores, setUpdatingScores] = useState(false);
  const [syncedCount, setSyncedCount] = useState<number | null>(null);
  const [updatedCount, setUpdatedCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSyncMatches() {
    setSyncing(true);
    setError(null);
    setSyncedCount(null);

    const { count, error: syncError } = await fetchWorldCupMatches();
    setSyncing(false);

    if (syncError) {
      setError(syncError);
      return;
    }

    setSyncedCount(count);
  }

  async function handleUpdateScores() {
    setUpdatingScores(true);
    setError(null);
    setUpdatedCount(null);

    const { count, error: updateError } = await updateFinishedMatchScores();
    setUpdatingScores(false);

    if (updateError) {
      setError(updateError);
      return;
    }

    setUpdatedCount(count);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Admin" showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.description}>
          Sync 2026 FIFA World Cup fixtures from football-data.org into Supabase.
        </Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Match Sync</Text>
          <Text style={styles.cardDescription}>
            Fetches all World Cup matches (competition WC, season 2025) and upserts them into the
            matches table.
          </Text>
          <AuthButton title="Sync Matches" onPress={handleSyncMatches} loading={syncing} />
          {syncedCount !== null ? (
            <Text style={styles.resultText}>{syncedCount} matches synced</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Score Updates</Text>
          <Text style={styles.cardDescription}>
            Re-fetches finished matches and updates scores and status in Supabase.
          </Text>
          <AuthButton
            title="Update Scores"
            onPress={handleUpdateScores}
            loading={updatingScores}
          />
          {updatedCount !== null ? (
            <Text style={styles.resultText}>{updatedCount} matches updated</Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  content: {
    gap: 16,
    paddingBottom: 32,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  description: {
    color: '#888888',
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
    padding: 20,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  cardDescription: {
    color: '#888888',
    fontSize: 14,
    lineHeight: 20,
  },
  resultText: {
    color: '#00C853',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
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
