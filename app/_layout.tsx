import { BebasNeue_400Regular, useFonts } from '@expo-google-fonts/bebas-neue';
import { Stack, usePathname, useRouter, useSegments, type Href } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { AuthProvider, useAuth } from '@/lib/context/auth';
import { handleNotificationResponse, registerForPushNotifications } from '@/lib/notifications';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash screen may already be hidden in development hot reload.
});

export const unstable_settings = {
  initialRouteName: 'index',
};

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const pathname = usePathname();
  const segments = useSegments();
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    BebasNeue_400Regular,
  });

  useEffect(() => {
    if (!isLoading && fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {
        // Splash screen may already be hidden.
      });
    }
  }, [isLoading, fontsLoaded]);

  useEffect(() => {
    if (isLoading || !fontsLoaded) {
      return;
    }

    // Let app/index.tsx handle the initial redirect from /
    if (pathname === '/' || pathname === '/index') {
      return;
    }

    const rootSegment = segments[0];

    const inAuthGroup = rootSegment === 'auth';

    if (!session && !inAuthGroup) {
      router.replace('/auth/login');
      return;
    }

    if (session && inAuthGroup) {
      router.replace('/');
    }
  }, [session, isLoading, fontsLoaded, segments, router, pathname]);

  useEffect(() => {
    if (!session?.user.id) {
      return;
    }

    registerForPushNotifications(session.user.id).catch(() => {
      // Push registration is best-effort; local reminders still work.
    });
  }, [session?.user.id]);

  useEffect(() => {
    function onNotificationResponse(response: Notifications.NotificationResponse) {
      handleNotificationResponse(response, (href) => router.push(href as Href));
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(onNotificationResponse);

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          onNotificationResponse(response);
        }
      })
      .catch(() => {
        // No cold-start notification to handle.
      });

    return () => subscription.remove();
  }, [router]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }}>
        <Stack.Screen name="onboarding" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#0A0A0A',
  },
});
