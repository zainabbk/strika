export type MatchStatus = 'upcoming' | 'live' | 'finished' | 'postponed' | 'cancelled';

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  favorite_team: string | null;
  push_token: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ProfileStats {
  profile: Profile;
  totalPredictions: number;
  totalPoints: number;
  groupsCount: number;
}

export interface Group {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export interface GroupWithMemberCount extends Group {
  member_count: number;
}

export interface GroupMemberWithProfile {
  id: string;
  user_id: string;
  joined_at: string;
  username: string;
}

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  total_points: number;
  rank: number;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
}

export interface Match {
  id: string;
  api_match_id: number;
  home_team: string;
  away_team: string;
  home_team_logo: string | null;
  away_team_logo: string | null;
  home_score: number | null;
  away_score: number | null;
  kickoff_time: string;
  status: MatchStatus;
  stage: string;
  created_at: string;
  updated_at?: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  match_id: string;
  group_id: string;
  predicted_home_score: number;
  predicted_away_score: number;
  points_earned: number | null;
  created_at: string;
  updated_at?: string;
}
