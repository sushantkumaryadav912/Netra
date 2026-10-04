import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Mail, Lock, User, ArrowLeft } from 'lucide-react-native';
import { Button, Input, IconButton, GoogleIcon } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { useOnboardingStore } from '@/src/store/onboardingStore';
import { colors, typography, spacing } from '@/src/theme';

const SIT_EMAIL_DOMAIN = 'sitpune.edu.in';

function isSITEmail(email: string): boolean {
  return email.toLowerCase().trim().endsWith('@' + SIT_EMAIL_DOMAIN);
}

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const { signUp, signInWithGoogle, isLoading, error, clearError } = useAuthStore();

  const handleRegister = async () => {
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    if (!isSITEmail(email)) {
      setLocalError(`Only @${SIT_EMAIL_DOMAIN} email addresses are allowed.`);
      return;
    }
    setLocalError(null);
    await signUp(name, email, password);
    if (useAuthStore.getState().isAuthenticated) {
      useOnboardingStore.getState().reset();
      router.replace('/(onboarding)');
    }
  };

  const handleGoogle = async () => {
    await signInWithGoogle();
    if (useAuthStore.getState().isAuthenticated) {
      useOnboardingStore.getState().reset();
      router.replace('/(onboarding)');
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
            <Text style={styles.headerTitle}>Create Account</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={styles.body}>
            <Text style={styles.title}>Join Netra</Text>
            <Text style={styles.subtitle}>Create an account to start navigating SIT Pune.</Text>

            <View style={styles.form}>
              <Input
                label="Name"
                value={name}
                onChangeText={(text) => { setName(text); clearError(); setLocalError(null); }}
                placeholder="Enter your full name"
                leftIcon={<User color={colors.textTertiary} size={20} />}
              />
              <Input
                label="Email"
                value={email}
                onChangeText={(text) => { setEmail(text); clearError(); setLocalError(null); }}
                placeholder={`you@${SIT_EMAIL_DOMAIN}`}
                keyboardType="email-address"
                leftIcon={<Mail color={colors.textTertiary} size={20} />}
              />
              <Text style={styles.emailHint}>
                Only @{SIT_EMAIL_DOMAIN} email addresses are accepted.
              </Text>
              <Input
                label="Password"
                value={password}
                onChangeText={(text) => { setPassword(text); setLocalError(null); }}
                placeholder="At least 6 characters"
                secureTextEntry
                leftIcon={<Lock color={colors.textTertiary} size={20} />}
              />
              <Input
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={(text) => { setConfirmPassword(text); setLocalError(null); }}
                placeholder="Re-enter your password"
                secureTextEntry
                leftIcon={<Lock color={colors.textTertiary} size={20} />}
              />

              {(error || localError) && (
                <Text style={styles.errorText}>{error || localError}</Text>
              )}

              <Button
                label={isLoading ? 'Creating account...' : 'Create Account'}
                onPress={handleRegister}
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

            <Text style={styles.signInText}>
              Already have an account?{' '}
              <Text style={styles.signInLink} onPress={() => router.push('/(auth)/login')}>
                Sign in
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
    marginTop: spacing[24],
  },
  errorText: {
    ...typography.caption,
    color: colors.error[500],
    marginBottom: spacing[8],
  },
  emailHint: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: -spacing[8],
    marginBottom: spacing[12],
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
  signInText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[24],
    marginBottom: spacing[24],
  },
  signInLink: {
    color: colors.primary[500],
    fontWeight: '600',
  },
});

