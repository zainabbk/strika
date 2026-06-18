import { supabase } from '@/lib/supabase';
import type {
  Group,
  GroupMemberWithProfile,
  GroupWithMemberCount,
  LeaderboardEntry,
} from '@/types';

const INVITE_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type ServiceResult<T> = {
  data: T;
  error: string | null;
};

function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += INVITE_CODE_CHARS[Math.floor(Math.random() * INVITE_CODE_CHARS.length)];
  }
  return code;
}

export async function getUserGroups(userId: string): Promise<ServiceResult<GroupWithMemberCount[]>> {
  const { data: memberships, error: membershipError } = await supabase
    .from('group_members')
    .select(
      `
      group_id,
      groups (
        id,
        name,
        invite_code,
        created_by,
        created_at
      )
    `,
    )
    .eq('user_id', userId);

  if (membershipError) {
    return { data: [], error: membershipError.message };
  }

  const groups = (memberships ?? [])
    .map((membership) => {
      const groupData = membership.groups;
      if (Array.isArray(groupData)) {
        return groupData[0] as Group | undefined;
      }
      return groupData as Group | null;
    })
    .filter((group): group is Group => group != null);

  if (groups.length === 0) {
    return { data: [], error: null };
  }

  const groupIds = groups.map((group) => group.id);
  const { data: memberRows, error: countError } = await supabase
    .from('group_members')
    .select('group_id')
    .in('group_id', groupIds);

  if (countError) {
    return { data: [], error: countError.message };
  }

  const memberCounts = (memberRows ?? []).reduce<Record<string, number>>((counts, row) => {
    counts[row.group_id] = (counts[row.group_id] ?? 0) + 1;
    return counts;
  }, {});

  const groupsWithCounts = groups.map((group) => ({
    ...group,
    member_count: memberCounts[group.id] ?? 0,
  }));

  return {
    data: groupsWithCounts.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    ),
    error: null,
  };
}

export async function createGroup(
  name: string,
  userId: string,
): Promise<ServiceResult<Group | null>> {
  const trimmedName = name.trim();

  if (!trimmedName) {
    return { data: null, error: 'Please enter a group name.' };
  }

  let inviteCode = generateInviteCode();
  let group: Group | null = null;
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from('groups')
      .insert({
        name: trimmedName,
        invite_code: inviteCode,
        created_by: userId,
      })
      .select()
      .single();

    if (!error && data) {
      group = data as Group;
      break;
    }

    lastError = error?.message ?? 'Unable to create group.';
    inviteCode = generateInviteCode();
  }

  if (!group) {
    return { data: null, error: lastError };
  }

  const { data: member, error: memberError } = await supabase
    .from('group_members')
    .insert({
      group_id: group.id,
      user_id: userId,
      joined_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (memberError) {
    const isDuplicateMember = memberError.code === '23505';

    if (!isDuplicateMember) {
      await supabase.from('groups').delete().eq('id', group.id);
      return { data: null, error: memberError.message };
    }
  }

  if (!member && memberError?.code !== '23505') {
    await supabase.from('groups').delete().eq('id', group.id);
    return { data: null, error: 'Unable to add you as a group member.' };
  }

  return { data: group, error: null };
}

export async function joinGroup(
  inviteCode: string,
  userId: string,
): Promise<ServiceResult<Group | null>> {
  const normalizedCode = inviteCode.trim().toUpperCase();

  if (!normalizedCode) {
    return { data: null, error: 'Please enter an invite code.' };
  }

  const { data: group, error: groupError } = await supabase
    .from('groups')
    .select('*')
    .eq('invite_code', normalizedCode)
    .maybeSingle();

  if (groupError) {
    return { data: null, error: groupError.message };
  }

  if (!group) {
    return { data: null, error: 'Group not found. Check the invite code and try again.' };
  }

  const { data: existingMember, error: existingError } = await supabase
    .from('group_members')
    .select('id')
    .eq('group_id', group.id)
    .eq('user_id', userId)
    .maybeSingle();

  if (existingError) {
    return { data: null, error: existingError.message };
  }

  if (existingMember) {
    return { data: group as Group, error: null };
  }

  const { error: memberError } = await supabase.from('group_members').insert({
    group_id: group.id,
    user_id: userId,
  });

  if (memberError) {
    return { data: null, error: memberError.message };
  }

  return { data: group as Group, error: null };
}

export async function getGroupById(groupId: string): Promise<ServiceResult<Group | null>> {
  const { data, error } = await supabase.from('groups').select('*').eq('id', groupId).maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: 'Group not found.' };
  }

  return { data: data as Group, error: null };
}

export async function getGroupMembers(
  groupId: string,
): Promise<ServiceResult<GroupMemberWithProfile[]>> {
  const { data, error } = await supabase
    .from('group_members')
    .select(
      `
      id,
      user_id,
      joined_at,
      profiles (
        username
      )
    `,
    )
    .eq('group_id', groupId)
    .order('joined_at', { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }

  const members = (data ?? []).map((row) => {
    const profileData = row.profiles as { username: string } | { username: string }[] | null;
    const profile = Array.isArray(profileData) ? profileData[0] : profileData;
    return {
      id: row.id,
      user_id: row.user_id,
      joined_at: row.joined_at,
      username: profile?.username ?? 'Unknown',
    };
  });

  return { data: members, error: null };
}

export async function getGroupLeaderboard(
  groupId: string,
): Promise<ServiceResult<LeaderboardEntry[]>> {
  const { data: members, error: membersError } = await getGroupMembers(groupId);

  if (membersError) {
    return { data: [], error: membersError };
  }

  const { data, error } = await supabase
    .from('predictions')
    .select('user_id, points_earned')
    .eq('group_id', groupId);

  if (error) {
    return { data: [], error: error.message };
  }

  const pointsByUser = (data ?? []).reduce<Record<string, number>>((totals, row) => {
    totals[row.user_id] = (totals[row.user_id] ?? 0) + (row.points_earned ?? 0);
    return totals;
  }, {});

  const leaderboard = members
    .map((member) => ({
      user_id: member.user_id,
      username: member.username,
      total_points: pointsByUser[member.user_id] ?? 0,
      rank: 0,
    }))
    .sort((a, b) => b.total_points - a.total_points)
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

  return { data: leaderboard, error: null };
}
