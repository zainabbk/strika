import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { STRIKA_FONT_FAMILY } from '@/lib/fonts';

interface StrikaTitleProps {
  size?: number;
  style?: StyleProp<TextStyle>;
}

export function StrikaTitle({ size = 48, style }: StrikaTitleProps) {
  return (
    <Text style={[styles.title, { fontSize: size, lineHeight: size * 1.05 }, style]}>
      STRIKA
    </Text>
  );
}

const styles = StyleSheet.create({
  title: {
    color: '#FFFFFF',
    fontFamily: STRIKA_FONT_FAMILY,
    letterSpacing: 2,
    textAlign: 'center',
  },
});
