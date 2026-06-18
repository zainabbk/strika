import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupWithMemberCount } from '@/types';

interface GroupCardProps {
  group: GroupWithMemberCount;
  onPress: () => void;
}

export function GroupCard({ group, onPress }: GroupCardProps) {
  const memberLabel = group.member_count === 1 ? '1 member' : `${group.member_count} members`;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {group.name}
        </Text>
        <Text style={styles.members}>{memberLabel}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#666666" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  cardPressed: {
    opacity: 0.85,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  members: {
    color: '#888888',
    fontSize: 14,
  },
});
