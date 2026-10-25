import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Switch, Modal, TextInput, Image as RNImage, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { normalizeImageUrl } from '@/src/utils/imageUtils';
import {
  User as UserIcon,
  Navigation,
  Palette,
  Shield,
  Info,
  MessageSquare,
  Lock,
  ChevronRight,
  ChevronLeft,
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
  Edit3,
  Clock,
  Upload,
  Image as ImageIcon,
} from 'lucide-react-native';
import { Card, Button, Badge, IconButton } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { colors, typography, spacing, radius } from '@/src/theme';

type ModalType = 'appearance' | 'permissions' | 'feedback' | 'privacy' | 'about' | 'edit-details' | 'photo-picker' | null;

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const updatePreferences = useAuthStore((s) => s.updatePreferences);
  const prefs = user?.preferences;

  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');
  const [mapStyle, setMapStyle] = useState<'standard' | 'contrast' | 'ar'>('standard');

  // Student Identity Fields Form State
  const [prnInput, setPrnInput] = useState(user?.prn || '23070122215');
  const [batchInput, setBatchInput] = useState(user?.batch || '2023 - 2027');
  const [divInput, setDivInput] = useState(user?.division || 'Div C');
  const [branchInput, setBranchInput] = useState(user?.branch || 'Computer Science & Engineering');
  const [dobInput, setDobInput] = useState(user?.dob || '19/04/2006');
  const [phoneInput, setPhoneInput] = useState(user?.phone || '+91 7387321040');
  const [genderInput, setGenderInput] = useState(user?.gender || 'Male');
  const [photoInput, setPhotoInput] = useState(user?.photoURL || '');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [previewLoadError, setPreviewLoadError] = useState(false);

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

  const openPhotoModal = () => {
    setPhotoInput(user?.photoURL || '');
    setPreviewLoadError(false);
    setActiveModal('photo-picker');
  };

  const pickImageFromGallery = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Permission to access your photo gallery is required to choose a profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedUri = result.assets[0].uri;
        setPhotoInput(selectedUri);
        setPreviewLoadError(false);
      }
    } catch (err) {
      console.warn('Image picker error:', err);
    }
  };

  const openEditModal = () => {
    setPrnInput(user?.prn || '23070122215');
    setBatchInput(user?.batch || '2023 - 2027');
    setDivInput(user?.division || 'Div C');
    setBranchInput(user?.branch || 'Computer Science & Engineering');
    setDobInput(user?.dob || '19/04/2006');
    setPhoneInput(user?.phone || '+91 7387321040');
    setGenderInput(user?.gender || 'Male');
    setActiveModal('edit-details');
  };

  const saveStudentDetails = () => {
    updateProfile({
      prn: prnInput,
      batch: batchInput,
      division: divInput,
      branch: branchInput,
      dob: dobInput,
      phone: phoneInput,
      gender: genderInput,
      verificationStatus: 'pending',
    });
    setActiveModal(null);
  };

  const toggleAdminVerification = () => {
    const currentStatus = user?.verificationStatus || 'verified';
    const nextStatus =
      currentStatus === 'verified'
        ? 'unverified'
        : currentStatus === 'unverified'
          ? 'pending'
          : 'verified';
    updateProfile({ verificationStatus: nextStatus });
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

  const verificationStatus = user?.verificationStatus || 'verified';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />
      {/* Top Navigation Bar with Back Button */}
      <View style={styles.navHeader}>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.navigate('/(tabs)/home');
            }
          }}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
        >
          <ChevronLeft color={colors.neutral[800]} size={24} />
        </Pressable>
        <Text style={styles.navTitle}>Student Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Enhanced Profile Hero Card */}
        <View style={styles.profileHeader}>
          <Pressable style={styles.avatarWrap} onPress={openPhotoModal}>
            <View style={styles.avatar}>
              {user?.photoURL && !avatarLoadError ? (
                <RNImage
                  source={{ uri: user.photoURL }}
                  style={styles.avatarImg}
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <Text style={styles.avatarText}>
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </Text>
              )}
            </View>
            <View style={styles.cameraBadge}>
              <Camera color="#FFFFFF" size={13} />
            </View>
          </Pressable>
          <Text style={styles.profileName}>{user?.name || 'User'}</Text>
          <Text style={styles.profileEmail}>{user?.email || 'No email'}</Text>

          <View style={[
            styles.domainBadge,
            verificationStatus === 'verified' && styles.domainBadgeVerified,
            verificationStatus === 'pending' && styles.domainBadgePending,
            verificationStatus === 'unverified' && styles.domainBadgeWarning,
          ]}>
            {verificationStatus === 'verified' ? (
              <ShieldCheck color="#10B981" size={14} />
            ) : verificationStatus === 'pending' ? (
              <Clock color="#2563EB" size={14} />
            ) : (
              <Shield color="#D97706" size={14} />
            )}
            <Text style={styles.domainBadgeText}>
              {verificationStatus === 'verified'
                ? 'SIT Ecosystem Verified Student'
                : verificationStatus === 'pending'
                  ? 'Pending Admin Verification'
                  : 'Unverified Student Profile'}
            </Text>
          </View>

          {/* Quick Profile Campus Meta Grid */}
          <View style={styles.profileStatsRow}>
            <View style={styles.profileStatChip}>
              <Text style={styles.profileStatValue}>SIT Pune</Text>
              <Text style={styles.profileStatLabel}>Campus</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatChip}>
              <Text style={styles.profileStatValue}>{user?.division || 'Div C'}</Text>
              <Text style={styles.profileStatLabel}>Division</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatChip}>
              <Text style={styles.profileStatValue}>PRN Verified</Text>
              <Text style={styles.profileStatLabel}>{user?.prn || '23070122215'}</Text>
            </View>
          </View>
        </View>

        {/* Student Academic & Verification Profile Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>STUDENT ACADEMIC & IDENTITY</Text>
            <Pressable style={styles.editBtnRow} onPress={openEditModal}>
              <Edit3 color={colors.primary[600]} size={14} />
              <Text style={styles.editBtnText}>Edit Details</Text>
            </Pressable>
          </View>

          <Card style={styles.academicCard}>
            {/* Admin Verification Banner */}
            <View style={[
              styles.verificationBanner,
              verificationStatus === 'verified' && styles.verificationBannerVerified,
              verificationStatus === 'pending' && styles.verificationBannerPending,
              verificationStatus === 'unverified' && styles.verificationBannerWarning,
            ]}>
              <View style={styles.verificationBannerLeft}>
                {verificationStatus === 'verified' ? (
                  <ShieldCheck color="#10B981" size={22} />
                ) : verificationStatus === 'pending' ? (
                  <Clock color="#2563EB" size={22} />
                ) : (
                  <Shield color="#D97706" size={22} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.verificationTitle}>
                    {verificationStatus === 'verified'
                      ? 'Verified Student Identity'
                      : verificationStatus === 'pending'
                        ? 'Pending Admin Approval'
                        : 'Unverified Identity'}
                  </Text>
                  <Text style={styles.verificationSub}>
                    {verificationStatus === 'verified'
                      ? 'Approved by SIT Academic Administration'
                      : verificationStatus === 'pending'
                        ? 'Details submitted to SIT Admin for review'
                        : 'Fill details and submit for admin verification'}
                  </Text>
                </View>
              </View>

              <Pressable style={styles.adminToggleBtn} onPress={toggleAdminVerification}>
                <Text style={styles.adminToggleText}>
                  {verificationStatus === 'verified' ? 'Admin: Unverify' : verificationStatus === 'pending' ? 'Admin: Approve' : 'Submit Details'}
                </Text>
              </Pressable>
            </View>

            {/* Detail Rows */}
            <View style={styles.detailGrid}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>PRN</Text>
                <Text style={styles.detailValue}>{user?.prn || '23070122215'}</Text>
              </View>
              <View style={styles.detailDivider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Branch</Text>
                <Text style={styles.detailValue}>{user?.branch || 'Computer Science & Engineering'}</Text>
              </View>
              <View style={styles.detailDivider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Batch & Division</Text>
                <Text style={styles.detailValue}>
                  {user?.batch || '2023 - 2027'} · {user?.division || 'Div C'}
                </Text>
              </View>
              <View style={styles.detailDivider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date of Birth</Text>
                <Text style={styles.detailValue}>{user?.dob || '14/08/2003'}</Text>
              </View>
              <View style={styles.detailDivider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Phone Number</Text>
                <Text style={styles.detailValue}>{user?.phone || '+91 98765 43210'}</Text>
              </View>
              <View style={styles.detailDivider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Gender</Text>
                <Text style={styles.detailValue}>{user?.gender || 'Male'}</Text>
              </View>
            </View>
          </Card>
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
                  <RNImage
                    source={require('@/assets/images/Netra_Logo.png')}
                    style={{ width: 64, height: 64, borderRadius: 32 }}
                    resizeMode="contain"
                  />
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

      {/* --- EDIT STUDENT DETAILS MODAL --- */}
      <Modal visible={activeModal === 'edit-details'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Edit3 color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>Edit Student Details</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubHeaderNotice}>
                Updating identity details will submit your profile for SIT Admin verification.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PRN (Permanent Registration No.)</Text>
                <TextInput style={styles.inputField} value={prnInput} onChangeText={setPrnInput} placeholder="e.g. 23070122215" placeholderTextColor={colors.textTertiary} keyboardType="number-pad" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Branch / Academic Specialization</Text>
                <TextInput style={styles.inputField} value={branchInput} onChangeText={setBranchInput} placeholder="e.g. Computer Science & Engineering" placeholderTextColor={colors.textTertiary} />
              </View>

              <View style={styles.inputRowTwoCol}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Batch</Text>
                  <TextInput style={styles.inputField} value={batchInput} onChangeText={setBatchInput} placeholder="e.g. 2023 - 2027" placeholderTextColor={colors.textTertiary} />
                </View>

                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Division</Text>
                  <TextInput style={styles.inputField} value={divInput} onChangeText={setDivInput} placeholder="e.g. Div C" placeholderTextColor={colors.textTertiary} />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Date of Birth (DOB)</Text>
                <TextInput style={styles.inputField} value={dobInput} onChangeText={setDobInput} placeholder="e.g. 19/04/2006" placeholderTextColor={colors.textTertiary} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <TextInput style={styles.inputField} value={phoneInput} onChangeText={setPhoneInput} placeholder="e.g. +91 7387321040" placeholderTextColor={colors.textTertiary} keyboardType="phone-pad" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Gender</Text>
                <View style={styles.categoryRow}>
                  {['Male', 'Female', 'Other'].map((g) => (
                    <Pressable
                      key={g}
                      style={[styles.categoryChip, genderInput === g && styles.categoryChipActive]}
                      onPress={() => setGenderInput(g)}
                    >
                      <Text style={[styles.categoryChipText, genderInput === g && styles.categoryChipTextActive]}>
                        {g}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button label="Save & Submit for Admin Verification" onPress={saveStudentDetails} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>

      {/* --- PHOTO PICKER MODAL --- */}
      <Modal visible={activeModal === 'photo-picker'} animationType="slide" transparent onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Camera color={colors.primary[500]} size={22} />
                <Text style={styles.modalTitle}>Update Profile Picture</Text>
              </View>
              <IconButton icon={<X color={colors.textSecondary} size={20} />} onPress={() => setActiveModal(null)} />
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              
              {/* Live Preview Circle */}
              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>LIVE PHOTO PREVIEW</Text>
                <View style={styles.previewAvatarWrap}>
                  {photoInput.trim().length > 0 && !previewLoadError ? (
                    <RNImage
                      source={{ uri: normalizeImageUrl(photoInput) }}
                      style={styles.previewAvatarImg}
                      onError={() => setPreviewLoadError(true)}
                    />
                  ) : (
                    <View style={styles.previewAvatarPlaceholder}>
                      <ImageIcon color={colors.textTertiary} size={32} />
                    </View>
                  )}
                </View>

                {previewLoadError && (
                  <View style={styles.errorNoticeBox}>
                    <Text style={styles.errorNoticeText}>
                      ⚠️ Image failed to load. Make sure the URL is a direct web link (ending in .jpg, .png, .webp) or upload from gallery.
                    </Text>
                  </View>
                )}
              </View>

              {/* Gallery Pick Button */}
              <Pressable style={styles.galleryPickBtn} onPress={pickImageFromGallery}>
                <Upload color={colors.primary[600]} size={20} />
                <Text style={styles.galleryPickBtnText}>Choose Photo from Device Gallery</Text>
              </Pressable>

              <View style={styles.orDividerRow}>
                <View style={styles.orDividerLine} />
                <Text style={styles.orDividerText}>OR PASTE IMAGE URL</Text>
                <View style={styles.orDividerLine} />
              </View>

              <Text style={styles.inputLabel}>Enter Direct Image URL</Text>
              <TextInput
                style={styles.inputField}
                value={photoInput}
                onChangeText={(val) => {
                  setPhotoInput(val);
                  setPreviewLoadError(false);
                }}
                placeholder="https://images.unsplash.com/photo-..."
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <Text style={[styles.modalSectionLabel, { marginTop: spacing[16] }]}>PRESET STUDENT AVATARS</Text>
              <View style={styles.presetAvatarRow}>
                {[
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300',
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300',
                  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300',
                  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300',
                ].map((uri, idx) => (
                  <Pressable
                    key={idx}
                    style={[styles.presetAvatarItem, photoInput === uri && styles.presetAvatarItemActive]}
                    onPress={() => {
                      setPhotoInput(uri);
                      setPreviewLoadError(false);
                    }}
                  >
                    <RNImage source={{ uri }} style={{ width: 54, height: 54, borderRadius: 27 }} />
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button
                label="Update Photo"
                onPress={() => {
                  const finalUrl = photoInput.trim();
                  updateProfile({ photoURL: finalUrl });
                  setAvatarLoadError(false);
                  setActiveModal(null);
                }}
                fullWidth
                size="lg"
              />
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
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: '700',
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
    overflow: 'hidden',
  },
  avatarImg: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary[600],
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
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
  domainBadgeVerified: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  domainBadgePending: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  domainBadgeWarning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[8],
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  editBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editBtnText: {
    ...typography.caption,
    color: colors.primary[600],
    fontWeight: '700',
  },
  academicCard: {
    padding: spacing[12],
  },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing[12],
  },
  verificationBannerVerified: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  verificationBannerPending: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  verificationBannerWarning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  verificationBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  verificationTitle: {
    ...typography.bodyMedium,
    fontWeight: '800',
    color: colors.textPrimary,
    fontSize: 13,
  },
  verificationSub: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  adminToggleBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginLeft: 8,
  },
  adminToggleText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary[700],
    fontSize: 11,
  },
  detailGrid: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
  },
  detailValue: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  detailDivider: {
    height: 1,
    backgroundColor: colors.border,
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
  modalSubHeaderNotice: {
    ...typography.caption,
    color: colors.primary[600],
    backgroundColor: colors.primary[50],
    padding: 10,
    borderRadius: radius.md,
    marginBottom: spacing[12],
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
  inputGroup: {
    marginBottom: spacing[12],
  },
  inputRowTwoCol: {
    flexDirection: 'row',
    gap: spacing[12],
  },
  inputLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: 4,
  },
  inputField: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[12],
    paddingVertical: 10,
  },
  presetAvatarRow: {
    flexDirection: 'row',
    gap: spacing[12],
    marginTop: spacing[8],
  },
  presetAvatarItem: {
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 30,
    padding: 2,
  },
  presetAvatarItemActive: {
    borderColor: colors.primary[500],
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
  previewBox: {
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing[12],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[12],
  },
  previewTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: spacing[8],
  },
  previewAvatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary[500],
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarImg: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  previewAvatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorNoticeBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 8,
    borderRadius: radius.md,
    marginTop: spacing[8],
  },
  errorNoticeText: {
    ...typography.caption,
    color: '#991B1B',
    fontSize: 11,
    lineHeight: 16,
  },
  galleryPickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary[50],
    borderWidth: 1,
    borderColor: colors.primary[200],
    paddingVertical: 12,
    borderRadius: radius.lg,
    marginBottom: spacing[12],
  },
  galleryPickBtnText: {
    ...typography.bodyMedium,
    color: colors.primary[700],
    fontWeight: '700',
  },
  orDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: spacing[8],
  },
  orDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  orDividerText: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 10,
    fontWeight: '700',
  },
});

