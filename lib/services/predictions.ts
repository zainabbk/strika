import { supabase } from '@/lib/supabase';
import type { Prediction } from '@/types';

type ServiceResult<T> = {
  data: T;
  error: string | null;
};

export async function getPrediction(
  userId: string,
  matchId: string,
  groupId: string,
): Promise<ServiceResult<Prediction | null>> {
  const { data, error } = await supabase
    .from('predictions')
    .select('*')
    .eq('user_id', userId)
    .eq('match_id', matchId)
    .eq('group_id', groupId)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data as Prediction) ?? null, error: null };
}

export async function upsertPrediction(
  userId: string,
  matchId: string,
  groupId: string,
  homeScore: number,
  awayScore: number,
): Promise<ServiceResult<Prediction | null>> {
  if (!Number.isInteger(homeScore) || !Number.isInteger(awayScore)) {
    return { data: null, error: 'Scores must be whole numbers.' };
  }

  if (homeScore < 0 || awayScore < 0) {
    return { data: null, error: 'Scores cannot be negative.' };
  }

  const { data: existing, error: existingError } = await getPrediction(userId, matchId, groupId);

  if (existingError) {
    return { data: null, error: existingError };
  }

  if (existing) {
    const { data, error } = await supabase
      .from('predictions')
      .update({
        predicted_home_score: homeScore,
        predicted_away_score: awayScore,
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as Prediction, error: null };
  }

  const { data, error } = await supabase
    .from('predictions')
    .insert({
      user_id: userId,
      match_id: matchId,
      group_id: groupId,
      predicted_home_score: homeScore,
      predicted_away_score: awayScore,
      points_earned: null,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Prediction, error: null };
}
