import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, DimensionValue, ViewStyle, Image as RNImage, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '@/src/theme';

const NETRA_LOGO = require('@/assets/images/Netra_Logo.png');

interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonItem({ width = '100%', height = 20, borderRadius = radius.md, style }: SkeletonProps) {
  const opacityAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.85,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.35,
          duration: 850,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacityAnim]);

  return (
    <Animated.View
      style={[
        styles.skeletonBase,
        {
          width,
          height,
          borderRadius,
          opacity: opacityAnim,
        },
        style,
      ]}
    />
  );
}

/**
 * AppSkeletonScreen - Shown during initial boot / auth initialization
 * to mask any white screen delay with a polished campus app skeleton and Netra logo.
 */
export function AppSkeletonScreen() {
  const pulseAnim = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.94,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  return (
    <SafeAreaView style={styles.screenContainer} edges={['top', 'left', 'right', 'bottom']}>
      {/* Centered Brand / Logo Build View */}
      <View style={styles.brandHeroContainer}>
        <Animated.View style={[styles.brandLogoCircle, { transform: [{ scale: pulseAnim }] }]}>
          <RNImage
            source={NETRA_LOGO}
            style={styles.brandLogoImage}
            resizeMode="contain"
          />
        </Animated.View>
        <Text style={styles.brandTitle}>NETRA</Text>
        <Text style={styles.brandSubtitle}>Indoor AR Navigation · SIT Pune</Text>

        <View style={styles.brandLoadingRow}>
          <ActivityIndicator size="small" color={colors.primary[600]} />
          <Text style={styles.brandLoadingText}>Preparing campus indoor maps...</Text>
        </View>
      </View>

      {/* Subtle preview skeleton elements below */}
      <View style={styles.previewSkeletonWrap}>
        <SkeletonItem width="100%" height={50} borderRadius={radius.lg} style={{ marginBottom: 14 }} />
        <SkeletonItem width="100%" height={130} borderRadius={radius.xl} style={{ marginBottom: 14 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <SkeletonItem width="48%" height={85} borderRadius={radius.lg} />
          <SkeletonItem width="48%" height={85} borderRadius={radius.lg} />
        </View>
      </View>
    </SafeAreaView>
  );
}

/**
 * ArSkeletonOverlay - Rendered while the AR Camera stream or route waypoints are loading
 */
export function ArSkeletonOverlay() {
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const sweep = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    sweep.start();
    return () => sweep.stop();
  }, [scanAnim]);

  const translateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [120, 600],
  });

  return (
    <View style={styles.arSkeletonContainer}>
      <Animated.View
        style={[
          styles.scanLine,
          {
            transform: [{ translateY }],
          },
        ]}
      />
      <View style={styles.arCenterBadge}>
        <View style={styles.arLogoCircle}>
          <RNImage
            source={NETRA_LOGO}
            style={{ width: 44, height: 44, borderRadius: 22 }}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.arLoadingText}>Initializing Netra AR Vision...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonBase: {
    backgroundColor: '#CBD5E1', // Slate 300 for visible shimmer contrast
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing[20],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[16],
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
  },
  searchSection: {
    marginTop: spacing[8],
  },
  heroSection: {
    marginTop: spacing[16],
  },
  categoriesSection: {
    marginTop: spacing[20],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[12],
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing[8],
  },
  historySection: {
    marginTop: spacing[20],
  },
  arSkeletonContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanLine: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 3,
    backgroundColor: '#38BDF8',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 6,
  },
  arCenterBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandHeroContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing[40],
    marginBottom: spacing[16],
  },
  brandLogoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 2,
    borderColor: colors.primary[100],
    marginBottom: spacing[16],
  },
  brandLogoImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  brandTitle: {
    ...typography.heading1,
    color: colors.textPrimary,
    letterSpacing: 2,
    fontSize: 24,
    fontWeight: '800',
  },
  brandSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  brandLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing[16],
    backgroundColor: colors.primary[50],
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  brandLoadingText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '600',
    fontSize: 12,
  },
  previewSkeletonWrap: {
    marginTop: spacing[16],
  },
  arLogoCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  arLoadingText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5,
  },
});
