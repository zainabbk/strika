import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/components/auth/AuthButton';
import { ScreenHeader } from '@/components/groups/ScreenHeader';
import { useAuth } from '@/lib/context/auth';
import { getMatchById, isMatchStarted } from '@/lib/services/matches';
import { getPrediction, upsertPrediction } from '@/lib/services/predictions';
import type { Match } from '@/types';

function formatKickoff(kickoffAt: string): string {
  const date = new Date(kickoffAt);
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatStage(match: Match): string {
  return match.stage;
}

function parseScore(value: string): number | null {
  if (value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

function normalizeParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

export default function PredictionScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const params = useLocalSearchParams<{ matchId: string; groupId: string }>();
  const matchId = normalizeParam(params.matchId);
  const groupId = normalizeParam(params.groupId);

  const [match, setMatch] = useState<Match | null>(null);
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [hasExistingPrediction, setHasExistingPrediction] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLocked = match ? isMatchStarted(match) : false;

  const loadData = useCallback(async () => {
    if (!matchId || !groupId) {
      setError('Missing match or group information.');
      setLoading(false);
      return;
    }

    if (!session?.user.id) {
      setError('You must be signed in to make a prediction.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [matchResult, predictionResult] = await Promise.all([
      getMatchById(matchId),
      getPrediction(session.user.id, matchId, groupId),
    ]);

    if (matchResult.error || !matchResult.data) {
      setError(matchResult.error ?? 'Match not found.');
      setMatch(null);
      setLoading(false);
      return;
    }

    setMatch(matchResult.data);

    if (predictionResult.error) {
      setError(predictionResult.error);
    }

    if (predictionResult.data) {
      setHasExistingPrediction(true);
      setHomeScore(String(predictionResult.data.predicted_home_score));
      setAwayScore(String(predictionResult.data.predicted_away_score));
    } else {
      setHasExistingPrediction(false);
      setHomeScore('');
      setAwayScore('');
    }

    setLoading(false);
  }, [groupId, matchId, session?.user.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit() {
    if (!session?.user.id || !matchId || !groupId || isLocked) {
      return;
    }

    const parsedHome = parseScore(homeScore);
    const parsedAway = parseScore(awayScore);

    if (parsedHome === null || parsedAway === null) {
      setError('Please enter valid whole-number scores for both teams.');
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);

    const { error: submitError } = await upsertPrediction(
      session.user.id,
      matchId,
      groupId,
      parsedHome,
      parsedAway,
    );

    setSubmitting(false);

    if (submitError) {
      setError(submitError);
      return;
    }

    const message = hasExistingPrediction ? 'Prediction updated!' : 'Prediction submitted!';
    setSuccessMessage(message);
    setHasExistingPrediction(true);

    setTimeout(() => {
      router.replace(`/groups/${groupId}`);
    }, 1200);
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader title="Prediction" showBack />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      </SafeAreaView>
    );
  }

  if (!match) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader title="Prediction" showBack />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error ?? 'Match not found.'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Prediction" showBack />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.matchCard}>
            <Text style={styles.stage}>{formatStage(match)}</Text>
            <View style={styles.teamsRow}>
              <Text style={styles.team} numberOfLines={2}>
                {match.home_team}
              </Text>
              <Text style={styles.vs}>vs</Text>
              <Text style={[styles.team, styles.teamRight]} numberOfLines={2}>
                {match.away_team}
              </Text>
            </View>
            <Text style={styles.kickoff}>{formatKickoff(match.kickoff_time)}</Text>
          </View>

          {isLocked ? (
            <View style={styles.lockedBanner}>
              <Text style={styles.lockedText}>Prediction locked</Text>
              <Text style={styles.lockedSubtext}>This match has already started.</Text>
            </View>
          ) : null}

          <View style={styles.predictionCard}>
            <Text style={styles.predictionLabel}>Your Prediction</Text>

            {successMessage ? (
              <View style={styles.successBox}>
                <Text style={styles.successBoxText}>{successMessage}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorBoxText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.scoreRow}>
              <View style={styles.scoreInputGroup}>
                <Text style={styles.scoreTeamLabel} numberOfLines={1}>
                  {match.home_team}
                </Text>
                <TextInput
                  style={[styles.scoreInput, isLocked && styles.scoreInputDisabled]}
                  value={homeScore}
                  onChangeText={setHomeScore}
                  keyboardType="number-pad"
                  maxLength={2}
                  editable={!isLocked && !successMessage}
                  placeholder="0"
                  placeholderTextColor="#666666"
                />
              </View>

              <Text style={styles.scoreDivider}>-</Text>

              <View style={styles.scoreInputGroup}>
                <Text style={[styles.scoreTeamLabel, styles.scoreTeamLabelRight]} numberOfLines={1}>
                  {match.away_team}
                </Text>
                <TextInput
                  style={[styles.scoreInput, isLocked && styles.scoreInputDisabled]}
                  value={awayScore}
                  onChangeText={setAwayScore}
                  keyboardType="number-pad"
                  maxLength={2}
                  editable={!isLocked && !successMessage}
                  placeholder="0"
                  placeholderTextColor="#666666"
                />
              </View>
            </View>

            {!isLocked && !successMessage ? (
              <AuthButton
                title={hasExistingPrediction ? 'Update Prediction' : 'Submit Prediction'}
                onPress={handleSubmit}
                loading={submitting}
              />
            ) : null}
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
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  matchCard: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 20,
  },
  stage: {
    color: '#00C853',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  teamsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  team: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
  },
  teamRight: {
    textAlign: 'right',
  },
  vs: {
    color: '#666666',
    fontSize: 14,
    fontWeight: '500',
  },
  kickoff: {
    color: '#888888',
    fontSize: 14,
  },
  lockedBanner: {
    backgroundColor: '#2A1515',
    borderColor: '#FF5252',
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  lockedText: {
    color: '#FF8A80',
    fontSize: 16,
    fontWeight: '700',
  },
  lockedSubtext: {
    color: '#CC6666',
    fontSize: 14,
  },
  predictionCard: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 14,
    borderWidth: 1,
    gap: 16,
    padding: 20,
  },
  predictionLabel: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '600',
  },
  successBox: {
    backgroundColor: '#1B3D24',
    borderColor: '#00C853',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  successBoxText: {
    color: '#00C853',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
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
  errorBoxText: {
    color: '#FF8A80',
    fontSize: 14,
    lineHeight: 20,
  },
  scoreRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 12,
  },
  scoreInputGroup: {
    flex: 1,
    gap: 8,
  },
  scoreTeamLabel: {
    color: '#888888',
    fontSize: 13,
    fontWeight: '500',
  },
  scoreTeamLabelRight: {
    textAlign: 'right',
  },
  scoreInput: {
    backgroundColor: '#252525',
    borderColor: '#333333',
    borderRadius: 12,
    borderWidth: 1,
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingVertical: 14,
    textAlign: 'center',
  },
  scoreInputDisabled: {
    opacity: 0.5,
  },
  scoreDivider: {
    color: '#666666',
    fontSize: 28,
    fontWeight: '300',
    marginBottom: 18,
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
