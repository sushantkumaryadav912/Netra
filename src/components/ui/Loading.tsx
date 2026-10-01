import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '@/src/theme';

interface LoadingProps {
  message?: string;
  fullscreen?: boolean;
}

export function Loading({ message, fullscreen = false }: LoadingProps) {
  return (
    <View style={[styles.container, fullscreen && styles.fullscreen]}>
      <ActivityIndicator size="large" color={colors.primary[500]} />
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[24],
  },
  fullscreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing[12],
  },
});
