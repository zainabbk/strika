import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchCard } from '@/components/matches/MatchCard';
import { ScreenHeader } from '@/components/groups/ScreenHeader';
import {
  getGroupById,
  getGroupLeaderboard,
  getGroupMembers,
} from '@/lib/services/groups';
import { getUpcomingMatches } from '@/lib/services/matches';
import type { Group, GroupMemberWithProfile, LeaderboardEntry, Match } from '@/types';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMemberWithProfile[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGroup = useCallback(async () => {
    if (!id) {
      setError('Group not found.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [groupResult, membersResult, leaderboardResult, matchesResult] = await Promise.all([
      getGroupById(id),
      getGroupMembers(id),
      getGroupLeaderboard(id),
      getUpcomingMatches(),
    ]);

    if (groupResult.error || !groupResult.data) {
      setError(groupResult.error ?? 'Group not found.');
      setGroup(null);
      setMembers([]);
      setLeaderboard([]);
      setLoading(false);
      return;
    }

    setGroup(groupResult.data);
    setMembers(membersResult.data);
    setLeaderboard(leaderboardResult.data);
    setMatches(matchesResult.data);

    if (membersResult.error) {
      setError(membersResult.error);
    } else if (leaderboardResult.error) {
      setError(leaderboardResult.error);
    } else if (matchesResult.error) {
      setError(matchesResult.error);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  async function handleShareInvite() {
    if (!group) {
      return;
    }

    await Share.share({
      message: `Join my World Cup group "${group.name}"!\n\nInvite code: ${group.invite_code}`,
    });
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader title="Group" showBack />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      </SafeAreaView>
    );
  }

  if (error && !group) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader title="Group" showBack />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title={group?.name ?? 'Group'} showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.inviteCard}>
          <Text style={styles.inviteGroupName}>{group?.name}</Text>
          <Text style={styles.inviteLabel}>INVITE CODE</Text>
          <Text style={styles.inviteCode}>{group?.invite_code}</Text>
          <Pressable
            onPress={handleShareInvite}
            style={({ pressed }) => [styles.shareButton, pressed && styles.shareButtonPressed]}>
            <Text style={styles.shareButtonText}>Share</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Members</Text>
        <View style={styles.sectionCard}>
          {members.length === 0 ? (
            <Text style={styles.emptySectionText}>No members yet</Text>
          ) : (
            members.map((member, index) => (
              <View
                key={member.id}
                style={[styles.memberRow, index === members.length - 1 && styles.memberRowLast]}>
                <Text style={styles.memberName}>{member.username}</Text>
              </View>
            ))
          )}
        </View>

        <Text style={styles.sectionTitle}>Leaderboard</Text>
        <View style={styles.sectionCard}>
          {leaderboard.length === 0 ? (
            <Text style={styles.emptySectionText}>No predictions scored yet</Text>
          ) : (
            leaderboard.map((entry) => (
              <View key={entry.user_id} style={styles.leaderboardRow}>
                <View style={styles.rankBadge}>
                  <Text style={styles.rankText}>{entry.rank}</Text>
                </View>
                <Text style={styles.leaderboardName}>{entry.username}</Text>
                <Text style={styles.leaderboardPoints}>{entry.total_points} pts</Text>
              </View>
            ))
          )}
        </View>

        <Text style={styles.sectionTitle}>Make Predictions</Text>
        <View style={styles.matchesList}>
          {matches.length === 0 ? (
            <View style={styles.sectionCard}>
              <Text style={styles.emptySectionText}>No upcoming matches</Text>
            </View>
          ) : (
            matches.map((match) => <MatchCard key={match.id} match={match} groupId={id} />)
          )}
        </View>

        {error ? <Text style={styles.inlineError}>{error}</Text> : null}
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
    gap: 12,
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
  inviteCard: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 20,
  },
  inviteGroupName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  inviteLabel: {
    color: '#666666',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.5,
  },
  inviteCode: {
    color: '#FFFFFF',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 6,
  },
  shareButton: {
    alignItems: 'center',
    backgroundColor: '#00C853',
    borderRadius: 12,
    marginTop: 4,
    paddingVertical: 14,
  },
  shareButtonPressed: {
    opacity: 0.85,
  },
  shareButtonText: {
    color: '#0A0A0A',
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  matchesList: {
    gap: 12,
  },
  sectionCard: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  memberRow: {
    borderBottomColor: '#2A2A2A',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  memberRowLast: {
    borderBottomWidth: 0,
  },
  memberName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  leaderboardRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
  },
  rankBadge: {
    alignItems: 'center',
    backgroundColor: '#252525',
    borderRadius: 8,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  rankText: {
    color: '#00C853',
    fontSize: 14,
    fontWeight: '700',
  },
  leaderboardName: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  leaderboardPoints: {
    color: '#888888',
    fontSize: 15,
    fontWeight: '600',
  },
  emptySectionText: {
    color: '#666666',
    fontSize: 15,
    textAlign: 'center',
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  inlineError: {
    color: '#FF8A80',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
