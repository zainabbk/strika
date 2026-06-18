import { supabase } from '@/lib/supabase';
import type { Match } from '@/types';

type UpcomingMatchesResult = {
  data: Match[];
  error: string | null;
};

export async function getUpcomingMatches(): Promise<UpcomingMatchesResult> {
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .or(`status.eq.live,and(status.eq.upcoming,kickoff_time.gte.${now})`)
    .order('kickoff_time', { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data as Match[]) ?? [], error: null };
}

export async function getMatchById(
  matchId: string,
): Promise<{ data: Match | null; error: string | null }> {
  const { data, error } = await supabase.from('matches').select('*').eq('id', matchId).maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: 'Match not found.' };
  }

  return { data: data as Match, error: null };
}

export function isMatchStarted(match: Match): boolean {
  return new Date(match.kickoff_time).getTime() < Date.now();
}
