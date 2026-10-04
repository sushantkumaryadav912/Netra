import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Mail, Lock, ArrowLeft } from 'lucide-react-native';
import { Button, Input, IconButton, GoogleIcon } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { useOnboardingStore } from '@/src/store/onboardingStore';
import { colors, typography, spacing } from '@/src/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, signInWithGoogle, isLoading, error, clearError } = useAuthStore();

  const handleSignIn = async () => {
    await signIn(email, password);
    if (useAuthStore.getState().isAuthenticated) {
      const hasCompleted = useOnboardingStore.getState().hasCompletedOnboarding;
      if (!hasCompleted) {
        router.replace('/(onboarding)');
      } else {
        router.replace('/(tabs)/home');
      }
    }
  };

  const handleGoogle = async () => {
    await signInWithGoogle();
    if (useAuthStore.getState().isAuthenticated) {
      const hasCompleted = useOnboardingStore.getState().hasCompletedOnboarding;
      if (!hasCompleted) {
        router.replace('/(onboarding)');
      } else {
        router.replace('/(tabs)/home');
      }
    }
  };

  const handleBack = () => {
    clearError();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/welcome');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" animated />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <IconButton onPress={handleBack} icon={<ArrowLeft color={colors.textPrimary} size={22} />} />
            <Text style={styles.headerTitle}>Sign In</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={styles.body}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to continue navigating SIT Pune.</Text>

            <View style={styles.form}>
              <Input
                label="Email"
                value={email}
                onChangeText={(text) => { setEmail(text); clearError(); }}
                placeholder="you@example.com"
                keyboardType="email-address"
                leftIcon={<Mail color={colors.textTertiary} size={20} />}
              />
              <Input
                label="Password"
                value={password}
                onChangeText={(text) => { setPassword(text); clearError(); }}
                placeholder="Enter your password"
                secureTextEntry
                leftIcon={<Lock color={colors.textTertiary} size={20} />}
              />

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Pressable onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>

              <Button
                label={isLoading ? 'Signing in...' : 'Sign In'}
                onPress={handleSignIn}
                loading={isLoading}
                fullWidth
                size="lg"
              />

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <Button
                label="Continue with Google"
                onPress={handleGoogle}
                variant="outline"
                fullWidth
                size="lg"
                icon={<GoogleIcon size={20} />}
              />
            </View>

            <Text style={styles.signUpText}>
              Don't have an account?{' '}
              <Text style={styles.signUpLink} onPress={() => router.push('/(auth)/register')}>
                Create one
              </Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing[24],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[8],
  },
  headerTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  body: {
    flex: 1,
    paddingHorizontal: spacing[24],
    paddingTop: spacing[16],
  },
  title: {
    ...typography.heading1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing[4],
  },
  form: {
    marginTop: spacing[32],
  },
  errorText: {
    ...typography.caption,
    color: colors.error[500],
    marginBottom: spacing[8],
  },
  forgotText: {
    ...typography.caption,
    color: colors.primary[500],
    textAlign: 'right',
    marginBottom: spacing[16],
    fontWeight: '500',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing[20],
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    ...typography.caption,
    color: colors.textTertiary,
    marginHorizontal: spacing[12],
  },
  signUpText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 'auto',
    marginBottom: spacing[24],
  },
  signUpLink: {
    color: colors.primary[500],
    fontWeight: '600',
  },
});
