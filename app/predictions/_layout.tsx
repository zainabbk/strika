import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

export default function PredictionsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }}>
      <Stack.Screen name="[matchId]" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#0A0A0A',
  },
});
