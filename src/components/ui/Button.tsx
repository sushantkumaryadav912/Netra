import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle, View } from 'react-native';
import { colors, typography, radius, spacing } from '@/src/theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  textStyle,
  icon,
}: ButtonProps) {
  const variantStyles = getVariantStyles(variant);
  const sizeStyles = getSizeStyles(size);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        variantStyles.container,
        sizeStyles.container,
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyles.spinner} size="small" />
      ) : (
        <>
          {icon && <View style={styles.iconWrapper}>{icon}</View>}
          <Text style={[styles.label, variantStyles.text, sizeStyles.text, textStyle]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

function getVariantStyles(variant: ButtonVariant) {
  switch (variant) {
    case 'primary':
      return {
        container: { backgroundColor: colors.primary[500] },
        text: { color: colors.textInverse },
        spinner: colors.textInverse,
      };
    case 'secondary':
      return {
        container: { backgroundColor: colors.neutral[100] },
        text: { color: colors.textPrimary },
        spinner: colors.textPrimary,
      };
    case 'outline':
      return {
        container: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary[500] },
        text: { color: colors.primary[500] },
        spinner: colors.primary[500],
      };
    case 'ghost':
      return {
        container: { backgroundColor: 'transparent' },
        text: { color: colors.primary[500] },
        spinner: colors.primary[500],
      };
    case 'danger':
      return {
        container: { backgroundColor: colors.error[500] },
        text: { color: colors.textInverse },
        spinner: colors.textInverse,
      };
    case 'success':
      return {
        container: { backgroundColor: colors.success[500] },
        text: { color: colors.textInverse },
        spinner: colors.textInverse,
      };
  }
}

function getSizeStyles(size: ButtonSize) {
  switch (size) {
    case 'sm':
      return {
        container: { paddingVertical: spacing[8], paddingHorizontal: spacing[16] },
        text: { fontSize: 14 },
      };
    case 'md':
      return {
        container: { paddingVertical: spacing[12], paddingHorizontal: spacing[20] },
        text: { fontSize: 16 },
      };
    case 'lg':
      return {
        container: { paddingVertical: spacing[16], paddingHorizontal: spacing[24] },
        text: { fontSize: 18 },
      };
  }
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  label: {
    ...typography.button,
  },
  iconWrapper: {
    marginRight: 8,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
});
