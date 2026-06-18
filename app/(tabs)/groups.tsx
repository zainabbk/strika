import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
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

import { GroupCard } from '@/components/groups/GroupCard';
import { AuthButton } from '@/components/auth/AuthButton';
import { useAuth } from '@/lib/context/auth';
import { getUserGroups } from '@/lib/services/groups';
import type { GroupWithMemberCount } from '@/types';

export default function GroupsScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [groups, setGroups] = useState<GroupWithMemberCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadGroups = useCallback(
    async (isRefresh = false) => {
      if (!session?.user.id) {
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const { data, error: fetchError } = await getUserGroups(session.user.id);

      if (fetchError) {
        setError(fetchError);
        setGroups([]);
      } else {
        setGroups(data);
      }

      setLoading(false);
      setRefreshing(false);
    },
    [session?.user.id],
  );

  useFocusEffect(
    useCallback(() => {
      loadGroups();
    }, [loadGroups]),
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>My Groups</Text>
          <Text style={styles.headerSubtitle}>
            Create a group and invite friends to compete on match predictions
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/groups/create')}
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
          <Ionicons name="add" size={26} color="#00C853" />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : groups.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>👥</Text>
          <Text style={styles.emptyTitle}>No groups yet</Text>
          <Text style={styles.emptySubtitle}>Get started by creating or joining a group</Text>
          <View style={styles.emptyButtonsRow}>
            <View style={styles.emptyButtonHalf}>
              <AuthButton title="Create Group" onPress={() => router.push('/groups/create')} />
            </View>
            <View style={styles.emptyButtonHalf}>
              <AuthButton
                title="Join Group"
                variant="outline"
                onPress={() => router.push('/groups/join')}
              />
            </View>
          </View>
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GroupCard group={item} onPress={() => router.push(`/groups/${item.id}`)} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadGroups(true)}
              tintColor="#00C853"
              colors={['#00C853']}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  headerText: {
    flex: 1,
    gap: 4,
    paddingRight: 12,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#666666',
    fontSize: 14,
    lineHeight: 20,
  },
  addButton: {
    padding: 4,
  },
  addButtonPressed: {
    opacity: 0.7,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#666666',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 28,
    textAlign: 'center',
  },
  emptyButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  emptyButtonHalf: {
    flex: 1,
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
