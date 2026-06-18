import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchCard } from '@/components/matches/MatchCard';
import { StrikaTitle } from '@/components/StrikaTitle';
import { useAuth } from '@/lib/context/auth';
import { scheduleAllUpcomingReminders } from '@/lib/notifications';
import { getUpcomingMatches } from '@/lib/services/matches';
import { getProfile } from '@/lib/services/profile';
import type { Match } from '@/types';

export default function HomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [username, setUsername] = useState('there');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMatches = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    const userId = session?.user.id;
    const [matchesResult, profileResult] = await Promise.all([
      getUpcomingMatches(),
      userId ? getProfile(userId) : Promise.resolve({ data: null, error: null }),
    ]);

    if (matchesResult.error) {
      setError(matchesResult.error);
      setMatches([]);
    } else {
      setMatches(matchesResult.data);
      scheduleAllUpcomingReminders(matchesResult.data).catch(() => {
        // Local reminder scheduling is best-effort.
      });
    }

    if (profileResult.data?.username) {
      setUsername(profileResult.data.username);
    }

    setLoading(false);
    setRefreshing(false);
  }, [session?.user.id]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
      <View style={styles.headerWrapper}>
        <LinearGradient
          colors={['rgba(0, 200, 83, 0.2)', 'rgba(0, 200, 83, 0)']}
          style={styles.headerGradient}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
        <View style={styles.header}>
          <StrikaTitle size={36} style={styles.brandTitle} />
          <Text style={styles.greeting}>Hey {username} 👋</Text>
          <Text style={styles.subtitle}>World Cup 2026 🏆</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Upcoming Matches</Text>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : matches.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>⚽</Text>
          <Text style={styles.emptyText}>No upcoming matches</Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MatchCard match={item} />}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadMatches(true)}
              tintColor="#00C853"
              colors={['#00C853']}
            />
          }
        />
      )}

      {/* DEV-only admin link — hidden in production builds via __DEV__ */}
      {__DEV__ ? (
        <Pressable
          onPress={() => router.push('/admin')}
          style={({ pressed }) => [styles.adminLink, pressed && styles.adminLinkPressed]}>
          <Text style={styles.adminText}>Admin</Text>
        </Pressable>
      ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  container: {
    flex: 1,
  },
  adminLink: {
    alignItems: 'center',
    paddingBottom: 8,
    paddingTop: 4,
  },
  adminLinkPressed: {
    opacity: 0.6,
  },
  adminText: {
    color: '#666666',
    fontSize: 12,
    fontWeight: '500',
  },
  headerWrapper: {
    overflow: 'hidden',
    position: 'relative',
  },
  headerGradient: {
    height: 120,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  header: {
    paddingBottom: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  brandTitle: {
    marginBottom: 8,
    textAlign: 'left',
  },
  greeting: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#00C853',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  sectionTitle: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    marginTop: 8,
    paddingHorizontal: 20,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    color: '#666666',
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
