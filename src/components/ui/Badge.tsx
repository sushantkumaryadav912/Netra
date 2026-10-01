import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, radius, spacing } from '@/src/theme';

type BadgeVariant = 'primary' | 'accent' | 'success' | 'warning' | 'error' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

export function Badge({ label, variant = 'neutral', size = 'sm' }: BadgeProps) {
  const variantStyle = getVariantStyle(variant);
  const sizeStyle = size === 'sm' ? styles.sm : styles.md;

  return (
    <View style={[styles.badge, variantStyle.container, sizeStyle]}>
      <Text style={[styles.label, variantStyle.text]}>{label}</Text>
    </View>
  );
}

function getVariantStyle(variant: BadgeVariant) {
  switch (variant) {
    case 'primary':
      return { container: { backgroundColor: colors.primary[50] }, text: { color: colors.primary[600] } };
    case 'accent':
      return { container: { backgroundColor: colors.accent[50] }, text: { color: colors.accent[600] } };
    case 'success':
      return { container: { backgroundColor: colors.success[50] }, text: { color: colors.success[600] } };
    case 'warning':
      return { container: { backgroundColor: colors.warning[50] }, text: { color: colors.warning[600] } };
    case 'error':
      return { container: { backgroundColor: colors.error[50] }, text: { color: colors.error[600] } };
    case 'neutral':
      return { container: { backgroundColor: colors.neutral[100] }, text: { color: colors.neutral[600] } };
  }
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[2],
    alignSelf: 'flex-start',
  },
  label: {
    ...typography.label,
  },
  sm: {
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[2],
  },
  md: {
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[4],
  },
});
