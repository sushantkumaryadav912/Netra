import { View, Text, StyleSheet, Image } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Navigation } from 'lucide-react-native';
import { Button } from '@/src/components/ui';
import { colors, typography, spacing } from '@/src/theme';

export default function WelcomeScreen() {
  return (
    <LinearGradient
      colors={[colors.primary[800], colors.primary[500]]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Navigation color={colors.textInverse} size={40} strokeWidth={2} />
            </View>
            <Text style={styles.logoText}>NETRA</Text>
          </View>

          <View style={styles.heroContainer}>
            <Text style={styles.heroTitle}>Indoor AR Navigation</Text>
            <Text style={styles.heroSubtitle}>for SIT Pune</Text>
            <Text style={styles.heroDescription}>
              Find any classroom, lab, or facility inside the campus. Scan your surroundings and
              follow AR-guided routes to your destination.
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            label="Get Started"
            onPress={() => router.push('/(auth)/login')}
            variant="secondary"
            size="lg"
            fullWidth
          />
          <Button
            label="Continue with Google"
            onPress={() => router.push('/(auth)/login')}
            variant="ghost"
            size="lg"
            fullWidth
          />
          <Text style={styles.signInText}>
            Already have an account?{' '}
            <Text style={styles.signInLink} onPress={() => router.push('/(auth)/login')}>
              Sign in
            </Text>
          </Text>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safe: {
    flex: 1,
  paddingHorizontal: spacing[24],
  paddingBottom: spacing[32],
  justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing[40],
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[16],
  },
  logoText: {
    ...typography.display,
    color: colors.textInverse,
    letterSpacing: 4,
  },
  heroContainer: {
    alignItems: 'center',
  },
  heroTitle: {
    ...typography.heading1,
    color: colors.textInverse,
    textAlign: 'center',
  },
  heroSubtitle: {
    ...typography.heading2,
    color: colors.accent[300],
    textAlign: 'center',
    marginTop: spacing[4],
  },
  heroDescription: {
    ...typography.body,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginTop: spacing[16],
    paddingHorizontal: spacing[16],
  },
  actions: {
    gap: spacing[12],
  },
  signInText: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: spacing[8],
  },
  signInLink: {
    color: colors.textInverse,
    fontWeight: '600',
  },
});
