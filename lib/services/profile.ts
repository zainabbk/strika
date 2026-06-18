import { supabase } from '@/lib/supabase';
import type { Profile, ProfileStats } from '@/types';

type ServiceResult<T> = {
  data: T;
  error: string | null;
};

export async function getProfile(userId: string): Promise<ServiceResult<Profile | null>> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: 'Profile not found.' };
  }

  return { data: data as Profile, error: null };
}

export async function updatePushToken(
  userId: string,
  pushToken: string,
): Promise<ServiceResult<Profile | null>> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      push_token: pushToken,
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Profile, error: null };
}

export async function getProfileStats(userId: string): Promise<ServiceResult<ProfileStats | null>> {
  const [profileResult, predictionsResult, groupsResult] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('predictions').select('points_earned').eq('user_id', userId),
    supabase.from('group_members').select('id', { count: 'exact', head: true }).eq('user_id', userId),
  ]);

  if (profileResult.error) {
    return { data: null, error: profileResult.error.message };
  }

  if (!profileResult.data) {
    return { data: null, error: 'Profile not found.' };
  }

  if (predictionsResult.error) {
    return { data: null, error: predictionsResult.error.message };
  }

  if (groupsResult.error) {
    return { data: null, error: groupsResult.error.message };
  }

  const predictions = predictionsResult.data ?? [];
  const totalPoints = predictions.reduce((sum, prediction) => sum + (prediction.points_earned ?? 0), 0);

  return {
    data: {
      profile: profileResult.data as Profile,
      totalPredictions: predictions.length,
      totalPoints,
      groupsCount: groupsResult.count ?? 0,
    },
    error: null,
  };
}

export async function updateProfile(
  userId: string,
  updates: { username: string; favorite_team: string | null },
): Promise<ServiceResult<Profile | null>> {
  const trimmedUsername = updates.username.trim();
  const trimmedFavoriteTeam = updates.favorite_team?.trim() || null;

  if (!trimmedUsername) {
    return { data: null, error: 'Username is required.' };
  }

  if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
    return { data: null, error: 'Username can only contain letters, numbers, and underscores.' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: trimmedUsername,
      favorite_team: trimmedFavoriteTeam,
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Profile, error: null };
}

function getAvatarExtension(uri: string): string {
  const match = uri.toLowerCase().match(/\.([a-z0-9]+)(?:\?|$)/);
  return match?.[1] ?? 'jpg';
}

function getAvatarContentType(extension: string): string {
  switch (extension) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'heic':
      return 'image/heic';
    default:
      return 'image/jpeg';
  }
}

export async function uploadAvatar(
  userId: string,
  imageUri: string,
): Promise<ServiceResult<Profile | null>> {
  const extension = getAvatarExtension(imageUri);
  const filePath = `${userId}/${Date.now()}.${extension}`;
  const contentType = getAvatarContentType(extension);

  const imageResponse = await fetch(imageUri);

  if (!imageResponse.ok) {
    return { data: null, error: 'Unable to read the selected image.' };
  }

  const arrayBuffer = await imageResponse.arrayBuffer();

  const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, arrayBuffer, {
    contentType,
    upsert: true,
  });

  if (uploadError) {
    return { data: null, error: uploadError.message };
  }

  const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);

  const { data, error } = await supabase
    .from('profiles')
    .update({
      avatar_url: publicUrlData.publicUrl,
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Profile, error: null };
}
