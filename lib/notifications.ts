/*
-- Run this in the Supabase SQL Editor:

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS push_token text;

*/

import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { updatePushToken } from '@/lib/services/profile';
import type { Match } from '@/types';

const ANDROID_CHANNEL_ID = 'match-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function getReminderIdentifier(matchId: string, type: 'reminder' | 'deadline'): string {
  return `match-${type}-${matchId}`;
}

function getProjectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Match Reminders',
    description: 'Reminders for upcoming World Cup matches and prediction deadlines',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#00C853',
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });
}

function getTriggerDate(kickoffTime: string, minutesBefore: number): Date | null {
  const kickoff = new Date(kickoffTime);
  const trigger = new Date(kickoff.getTime() - minutesBefore * 60 * 1000);

  if (Number.isNaN(kickoff.getTime()) || trigger.getTime() <= Date.now()) {
    return null;
  }

  return trigger;
}

async function scheduleLocalNotification(
  identifier: string,
  title: string,
  body: string,
  triggerDate: Date,
  matchId: string,
  type: 'match_reminder' | 'deadline_reminder',
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title,
      body,
      sound: 'default',
      data: {
        type,
        matchId,
      },
      ...(Platform.OS === 'android' && { channelId: ANDROID_CHANNEL_ID }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });
}

export async function registerForPushNotifications(userId: string): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  await ensureAndroidNotificationChannel();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId = getProjectId();

  if (!projectId) {
    console.warn('Missing EAS projectId — push token registration skipped.');
    return null;
  }

  try {
    const pushToken = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = pushToken.data;

    const { error } = await updatePushToken(userId, token);

    if (error) {
      console.warn('Failed to save push token:', error);
    }

    return token;
  } catch (error) {
    console.warn('Failed to register for push notifications:', error);
    return null;
  }
}

export async function scheduleMatchReminder(match: Match): Promise<void> {
  if (match.status !== 'upcoming') {
    return;
  }

  const triggerDate = getTriggerDate(match.kickoff_time, 60);

  if (!triggerDate) {
    return;
  }

  await ensureAndroidNotificationChannel();

  await scheduleLocalNotification(
    getReminderIdentifier(match.id, 'reminder'),
    'Match starting soon!',
    `⚽ Match starting soon! ${match.home_team} vs ${match.away_team} — make your prediction!`,
    triggerDate,
    match.id,
    'match_reminder',
  );
}

export async function scheduleDeadlineReminder(match: Match): Promise<void> {
  if (match.status !== 'upcoming') {
    return;
  }

  const triggerDate = getTriggerDate(match.kickoff_time, 5);

  if (!triggerDate) {
    return;
  }

  await ensureAndroidNotificationChannel();

  await scheduleLocalNotification(
    getReminderIdentifier(match.id, 'deadline'),
    'Last chance to predict!',
    `⏰ Last chance! Predict ${match.home_team} vs ${match.away_team} before it's too late`,
    triggerDate,
    match.id,
    'deadline_reminder',
  );
}

export async function cancelMatchReminder(matchId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(getReminderIdentifier(matchId, 'reminder'));
  await Notifications.cancelScheduledNotificationAsync(getReminderIdentifier(matchId, 'deadline'));
}

export async function scheduleAllUpcomingReminders(matches: Match[]): Promise<void> {
  await ensureAndroidNotificationChannel();

  const upcomingMatches = matches.filter((match) => match.status === 'upcoming');

  await Promise.all(
    upcomingMatches.map(async (match) => {
      await cancelMatchReminder(match.id);
      await scheduleMatchReminder(match);
      await scheduleDeadlineReminder(match);
    }),
  );
}

export function handleNotificationResponse(
  response: Notifications.NotificationResponse,
  navigate: (href: string) => void,
): void {
  const data = response.notification.request.content.data as {
    type?: string;
    matchId?: string;
  };

  if (!data?.matchId) {
    navigate('/(tabs)/home');
    return;
  }

  if (data.type === 'match_reminder' || data.type === 'deadline_reminder') {
    navigate('/(tabs)/home');
    return;
  }

  navigate('/(tabs)/home');
}
