import { View, Text, StyleSheet, Image as RNImage } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '@/src/components/ui';
import { colors, typography, spacing } from '@/src/theme';

export default function WelcomeScreen() {
  return (
    <LinearGradient
      colors={[colors.primary[800], colors.primary[500]]}
      style={styles.container}
    >
      <StatusBar hidden={true} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <RNImage
                source={require('@/assets/images/Netra_Logo.png')}
                style={{ width: 80, height: 80, borderRadius: 40 }}
                resizeMode="contain"
              />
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
            onPress={() => router.push('/(auth)/register')}
            variant="secondary"
            size="lg"
            fullWidth
          />
          <Button
            label="Sign In"
            onPress={() => router.push('/(auth)/login')}
            variant="ghost"
            size="lg"
            fullWidth
            textStyle={styles.signInButtonText}
            style={styles.signInButton}
          />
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
  signInButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});


