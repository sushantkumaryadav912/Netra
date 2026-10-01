import { View, Text, StyleSheet, Pressable, StyleProp, ViewStyle } from 'react-native';
import { colors, typography, radius, spacing } from '@/src/theme';

interface IconButtonProps {
  onPress: () => void;
  icon: React.ReactNode;
  size?: number;
  variant?: 'default' | 'primary' | 'ghost';
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ onPress, icon, size = 44, variant = 'default', style }: IconButtonProps) {
  const containerStyle = getVariantStyle(variant);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        containerStyle,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

function getVariantStyle(variant: string) {
  switch (variant) {
    case 'primary':
      return { backgroundColor: colors.primary[500] };
    case 'ghost':
      return { backgroundColor: 'transparent' };
    default:
      return { backgroundColor: colors.neutral[100] };
  }
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
});
