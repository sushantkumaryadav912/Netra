import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Switch, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import {
  User as UserIcon,
  Navigation,
  Palette,
  Shield,
  Info,
  MessageSquare,
  Lock,
  ChevronRight,
  Bell,
  BarChart3,
  Bug,
  Map as MapIcon,
  Zap,
  X,
  CheckCircle2,
  Star,
  Camera,
  Compass,
  Cpu,
  Layers,
  Sparkles,
  Sun,
  Moon,
  Monitor,
  Check,
  ShieldCheck,
  FileText,
  Smartphone,
} from 'lucide-react-native';
import { Card, Button, Badge, IconButton } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { colors, typography, spacing, radius } from '@/src/theme';

type ModalType = 'appearance' | 'permissions' | 'feedback' | 'privacy' | 'about' | null;

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const updatePreferences = useAuthStore((s) => s.updatePreferences);
  const prefs = user?.preferences;

  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');
  const [mapStyle, setMapStyle] = useState<'standard' | 'contrast' | 'ar'>('standard');

  // Feedback form state
  const [feedbackType, setFeedbackType] = useState<'bug' | 'feature' | 'map' | 'general'>('general');
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/welcome');
  };

  const submitFeedback = () => {
    if (!feedbackText.trim()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setFeedbackSuccess(true);
      setTimeout(() => {
        setFeedbackSuccess(false);
        setFeedbackText('');
        setActiveModal(null);
      }, 1800);
    }, 1000);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Enhanced Profile Hero Card */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.onlineDot} />
          </View>
          <Text style={styles.profileName}>{user?.name || 'User'}</Text>
          <Text style={styles.profileEmail}>{user?.email || 'No email'}</Text>

          <View style={styles.domainBadge}>
            <ShieldCheck color={colors.primary[600]} size={14} />
            <Text style={styles.domainBadgeText}>SIT Ecosystem Verified Student</Text>
          </View>

          {/* Quick Profile Campus Meta Grid */}
          <View style={styles.profileStatsRow}>
            <View style={styles.profileStatChip}>
              <Text style={styles.profileStatValue}>SIT Pune</Text>
              <Text style={styles.profileStatLabel}>Campus</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatChip}>
              <Text style={styles.profileStatValue}>Floor 4</Text>
              <Text style={styles.profileStatLabel}>Active Zone</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatChip}>
              <Text style={styles.profileStatValue}>AR Ready</Text>
              <Text style={styles.profileStatLabel}>Navigation</Text>
            </View>
          </View>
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
              <Badge label="Auto" variant="primary" />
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
          <Text style={styles.sectionTitle}>App Details & Preferences</Text>
          <Card>
            <Pressable style={styles.settingRow} onPress={() => setActiveModal('appearance')}>
              <View style={styles.settingIcon}><Palette color={colors.primary[500]} size={20} /></View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Appearance</Text>
                <Text style={styles.settingDesc}>Theme & map visual customization</Text>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow} onPress={() => setActiveModal('permissions')}>
              <View style={styles.settingIcon}><Shield color={colors.primary[500]} size={20} /></View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Permissions</Text>
                <Text style={styles.settingDesc}>Camera, motion sensors & storage</Text>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow} onPress={() => setActiveModal('feedback')}>
              <View style={styles.settingIcon}><MessageSquare color={colors.primary[500]} size={20} /></View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Feedback & Support</Text>
                <Text style={styles.settingDesc}>Report bugs or feature requests</Text>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow} onPress={() => setActiveModal('privacy')}>
              <View style={styles.settingIcon}><Lock color={colors.primary[500]} size={20} /></View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Privacy Policy</Text>
                <Text style={styles.settingDesc}>Industry-standard data protection</Text>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.settingRow} onPress={() => setActiveModal('about')}>
              <View style={styles.settingIcon}><Info color={colors.primary[500]} size={20} /></View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>About Netra</Text>
                <Text style={styles.settingDesc}>SIT Pune AR navigation project</Text>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
          </Card>
        </View>

        <View style={styles.signOutContainer}>
          <Button label="Sign Out" onPress={handleSignOut} variant="danger" fullWidth size="lg" />
        </View>

        <Text style={styles.version}>Netra v1.0.0 (Build 2026.10)</Text>
      </ScrollView>

      {/* --- APPEARANCE MODAL --- */}
      <Modal visible={activeModal === 'appearance'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Palette color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>Appearance</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSectionLabel}>COLOR THEME</Text>
              <View style={styles.optionGroup}>
                <Pressable style={[styles.optionCard, theme === 'system' && styles.optionCardActive]} onPress={() => setTheme('system')}>
                  <Monitor color={theme === 'system' ? colors.primary[500] : colors.neutral[600]} size={20} />
                  <Text style={[styles.optionText, theme === 'system' && styles.optionTextActive]}>System Default</Text>
                  {theme === 'system' && <Check color={colors.primary[500]} size={18} />}
                </Pressable>
                <Pressable style={[styles.optionCard, theme === 'light' && styles.optionCardActive]} onPress={() => setTheme('light')}>
                  <Sun color={theme === 'light' ? colors.primary[500] : colors.neutral[600]} size={20} />
                  <Text style={[styles.optionText, theme === 'light' && styles.optionTextActive]}>Light Theme</Text>
                  {theme === 'light' && <Check color={colors.primary[500]} size={18} />}
                </Pressable>
                <Pressable style={[styles.optionCard, theme === 'dark' && styles.optionCardActive]} onPress={() => setTheme('dark')}>
                  <Moon color={theme === 'dark' ? colors.primary[500] : colors.neutral[600]} size={20} />
                  <Text style={[styles.optionText, theme === 'dark' && styles.optionTextActive]}>Dark Ops Mode</Text>
                  {theme === 'dark' && <Check color={colors.primary[500]} size={18} />}
                </Pressable>
              </View>

              <Text style={[styles.modalSectionLabel, { marginTop: spacing[20] }]}>MAP RENDERING STYLE</Text>
              <View style={styles.optionGroup}>
                <Pressable style={[styles.optionCard, mapStyle === 'standard' && styles.optionCardActive]} onPress={() => setMapStyle('standard')}>
                  <MapIcon color={mapStyle === 'standard' ? colors.primary[500] : colors.neutral[600]} size={20} />
                  <Text style={[styles.optionText, mapStyle === 'standard' && styles.optionTextActive]}>Standard 2D Map</Text>
                  {mapStyle === 'standard' && <Check color={colors.primary[500]} size={18} />}
                </Pressable>
                <Pressable style={[styles.optionCard, mapStyle === 'contrast' && styles.optionCardActive]} onPress={() => setMapStyle('contrast')}>
                  <Layers color={mapStyle === 'contrast' ? colors.primary[500] : colors.neutral[600]} size={20} />
                  <Text style={[styles.optionText, mapStyle === 'contrast' && styles.optionTextActive]}>High Contrast Vector</Text>
                  {mapStyle === 'contrast' && <Check color={colors.primary[500]} size={18} />}
                </Pressable>
                <Pressable style={[styles.optionCard, mapStyle === 'ar' && styles.optionCardActive]} onPress={() => setMapStyle('ar')}>
                  <Sparkles color={mapStyle === 'ar' ? colors.primary[500] : colors.neutral[600]} size={20} />
                  <Text style={[styles.optionText, mapStyle === 'ar' && styles.optionTextActive]}>AR Enhanced HUD</Text>
                  {mapStyle === 'ar' && <Check color={colors.primary[500]} size={18} />}
                </Pressable>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button label="Done" onPress={() => setActiveModal(null)} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>

      {/* --- PERMISSIONS MODAL --- */}
      <Modal visible={activeModal === 'permissions'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Shield color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>App Permissions</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Card style={styles.permissionCard}>
                <View style={styles.permRow}>
                  <View style={styles.permIcon}><Camera color={colors.primary[500]} size={22} /></View>
                  <View style={styles.permInfo}>
                    <Text style={styles.permTitle}>Camera Access</Text>
                    <Text style={styles.permDesc}>Required for visual surroundings scanning (YOLO/OCR) and Unity AR navigation overlays.</Text>
                  </View>
                  <Badge label="Granted" variant="success" />
                </View>
              </Card>

              <Card style={styles.permissionCard}>
                <View style={styles.permRow}>
                  <View style={styles.permIcon}><Compass color={colors.primary[500]} size={22} /></View>
                  <View style={styles.permInfo}>
                    <Text style={styles.permTitle}>Motion Sensors & Gyroscope</Text>
                    <Text style={styles.permDesc}>Used for real-time compass heading and step tracking during indoor navigation.</Text>
                  </View>
                  <Badge label="Active" variant="success" />
                </View>
              </Card>

              <Card style={styles.permissionCard}>
                <View style={styles.permRow}>
                  <View style={styles.permIcon}><Smartphone color={colors.primary[500]} size={22} /></View>
                  <View style={styles.permInfo}>
                    <Text style={styles.permTitle}>Local Storage & Offline Caching</Text>
                    <Text style={styles.permDesc}>Stores SIT floor map graphs and navigation history locally for instant loading.</Text>
                  </View>
                  <Badge label="Granted" variant="success" />
                </View>
              </Card>

              <Card style={styles.permissionCard}>
                <View style={styles.permRow}>
                  <View style={styles.permIcon}><Bell color={colors.primary[500]} size={22} /></View>
                  <View style={styles.permInfo}>
                    <Text style={styles.permTitle}>Push Notifications</Text>
                    <Text style={styles.permDesc}>Provides step arrival alerts and route updates while navigating.</Text>
                  </View>
                  <Badge label="Enabled" variant="primary" />
                </View>
              </Card>
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button label="Close" onPress={() => setActiveModal(null)} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>

      {/* --- FEEDBACK MODAL --- */}
      <Modal visible={activeModal === 'feedback'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <MessageSquare color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>Send Feedback</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {feedbackSuccess ? (
                <View style={styles.successBox}>
                  <CheckCircle2 color={colors.success[600]} size={56} />
                  <Text style={styles.successTitle}>Thank You!</Text>
                  <Text style={styles.successMessage}>Your feedback has been submitted to the SIT Netra team.</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.modalSectionLabel}>FEEDBACK CATEGORY</Text>
                  <View style={styles.categoryRow}>
                    {(['general', 'bug', 'feature', 'map'] as const).map((cat) => (
                      <Pressable
                        key={cat}
                        style={[styles.categoryChip, feedbackType === cat && styles.categoryChipActive]}
                        onPress={() => setFeedbackType(cat)}
                      >
                        <Text style={[styles.categoryChipText, feedbackType === cat && styles.categoryChipTextActive]}>
                          {cat === 'general' ? 'General' : cat === 'bug' ? 'Bug Report' : cat === 'feature' ? 'Feature' : 'Map Fix'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={[styles.modalSectionLabel, { marginTop: spacing[16] }]}>EXPERIENCE RATING</Text>
                  <View style={styles.starRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Pressable key={star} onPress={() => setRating(star)}>
                        <Star
                          color={star <= rating ? '#F59E0B' : colors.neutral[300]}
                          fill={star <= rating ? '#F59E0B' : 'transparent'}
                          size={28}
                        />
                      </Pressable>
                    ))}
                  </View>

                  <Text style={[styles.modalSectionLabel, { marginTop: spacing[16] }]}>YOUR FEEDBACK</Text>
                  <TextInput
                    style={styles.feedbackInput}
                    multiline
                    numberOfLines={4}
                    placeholder="Tell us about your navigation experience or any issues found..."
                    placeholderTextColor={colors.textTertiary}
                    value={feedbackText}
                    onChangeText={setFeedbackText}
                  />
                </>
              )}
            </ScrollView>
            {!feedbackSuccess && (
              <View style={styles.modalFooter}>
                <Button
                  label={isSubmitting ? 'Submitting...' : 'Submit Feedback'}
                  onPress={submitFeedback}
                  loading={isSubmitting}
                  disabled={!feedbackText.trim() || isSubmitting}
                  fullWidth
                  size="lg"
                />
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* --- PRIVACY POLICY MODAL --- */}
      <Modal visible={activeModal === 'privacy'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Lock color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>Privacy Policy</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.privacySection}>
                <Text style={styles.privacyHeading}>Industry-Standard Data Protection</Text>
                <Text style={styles.privacyBody}>
                  Netra is committed to protecting the privacy and security of SIT Pune students, faculty, and campus visitors.
                </Text>
              </View>

              <View style={styles.privacySection}>
                <Text style={styles.privacySubheading}>1. Camera & Computer Vision Data</Text>
                <Text style={styles.privacyBody}>
                  Live camera streams are processed strictly on device for visual landmark detection (YOLO/OCR) and AR rendering. Video feeds are never stored, saved, or uploaded to any external server.
                </Text>
              </View>

              <View style={styles.privacySection}>
                <Text style={styles.privacySubheading}>2. Campus Ecosystem Restriction</Text>
                <Text style={styles.privacyBody}>
                  User registration is strictly restricted to valid @sitpune.edu.in email addresses. User profile records are protected using Firebase Cloud Firestore security rules. Passwords are encrypted by Firebase Authentication and are never accessible to developers.
                </Text>
              </View>

              <View style={styles.privacySection}>
                <Text style={styles.privacySubheading}>3. Navigation & Location Data</Text>
                <Text style={styles.privacyBody}>
                  Indoor navigation queries and saved history entries remain stored on your local device. We do not track your real-time position outside active navigation sessions.
                </Text>
              </View>

              <View style={styles.privacySection}>
                <Text style={styles.privacySubheading}>4. Analytics & Crash Reporting</Text>
                <Text style={styles.privacyBody}>
                  If enabled in your settings, anonymized performance analytics and crash telemetry are gathered to improve route accuracy and application stability.
                </Text>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button label="Close" onPress={() => setActiveModal(null)} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>

      {/* --- ABOUT NETRA MODAL --- */}
      <Modal visible={activeModal === 'about'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Info color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>About Netra</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.aboutHero}>
                <View style={styles.aboutLogoCircle}>
                  <Navigation color={colors.textInverse} size={32} />
                </View>
                <Text style={styles.aboutHeroTitle}>NETRA</Text>
                <Text style={styles.aboutHeroSubtitle}>AI-Powered Indoor AR Navigation System</Text>
                <Text style={styles.aboutHeroCampus}>Symbiosis Institute of Technology (SIT), Pune</Text>
              </View>

              <Card style={styles.aboutCard}>
                <Text style={styles.aboutSectionTitle}>Project Overview</Text>
                <Text style={styles.aboutText}>
                  Netra is an indoor navigation mobile application designed to assist students, faculty, and campus visitors in navigating the SIT building where GPS signals are unreliable.
                </Text>
              </Card>

              <Card style={styles.aboutCard}>
                <Text style={styles.aboutSectionTitle}>Core User Experience</Text>
                <View style={styles.aboutFeatureRow}>
                  <Badge label="70%" variant="primary" />
                  <Text style={styles.aboutFeatureText}>Unity AR Navigation: Live camera view with directional 3D arrows, turn indicators, and destination markers.</Text>
                </View>
                <View style={styles.aboutFeatureRow}>
                  <Badge label="30%" variant="success" />
                  <Text style={styles.aboutFeatureText}>2D Indoor Floor Map: Real-time floor plan view displaying route progress and current wing location.</Text>
                </View>
              </Card>

              <Card style={styles.aboutCard}>
                <Text style={styles.aboutSectionTitle}>Technical Stack</Text>
                <View style={styles.techGrid}>
                  <Badge label="React Native / Expo" variant="neutral" />
                  <Badge label="A* Pathfinding" variant="neutral" />
                  <Badge label="FastAPI Backend" variant="neutral" />
                  <Badge label="YOLO + OCR Vision" variant="neutral" />
                  <Badge label="Unity 6 / ARCore" variant="neutral" />
                  <Badge label="Firebase Auth" variant="neutral" />
                </View>
              </Card>

              <Card style={styles.aboutCard}>
                <Text style={styles.aboutSectionTitle}>Target Campus Deployment</Text>
                <Text style={styles.aboutText}>
                  Digitized across Wings A, B, C, D, and E from Ground Floor through Floor 6, with primary focus on Floor 4 Computer Science & Engineering department.
                </Text>
              </Card>
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button label="Close" onPress={() => setActiveModal(null)} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: spacing[20],
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: spacing[12],
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  avatarText: {
    ...typography.heading1,
    color: colors.textInverse,
    fontSize: 34,
    fontWeight: '800',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    borderWidth: 2.5,
    borderColor: colors.surface,
  },
  profileName: {
    ...typography.heading2,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  profileEmail: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  domainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    backgroundColor: colors.primary[50],
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginTop: spacing[8],
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  domainBadgeText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  profileStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginTop: spacing[16],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  profileStatChip: {
    flex: 1,
    alignItems: 'center',
  },
  profileStatValue: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '800',
    fontSize: 13,
  },
  profileStatLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
  },
  profileStatDivider: {
    height: 28,
    width: 1,
    backgroundColor: colors.border,
  },
  section: {
    paddingHorizontal: spacing[20],
    marginBottom: spacing[20],
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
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
    backgroundColor: colors.neutral[100],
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3,7,18,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '88%',
    paddingBottom: spacing[16],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[20],
    paddingVertical: spacing[16],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  modalTitle: {
    ...typography.heading2,
    color: colors.textPrimary,
  },
  modalBody: {
    paddingHorizontal: spacing[20],
    paddingVertical: spacing[16],
  },
  modalFooter: {
    paddingHorizontal: spacing[20],
    paddingTop: spacing[12],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalSectionLabel: {
    ...typography.label,
    color: colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: spacing[8],
  },
  optionGroup: {
    gap: spacing[8],
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[12],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing[12],
  },
  optionCardActive: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  optionText: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  optionTextActive: {
    color: colors.primary[700],
    fontWeight: '600',
  },
  permissionCard: {
    marginBottom: spacing[12],
    padding: spacing[12],
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[12],
  },
  permIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  permInfo: {
    flex: 1,
  },
  permTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  permDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[4],
    lineHeight: 18,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[8],
  },
  categoryChip: {
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryChipActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[500],
  },
  categoryChipText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  categoryChipTextActive: {
    color: colors.textInverse,
    fontWeight: '600',
  },
  starRow: {
    flexDirection: 'row',
    gap: spacing[12],
    marginVertical: spacing[8],
  },
  feedbackInput: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing[12],
    height: 110,
    textAlignVertical: 'top',
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: spacing[32],
  },
  successTitle: {
    ...typography.heading1,
    color: colors.textPrimary,
    marginTop: spacing[16],
  },
  successMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[8],
  },
  privacySection: {
    marginBottom: spacing[16],
  },
  privacyHeading: {
    ...typography.heading2,
    color: colors.textPrimary,
    marginBottom: spacing[4],
  },
  privacySubheading: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: spacing[4],
  },
  privacyBody: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  aboutHero: {
    alignItems: 'center',
    paddingVertical: spacing[16],
    marginBottom: spacing[12],
  },
  aboutLogoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[12],
  },
  aboutHeroTitle: {
    ...typography.display,
    color: colors.textPrimary,
    letterSpacing: 2,
    fontSize: 28,
  },
  aboutHeroSubtitle: {
    ...typography.bodyMedium,
    color: colors.primary[600],
    marginTop: spacing[2],
  },
  aboutHeroCampus: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  aboutCard: {
    marginBottom: spacing[12],
    padding: spacing[12],
  },
  aboutSectionTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: spacing[8],
  },
  aboutText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  aboutFeatureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[8],
    marginTop: spacing[8],
  },
  aboutFeatureText: {
    flex: 1,
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  techGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[4],
  },
});
