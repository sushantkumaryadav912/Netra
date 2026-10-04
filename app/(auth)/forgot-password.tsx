import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react-native';
import { Button, Input, IconButton } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { colors, typography, spacing } from '@/src/theme';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { resetPassword, isLoading, error, clearError } = useAuthStore();

  const handleReset = async () => {
    if (!email.includes('@')) return;
    await resetPassword(email);
    if (!useAuthStore.getState().error) {
      setSent(true);
    }
  };

  const handleBack = () => {
    clearError();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/login');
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
            <Text style={styles.headerTitle}>Reset Password</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={styles.body}>
            {sent ? (
              <View style={styles.sentContainer}>
                <CheckCircle color={colors.success[500]} size={64} />
                <Text style={styles.sentTitle}>Check your email</Text>
                <Text style={styles.sentMessage}>
                  We've sent a password reset link to {email}. Follow the instructions in the email to
                  reset your password.
                </Text>
                <Button label="Back to Sign In" onPress={() => router.replace('/(auth)/login')} fullWidth size="lg" />
              </View>
            ) : (
              <>
                <Text style={styles.title}>Forgot password?</Text>
                <Text style={styles.subtitle}>
                  Enter your email address and we'll send you a link to reset your password.
                </Text>
                <View style={styles.form}>
                  <Input
                    label="Email"
                    value={email}
                    onChangeText={(text) => { setEmail(text); clearError(); }}
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    leftIcon={<Mail color={colors.textTertiary} size={20} />}
                  />
                  {error && <Text style={styles.errorText}>{error}</Text>}
                  <Button label={isLoading ? 'Sending...' : 'Send Reset Link'} onPress={handleReset} loading={isLoading} fullWidth size="lg" />
                </View>
              </>
            )}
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
  sentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[16],
  },
  sentTitle: {
    ...typography.heading1,
    color: colors.textPrimary,
  },
  sentMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing[16],
  },
});
