import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

interface AuthTextInputProps extends TextInputProps {
  label: string;
}

export function AuthTextInput({ label, style, ...props }: AuthTextInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#666666"
        style={[styles.input, style]}
        autoCorrect={false}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#252525',
    borderColor: '#333333',
    borderRadius: 12,
    borderWidth: 1,
    color: '#FFFFFF',
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
});
