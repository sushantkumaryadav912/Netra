import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, typography, radius, spacing, shadows } from '@/src/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  elevation?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Card({ children, style, elevation = 'sm' }: CardProps) {
  return (
    <View style={[styles.card, shadows[elevation], style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[16],
    borderWidth: 1,
    borderColor: colors.border,
  },
});
