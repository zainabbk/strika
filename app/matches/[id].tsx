import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/groups/ScreenHeader';
import { formatMatchStageLabel } from '@/lib/matchStage';
import { getMatchById } from '@/lib/services/matches';
import { formatTeamWithFlag } from '@/lib/teamFlags';
import type { Match } from '@/types';

function formatKickoff(kickoffAt: string): string {
  const date = new Date(kickoffAt);
  return date.toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatStatus(status: Match['status']): string {
  switch (status) {
    case 'live':
      return 'Live';
    case 'finished':
      return 'Finished';
    case 'postponed':
      return 'Postponed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Upcoming';
  }
}

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMatch = useCallback(async () => {
    if (!id) {
      setError('Match not found.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: fetchError } = await getMatchById(id);

    if (fetchError || !data) {
      setError(fetchError ?? 'Match not found.');
      setMatch(null);
    } else {
      setMatch(data);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadMatch();
  }, [loadMatch]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader title="Match" showBack />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      </SafeAreaView>
    );
  }

  if (!match) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader title="Match" showBack />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error ?? 'Match not found.'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isFinished = match.status === 'finished';
  const hasScore = match.home_score !== null && match.away_score !== null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Match" showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.stage}>{formatMatchStageLabel(match.stage)}</Text>
          <Text style={styles.status}>{formatStatus(match.status)}</Text>

          <View style={styles.teamsSection}>
            <Text style={styles.teamName}>{formatTeamWithFlag(match.home_team)}</Text>
            {isFinished && hasScore ? (
              <Text style={styles.score}>
                {match.home_score} - {match.away_score}
              </Text>
            ) : (
              <Text style={styles.vs}>vs</Text>
            )}
            <Text style={[styles.teamName, styles.teamNameAway]}>
              {formatTeamWithFlag(match.away_team)}
            </Text>
          </View>

          <View style={styles.metaSection}>
            <Text style={styles.metaLabel}>Kickoff</Text>
            <Text style={styles.metaValue}>{formatKickoff(match.kickoff_time)}</Text>
          </View>

          <View style={styles.metaSection}>
            <Text style={styles.metaLabel}>Stage</Text>
            <Text style={styles.metaValue}>{formatMatchStageLabel(match.stage)}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#0A0A0A',
    flex: 1,
  },
  content: {
    paddingBottom: 32,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  card: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderLeftColor: '#00C853',
    borderLeftWidth: 3,
    borderRadius: 16,
    borderWidth: 1,
    gap: 20,
    padding: 24,
  },
  stage: {
    color: '#00C853',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  status: {
    color: '#AAAAAA',
    fontSize: 14,
    fontWeight: '500',
  },
  teamsSection: {
    gap: 16,
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 30,
  },
  teamNameAway: {
    textAlign: 'right',
  },
  vs: {
    color: '#666666',
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
  },
  score: {
    color: '#00C853',
    fontSize: 36,
    fontWeight: '700',
    textAlign: 'center',
  },
  metaSection: {
    gap: 6,
  },
  metaLabel: {
    color: '#666666',
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  metaValue: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
