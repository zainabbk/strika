import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

interface AuthButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'filled' | 'outline';
}

export function AuthButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'filled',
}: AuthButtonProps) {
  const isDisabled = loading || disabled;
  const isOutline = variant === 'outline';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        isOutline && styles.buttonOutline,
        isDisabled && styles.buttonDisabled,
        pressed && !isDisabled && styles.buttonPressed,
      ]}>
      {loading ? (
        <ActivityIndicator color={isOutline ? '#00C853' : '#0A0A0A'} />
      ) : (
        <Text style={[styles.buttonText, isOutline && styles.buttonTextOutline]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: '#00C853',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderColor: '#00C853',
    borderWidth: 2,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#0A0A0A',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonTextOutline: {
    color: '#00C853',
  },
});
