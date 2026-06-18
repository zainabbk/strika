import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/components/auth/AuthButton';
import { Avatar } from '@/components/profile/Avatar';
import { useAuth } from '@/lib/context/auth';
import { signOut } from '@/lib/services/auth';
import { getProfileStats, updateProfile, uploadAvatar } from '@/lib/services/profile';
import type { ProfileStats } from '@/types';

export default function ProfileScreen() {
  const router = useRouter();
  const { session } = useAuth();

  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editUsername, setEditUsername] = useState('');
  const [editFavoriteTeam, setEditFavoriteTeam] = useState('');
  const hasLoadedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadProfile() {
        if (!session?.user.id) {
          if (isActive) {
            setLoading(false);
          }
          return;
        }

        const showFullLoader = !hasLoadedRef.current;
        if (showFullLoader && isActive) {
          setLoading(true);
        }

        if (isActive) {
          setError(null);
        }

        const { data, error: fetchError } = await getProfileStats(session.user.id);

        if (!isActive) {
          return;
        }

        if (fetchError || !data) {
          setError(fetchError ?? 'Unable to load profile.');
          if (!hasLoadedRef.current) {
            setStats(null);
          }
        } else {
          setStats(data);
          setEditUsername(data.profile.username);
          setEditFavoriteTeam(data.profile.favorite_team ?? '');
          hasLoadedRef.current = true;
        }

        setLoading(false);
      }

      loadProfile();

      return () => {
        isActive = false;
      };
    }, [session?.user.id]),
  );

  function handleStartEdit() {
    if (!stats) {
      return;
    }

    setEditUsername(stats.profile.username);
    setEditFavoriteTeam(stats.profile.favorite_team ?? '');
    setError(null);
    setIsEditing(true);
  }

  function handleCancelEdit() {
    if (stats) {
      setEditUsername(stats.profile.username);
      setEditFavoriteTeam(stats.profile.favorite_team ?? '');
    }
    setError(null);
    setIsEditing(false);
  }

  async function handleSave() {
    if (!session?.user.id) {
      return;
    }

    setSaving(true);
    setError(null);

    const { data, error: saveError } = await updateProfile(session.user.id, {
      username: editUsername,
      favorite_team: editFavoriteTeam,
    });

    setSaving(false);

    if (saveError || !data) {
      setError(saveError ?? 'Unable to update profile.');
      return;
    }

    setStats((current) =>
      current
        ? {
            ...current,
            profile: data,
          }
        : null,
    );
    setIsEditing(false);
  }

  async function handleUploadPhoto() {
    if (!session?.user.id || uploadingPhoto) {
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setError('Photo library access is required to upload a profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]?.uri) {
      return;
    }

    setUploadingPhoto(true);
    setError(null);

    const { data, error: uploadError } = await uploadAvatar(session.user.id, result.assets[0].uri);

    setUploadingPhoto(false);

    if (uploadError || !data) {
      setError(uploadError ?? 'Unable to upload profile picture.');
      return;
    }

    setStats((current) =>
      current
        ? {
            ...current,
            profile: data,
          }
        : null,
    );
  }

  async function handleSignOut() {
    setSigningOut(true);
    setError(null);

    const { error: signOutError } = await signOut();
    setSigningOut(false);

    if (signOutError) {
      setError(signOutError);
      return;
    }

    router.replace('/auth/login');
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      </SafeAreaView>
    );
  }

  if (!stats) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error ?? 'Unable to load profile.'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={styles.screenTitle}>Profile</Text>
          {!isEditing ? (
            <Pressable onPress={handleStartEdit} style={styles.editButton}>
              <Text style={styles.editButtonText}>Edit</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.profileCard}>
          <Avatar username={stats.profile.username} avatarUrl={stats.profile.avatar_url} />

          {!isEditing ? (
            <Pressable
              onPress={handleUploadPhoto}
              disabled={uploadingPhoto}
              style={({ pressed }) => [styles.uploadButton, pressed && styles.uploadButtonPressed]}>
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color="#00C853" />
              ) : (
                <Text style={styles.uploadButtonText}>Upload Photo</Text>
              )}
            </Pressable>
          ) : null}

          {isEditing ? (
            <View style={styles.editForm}>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Username</Text>
                <TextInput
                  style={styles.input}
                  value={editUsername}
                  onChangeText={setEditUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="username"
                  placeholderTextColor="#666666"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Favorite Team</Text>
                <TextInput
                  style={styles.input}
                  value={editFavoriteTeam}
                  onChangeText={setEditFavoriteTeam}
                  autoCapitalize="words"
                  placeholder="e.g. Brazil"
                  placeholderTextColor="#666666"
                />
              </View>
              <View style={styles.editActions}>
                <Pressable onPress={handleCancelEdit} style={styles.cancelButton}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
                <View style={styles.saveButton}>
                  <AuthButton title="Save" onPress={handleSave} loading={saving} />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.profileInfo}>
              <Text style={styles.username}>{stats.profile.username}</Text>
              <Text style={styles.favoriteTeam}>
                {stats.profile.favorite_team
                  ? `Favorite team: ${stats.profile.favorite_team}`
                  : 'No favorite team set'}
              </Text>
            </View>
          )}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorBoxText}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Stats</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalPredictions}</Text>
            <Text style={styles.statLabel}>Predictions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalPoints}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.groupsCount}</Text>
            <Text style={styles.statLabel}>My Groups</Text>
          </View>
        </View>

        <View style={styles.signOutSection}>
          <AuthButton title="Sign Out" onPress={handleSignOut} loading={signingOut} />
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
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 16,
    paddingTop: 8,
  },
  screenTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  editButton: {
    padding: 4,
  },
  editButtonText: {
    color: '#00C853',
    fontSize: 16,
    fontWeight: '600',
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    padding: 24,
  },
  uploadButton: {
    alignItems: 'center',
    borderColor: '#00C853',
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    minWidth: 140,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  uploadButtonPressed: {
    opacity: 0.85,
  },
  uploadButtonText: {
    color: '#00C853',
    fontSize: 15,
    fontWeight: '600',
  },
  profileInfo: {
    alignItems: 'center',
    gap: 6,
  },
  username: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  favoriteTeam: {
    color: '#888888',
    fontSize: 15,
    textAlign: 'center',
  },
  editForm: {
    gap: 14,
    width: '100%',
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#252525',
    borderColor: '#333333',
    borderRadius: 12,
    borderWidth: 1,
    color: '#FFFFFF',
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  editActions: {
    gap: 12,
    marginTop: 4,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelButtonText: {
    color: '#888888',
    fontSize: 15,
    fontWeight: '500',
  },
  saveButton: {
    width: '100%',
  },
  errorBox: {
    backgroundColor: '#2A1515',
    borderColor: '#FF5252',
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorBoxText: {
    color: '#FF8A80',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    paddingVertical: 18,
  },
  statValue: {
    color: '#00C853',
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    color: '#888888',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  signOutSection: {
    marginTop: 32,
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
