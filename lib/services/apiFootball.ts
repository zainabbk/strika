import { getAppExtra } from '@/lib/expoExtra';
import { supabase } from '@/lib/supabase';
import type { MatchStatus } from '@/types';

const API_BASE_URL = 'https://api.football-data.org/v4';
const WORLD_CUP_COMPETITION = 'WC';
const FALLBACK_SEASON = 2026;

type ServiceResult = {
  count: number;
  error: string | null;
};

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

export type MatchUpsertRow = {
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

function readEnvFootballDataApiKey(): string | undefined {
  if (typeof process === 'undefined') {
    return undefined;
  }

  const value = process.env.FOOTBALL_DATA_API_KEY;

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function getFootballDataApiKey(): string {
  const fromExtra = getAppExtra().footballDataApiKey;
  const fromEnv = readEnvFootballDataApiKey();
  const apiKey = fromExtra ?? fromEnv;

  console.log('[football-data.org] footballDataApiKey', {
    fromExtra: fromExtra ?? '(empty)',
    fromEnv: fromEnv ?? '(empty)',
    resolved: apiKey ?? '(empty)',
  });

  if (!apiKey) {
    throw new Error(
      'Missing FOOTBALL_DATA_API_KEY. Add it to your .env file and restart the Expo dev server.',
    );
  }

  return apiKey;
}

function getRateLimitResetSeconds(response: Response): string | null {
  return response.headers.get('X-RequestCounter-Reset');
}

function getRequestsAvailable(response: Response): string | null {
  return response.headers.get('X-Requests-Available');
}

function buildRateLimitMessage(response: Response): string {
  const resetSeconds = getRateLimitResetSeconds(response);
  const requestsAvailable = getRequestsAvailable(response);

  if (resetSeconds) {
    return `API rate limit reached (${requestsAvailable ?? '0'} requests left). Try again in ${resetSeconds} seconds.`;
  }

  return 'API rate limit reached. Please try again later.';
}

function assertRateLimit(response: Response): void {
  const requestsAvailable = getRequestsAvailable(response);

  if (response.status === 429 || requestsAvailable === '0') {
    throw new Error(buildRateLimitMessage(response));
  }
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

function getMatchEndpointUrls(statusFilter?: string): string[] {
  return [buildMatchesUrl(undefined, statusFilter), buildMatchesUrl(FALLBACK_SEASON, statusFilter)];
}

async function readResponseBody(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.trim() || '(empty response body)';
  } catch {
    return '(could not read response body)';
  }
}

async function fetchMatchesFromUrl(url: string): Promise<FootballDataMatch[]> {
  const headers = {
    'X-Auth-Token': getFootballDataApiKey(),
  };

  console.log('[football-data.org] GET', url);
  console.log('[football-data.org] Request headers', headers);

  const response = await fetch(url, { headers });

  assertRateLimit(response);

  if (!response.ok) {
    const body = await readResponseBody(response);
    const resetSeconds = getRateLimitResetSeconds(response);
    const resetSuffix = resetSeconds ? `\nRate limit resets in ${resetSeconds} seconds.` : '';

    console.error('[football-data.org] Request failed', {
      url,
      status: response.status,
      body,
    });

    throw new Error(
      `football-data.org request failed.\nURL: ${url}\nStatus: ${response.status}\nResponse: ${body}${resetSuffix}`,
    );
  }

  const body = await readResponseBody(response);
  let data: FootballDataMatchesResponse;

  try {
    data = JSON.parse(body) as FootballDataMatchesResponse;
  } catch {
    console.error('[football-data.org] Invalid JSON response', { url, body });
    throw new Error(
      `football-data.org returned invalid JSON.\nURL: ${url}\nResponse: ${body}`,
    );
  }

  if (data.message) {
    console.error('[football-data.org] API error message', { url, message: data.message });
    throw new Error(`football-data.org API error.\nURL: ${url}\nMessage: ${data.message}`);
  }

  console.log('[football-data.org] Success', {
    url,
    matchCount: data.matches?.length ?? 0,
  });

  return data.matches ?? [];
}

async function fetchMatchesFromApi(statusFilter?: string): Promise<FootballDataMatch[]> {
  const urls = getMatchEndpointUrls(statusFilter);
  const errors: string[] = [];

  for (const url of urls) {
    try {
      return await fetchMatchesFromUrl(url);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
    }
  }

  throw new Error(errors.join('\n\n---\n\n'));
}

async function upsertMatches(rows: MatchUpsertRow[]): Promise<number> {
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

export async function fetchWorldCupMatches(): Promise<ServiceResult> {
  try {
    const matches = await fetchMatchesFromApi();
    const validMatches = matches.filter(hasValidTeamNames);
    const rows = validMatches.map(mapMatchToRow);
    const count = await upsertMatches(rows);
    return { count, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to sync matches.';
    return { count: 0, error: message };
  }
}

export async function updateFinishedMatchScores(): Promise<ServiceResult> {
  try {
    const matches = await fetchMatchesFromApi('FINISHED');
    const rows = matches.map(mapMatchToRow);
    const count = await upsertMatches(rows);
    return { count, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update scores.';
    return { count: 0, error: message };
  }
}
