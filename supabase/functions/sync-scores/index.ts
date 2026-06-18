import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0';

const API_BASE_URL = 'https://api.football-data.org/v4';
const WORLD_CUP_COMPETITION = 'WC';
const FALLBACK_SEASON = 2026;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type MatchStatus = 'upcoming' | 'live' | 'finished' | 'postponed' | 'cancelled';

type FootballDataTeam = {
  name?: string | null;
  crest?: string | null;
};

type FootballDataScore = {
  fullTime?: {
    home: number | null;
    away: number | null;
  };
};

type FootballDataMatch = {
  id: number;
  utcDate: string;
  status: string;
  stage: string;
  homeTeam: FootballDataTeam;
  awayTeam: FootballDataTeam;
  score?: FootballDataScore;
};

type FootballDataMatchesResponse = {
  matches?: FootballDataMatch[];
  message?: string;
};

type MatchUpsertRow = {
  api_match_id: number;
  home_team: string;
  away_team: string;
  home_team_logo: string | null;
  away_team_logo: string | null;
  kickoff_time: string;
  home_score: number | null;
  away_score: number | null;
  status: MatchStatus;
  stage: string;
  updated_at: string;
};

function getRequiredEnv(name: string): string {
  const value = Deno.env.get(name)?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function mapApiStatus(apiStatus: string): MatchStatus {
  switch (apiStatus) {
    case 'SCHEDULED':
    case 'TIMED':
      return 'upcoming';
    case 'IN_PLAY':
    case 'PAUSED':
      return 'live';
    case 'FINISHED':
    case 'AWARDED':
      return 'finished';
    case 'POSTPONED':
      return 'postponed';
    case 'CANCELLED':
    case 'SUSPENDED':
      return 'cancelled';
    default:
      return 'upcoming';
  }
}

function formatStage(stage: string): string {
  return stage
    .split('_')
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');
}

function hasValidTeamNames(match: FootballDataMatch): boolean {
  const homeTeam = match.homeTeam?.name?.trim();
  const awayTeam = match.awayTeam?.name?.trim();

  return Boolean(homeTeam && awayTeam);
}

function mapMatchToRow(match: FootballDataMatch): MatchUpsertRow {
  const homeTeam = match.homeTeam?.name?.trim() ?? '';
  const awayTeam = match.awayTeam?.name?.trim() ?? '';

  return {
    api_match_id: match.id,
    home_team: homeTeam,
    away_team: awayTeam,
    home_team_logo: match.homeTeam.crest ?? null,
    away_team_logo: match.awayTeam.crest ?? null,
    kickoff_time: match.utcDate,
    home_score: match.score?.fullTime?.home ?? null,
    away_score: match.score?.fullTime?.away ?? null,
    status: mapApiStatus(match.status),
    stage: formatStage(match.stage),
    updated_at: new Date().toISOString(),
  };
}

function buildMatchesUrl(season?: number, statusFilter?: string): string {
  const params = new URLSearchParams();

  if (season !== undefined) {
    params.set('season', String(season));
  }

  if (statusFilter) {
    params.set('status', statusFilter);
  }

  const query = params.toString();

  return `${API_BASE_URL}/competitions/${WORLD_CUP_COMPETITION}/matches${query ? `?${query}` : ''}`;
}

async function readResponseBody(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.trim() || '(empty response body)';
  } catch {
    return '(could not read response body)';
  }
}

async function fetchMatchesFromUrl(url: string, apiKey: string): Promise<FootballDataMatch[]> {
  const response = await fetch(url, {
    headers: {
      'X-Auth-Token': apiKey,
    },
  });

  const requestsAvailable = response.headers.get('X-Requests-Available');

  if (response.status === 429 || requestsAvailable === '0') {
    const resetSeconds = response.headers.get('X-RequestCounter-Reset');
    throw new Error(
      resetSeconds
        ? `football-data.org rate limit reached. Try again in ${resetSeconds} seconds.`
        : 'football-data.org rate limit reached.',
    );
  }

  if (!response.ok) {
    const body = await readResponseBody(response);
    throw new Error(
      `football-data.org request failed. URL: ${url} Status: ${response.status} Response: ${body}`,
    );
  }

  const body = await readResponseBody(response);
  const data = JSON.parse(body) as FootballDataMatchesResponse;

  if (data.message) {
    throw new Error(`football-data.org API error: ${data.message}`);
  }

  return data.matches ?? [];
}

async function fetchFinishedMatches(apiKey: string): Promise<FootballDataMatch[]> {
  const urls = [
    buildMatchesUrl(undefined, 'FINISHED'),
    buildMatchesUrl(FALLBACK_SEASON, 'FINISHED'),
  ];
  const errors: string[] = [];

  for (const url of urls) {
    try {
      return await fetchMatchesFromUrl(url, apiKey);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
    }
  }

  throw new Error(errors.join(' | '));
}

async function upsertMatches(
  supabase: ReturnType<typeof createClient>,
  rows: MatchUpsertRow[],
): Promise<number> {
  if (rows.length === 0) {
    return 0;
  }

  const { error } = await supabase.from('matches').upsert(rows, {
    onConflict: 'api_match_id',
  });

  if (error) {
    throw new Error(error.message);
  }

  return rows.length;
}

async function updateFinishedMatchScores(): Promise<number> {
  const footballDataApiKey = getRequiredEnv('FOOTBALL_DATA_API_KEY');
  const supabaseUrl = getRequiredEnv('SUPABASE_URL');
  const supabaseServiceRoleKey = getRequiredEnv('SUPABASE_SERVICE_ROLE_KEY');

  const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const matches = await fetchFinishedMatches(footballDataApiKey);
  const validMatches = matches.filter(hasValidTeamNames);
  const rows = validMatches.map(mapMatchToRow);

  return upsertMatches(supabase, rows);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const updatedCount = await updateFinishedMatchScores();

    return new Response(
      JSON.stringify({
        updatedCount,
        message: `${updatedCount} finished match(es) synced.`,
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to sync scores.';

    console.error('[sync-scores]', message);

    return new Response(
      JSON.stringify({
        updatedCount: 0,
        error: message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  }
});
