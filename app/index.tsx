import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/lib/context/auth';
import { hasCompletedOnboarding } from '@/lib/onboarding';

export default function Index() {
  const { session, isLoading } = useAuth();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function checkOnboarding() {
      if (!session) {
        if (isActive) {
          setOnboardingChecked(true);
        }
        return;
      }

      const complete = await hasCompletedOnboarding();

      if (isActive) {
        setOnboardingComplete(complete);
        setOnboardingChecked(true);
      }
    }

    if (!isLoading) {
      checkOnboarding();
    }

    return () => {
      isActive = false;
    };
  }, [isLoading, session]);

  if (isLoading || (session && !onboardingChecked)) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#00C853" />
      </View>
    );
  }

  if (session) {
    if (!onboardingComplete) {
      return <Redirect href="/onboarding" />;
    }

    return <Redirect href="/(tabs)/home" />;
  }

  return <Redirect href="/auth/login" />;
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
    flex: 1,
    justifyContent: 'center',
  },
});
