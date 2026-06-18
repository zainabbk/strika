import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMatchStageLabel } from '@/lib/matchStage';
import { formatTeamWithFlag } from '@/lib/teamFlags';
import type { Match } from '@/types';

interface MatchCardProps {
  match: Match;
  groupId?: string;
}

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

function MatchCardContent({ match }: { match: Match }) {
  const isFinished = match.status === 'finished';
  const hasScore = match.home_score !== null && match.away_score !== null;

  return (
    <>
      <Text style={styles.stage}>{formatMatchStageLabel(match.stage)}</Text>
      <View style={styles.teamsRow}>
        <Text style={styles.team} numberOfLines={2}>
          {formatTeamWithFlag(match.home_team)}
        </Text>
        {isFinished && hasScore ? (
          <Text style={styles.score}>
            {match.home_score} - {match.away_score}
          </Text>
        ) : (
          <Text style={styles.vs}>vs</Text>
        )}
        <Text style={[styles.team, styles.teamRight]} numberOfLines={2}>
          {formatTeamWithFlag(match.away_team)}
        </Text>
      </View>
      <Text style={styles.kickoff}>{formatKickoff(match.kickoff_time)}</Text>
      {match.status === 'live' ? (
        <View style={styles.liveBadge}>
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      ) : null}
    </>
  );
}

export function MatchCard({ match, groupId }: MatchCardProps) {
  const router = useRouter();

  function handlePress() {
    if (groupId) {
      router.push(`/predictions/${match.id}?groupId=${groupId}`);
      return;
    }

    router.push(`/matches/${match.id}`);
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <MatchCardContent match={match} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderLeftColor: '#00C853',
    borderLeftWidth: 3,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  cardPressed: {
    opacity: 0.85,
  },
  stage: {
    color: '#00C853',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  teamsRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
  },
  team: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 22,
  },
  teamRight: {
    textAlign: 'right',
  },
  vs: {
    color: '#666666',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  score: {
    color: '#00C853',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  kickoff: {
    color: '#666666',
    fontSize: 14,
  },
  liveBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1B3D24',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveText: {
    color: '#00C853',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
