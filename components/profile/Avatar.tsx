import { Image, StyleSheet, Text, View } from 'react-native';

interface AvatarProps {
  username: string;
  avatarUrl: string | null;
  size?: number;
}

function getInitials(username: string): string {
  const parts = username.trim().split(/[\s_]+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return username.slice(0, 2).toUpperCase();
}

export function Avatar({ username, avatarUrl, size = 88 }: AvatarProps) {
  const fontSize = size * 0.32;

  if (avatarUrl) {
    return (
      <Image
        source={{ uri: avatarUrl }}
        style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
      />
    );
  }

  return (
    <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.initials, { fontSize }]}>{getInitials(username)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: '#1A1A1A',
  },
  placeholder: {
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderColor: '#00C853',
    borderWidth: 2,
    justifyContent: 'center',
  },
  initials: {
    color: '#00C853',
    fontWeight: '700',
  },
});
