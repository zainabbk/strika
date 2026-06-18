/*
-- Run this in the Supabase SQL Editor to auto-score predictions when match results are updated:

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS favorite_team text;

CREATE OR REPLACE FUNCTION public.calculate_prediction_points(
  predicted_home integer,
  predicted_away integer,
  actual_home integer,
  actual_away integer
)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF predicted_home = actual_home AND predicted_away = actual_away THEN
    RETURN 5;
  END IF;

  IF predicted_home = predicted_away AND actual_home = actual_away THEN
    RETURN 4;
  END IF;

  IF (predicted_home > predicted_away AND actual_home > actual_away)
     OR (predicted_home < predicted_away AND actual_home < actual_away) THEN
    RETURN 3;
  END IF;

  RETURN 0;
END;
$$;

CREATE OR REPLACE FUNCTION public.score_predictions_for_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.home_score IS NULL OR NEW.away_score IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.home_score IS NOT DISTINCT FROM OLD.home_score
     AND NEW.away_score IS NOT DISTINCT FROM OLD.away_score THEN
    RETURN NEW;
  END IF;

  UPDATE public.predictions
  SET
    points_earned = public.calculate_prediction_points(
      predicted_home_score,
      predicted_away_score,
      NEW.home_score,
      NEW.away_score
    ),
    updated_at = NOW()
  WHERE match_id = NEW.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_score_predictions_on_match_update ON public.matches;

CREATE TRIGGER trigger_score_predictions_on_match_update
AFTER INSERT OR UPDATE OF home_score, away_score ON public.matches
FOR EACH ROW
EXECUTE FUNCTION public.score_predictions_for_match();
*/

import { supabase } from '@/lib/supabase';

type ServiceResult<T> = {
  data: T;
  error: string | null;
};

export function calculatePoints(
  predictedHome: number,
  predictedAway: number,
  actualHome: number,
  actualAway: number,
): number {
  if (predictedHome === actualHome && predictedAway === actualAway) {
    return 5;
  }

  if (predictedHome === predictedAway && actualHome === actualAway) {
    return 4;
  }

  const predictedHomeWin = predictedHome > predictedAway;
  const predictedAwayWin = predictedHome < predictedAway;
  const actualHomeWin = actualHome > actualAway;
  const actualAwayWin = actualHome < actualAway;

  if (
    (predictedHomeWin && actualHomeWin) ||
    (predictedAwayWin && actualAwayWin)
  ) {
    return 3;
  }

  return 0;
}

export async function updatePredictionPoints(matchId: string): Promise<ServiceResult<number>> {
  const { data: match, error: matchError } = await supabase
    .from('matches')
    .select('id, home_score, away_score')
    .eq('id', matchId)
    .maybeSingle();

  if (matchError) {
    return { data: 0, error: matchError.message };
  }

  if (!match) {
    return { data: 0, error: 'Match not found.' };
  }

  if (match.home_score === null || match.away_score === null) {
    return { data: 0, error: 'Match does not have final scores yet.' };
  }

  const { data: predictions, error: predictionsError } = await supabase
    .from('predictions')
    .select('id, predicted_home_score, predicted_away_score')
    .eq('match_id', matchId);

  if (predictionsError) {
    return { data: 0, error: predictionsError.message };
  }

  let updatedCount = 0;

  for (const prediction of predictions ?? []) {
    const points = calculatePoints(
      prediction.predicted_home_score,
      prediction.predicted_away_score,
      match.home_score,
      match.away_score,
    );

    const { error: updateError } = await supabase
      .from('predictions')
      .update({
        points_earned: points,
      })
      .eq('id', prediction.id);

    if (updateError) {
      return { data: updatedCount, error: updateError.message };
    }

    updatedCount += 1;
  }

  return { data: updatedCount, error: null };
}
