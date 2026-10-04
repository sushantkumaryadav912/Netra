import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing } from '@/src/theme';

export interface OnboardingSlideProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: [string, string];
}

export function OnboardingSlide({ icon, title, description, gradient }: OnboardingSlideProps) {
  return (
    <LinearGradient colors={gradient} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={styles.iconCircle}>{icon}</View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

export default OnboardingSlide;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  } as ViewStyle,
  safe: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[32],
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[32],
  },
  title: {
    ...typography.heading1,
    color: colors.textInverse,
    textAlign: 'center',
  },
  description: {
    ...typography.body,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginTop: spacing[12],
    lineHeight: 24,
  },
});
