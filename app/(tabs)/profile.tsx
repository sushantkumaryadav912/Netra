import { View, Text, StyleSheet, Pressable, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import {
  User as UserIcon,
  Settings,
  Navigation,
  Palette,
  Shield,
  Info,
  MessageSquare,
  Lock,
  LogOut,
  ChevronRight,
  Bell,
  BarChart3,
  Bug,
  Map as MapIcon,
  Zap,
} from 'lucide-react-native';
import { Card, Button } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { colors, typography, spacing, radius } from '@/src/theme';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const updatePreferences = useAuthStore((s) => s.updatePreferences);
  const prefs = user?.preferences;

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/welcome');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <Text style={styles.profileName}>{user?.name || 'User'}</Text>
          <Text style={styles.profileEmail}>{user?.email || 'No email'}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Navigation Preferences</Text>
          <Card>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Zap color={colors.primary[500]} size={20} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Auto Re-route</Text>
                <Text style={styles.settingDesc}>Recalculate when off route</Text>
              </View>
              <Switch
                value={prefs?.autoReroute ?? true}
                onValueChange={(v) => updatePreferences({ autoReroute: v })}
                trackColor={{ false: colors.neutral[200], true: colors.primary[400] }}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <MapIcon color={colors.primary[500]} size={20} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Offline Maps</Text>
                <Text style={styles.settingDesc}>Cache maps for offline use</Text>
              </View>
              <Switch
                value={prefs?.offlineMaps ?? true}
                onValueChange={(v) => updatePreferences({ offlineMaps: v })}
                trackColor={{ false: colors.neutral[200], true: colors.primary[400] }}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Navigation color={colors.primary[500]} size={20} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>AR Mode</Text>
                <Text style={styles.settingDesc}>{prefs?.arMode === 'auto' ? 'Automatic' : prefs?.arMode || 'Automatic'}</Text>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications & Privacy</Text>
          <Card>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Bell color={colors.primary[500]} size={20} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Notifications</Text>
                <Text style={styles.settingDesc}>Push notifications</Text>
              </View>
              <Switch
                value={prefs?.notifications ?? true}
                onValueChange={(v) => updatePreferences({ notifications: v })}
                trackColor={{ false: colors.neutral[200], true: colors.primary[400] }}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <BarChart3 color={colors.primary[500]} size={20} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Analytics</Text>
                <Text style={styles.settingDesc}>Help improve Netra</Text>
              </View>
              <Switch
                value={prefs?.analytics ?? true}
                onValueChange={(v) => updatePreferences({ analytics: v })}
                trackColor={{ false: colors.neutral[200], true: colors.primary[400] }}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Bug color={colors.primary[500]} size={20} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Crash Reports</Text>
                <Text style={styles.settingDesc}>Auto-report crashes</Text>
              </View>
              <Switch
                value={prefs?.crashReports ?? true}
                onValueChange={(v) => updatePreferences({ crashReports: v })}
                trackColor={{ false: colors.neutral[200], true: colors.primary[400] }}
              />
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>More</Text>
          <Card>
            <Pressable style={styles.settingRow}>
              <View style={styles.settingIcon}><Palette color={colors.neutral[600]} size={20} /></View>
              <Text style={styles.settingLabel}>Appearance</Text>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow}>
              <View style={styles.settingIcon}><Shield color={colors.neutral[600]} size={20} /></View>
              <Text style={styles.settingLabel}>Permissions</Text>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow}>
              <View style={styles.settingIcon}><MessageSquare color={colors.neutral[600]} size={20} /></View>
              <Text style={styles.settingLabel}>Feedback</Text>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow}>
              <View style={styles.settingIcon}><Lock color={colors.neutral[600]} size={20} /></View>
              <Text style={styles.settingLabel}>Privacy</Text>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow}>
              <View style={styles.settingIcon}><Info color={colors.neutral[600]} size={20} /></View>
              <Text style={styles.settingLabel}>About Netra</Text>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
          </Card>
        </View>

        <View style={styles.signOutContainer}>
          <Button label="Sign Out" onPress={handleSignOut} variant="danger" fullWidth size="lg" />
        </View>

        <Text style={styles.version}>Netra v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  profileHeader: {
    alignItems: 'center',
    paddingTop: spacing[24],
    paddingBottom: spacing[20],
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[12],
  },
  avatarText: {
    ...typography.display,
    color: colors.textInverse,
  },
  profileName: {
    ...typography.heading1,
    color: colors.textPrimary,
  },
  profileEmail: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing[4],
  },
  section: {
    paddingHorizontal: spacing[20],
    marginBottom: spacing[20],
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: spacing[8],
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[12],
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.neutral[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  settingDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  signOutContainer: {
    paddingHorizontal: spacing[20],
    paddingBottom: spacing[16],
  },
  version: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingBottom: spacing[24],
  },
});
