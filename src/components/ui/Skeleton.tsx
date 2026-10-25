import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, DimensionValue, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '@/src/theme';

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
 * to mask any white screen delay with a polished campus app skeleton.
 */
export function AppSkeletonScreen() {
  return (
    <SafeAreaView style={styles.screenContainer} edges={['top', 'left', 'right']}>
      {/* Top Header Bar Skeleton */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <SkeletonItem width={44} height={44} borderRadius={22} />
          <View style={{ gap: 6 }}>
            <SkeletonItem width={120} height={14} borderRadius={7} />
            <SkeletonItem width={160} height={20} borderRadius={8} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SkeletonItem width={40} height={40} borderRadius={20} />
          <SkeletonItem width={40} height={40} borderRadius={20} />
        </View>
      </View>

      {/* Search Bar Skeleton */}
      <View style={styles.searchSection}>
        <SkeletonItem width="100%" height={54} borderRadius={radius.lg} />
      </View>

      {/* Hero AR Navigation Banner Skeleton */}
      <View style={styles.heroSection}>
        <SkeletonItem width="100%" height={160} borderRadius={radius.xl} />
      </View>

      {/* Quick Categories Header & Grid Skeleton */}
      <View style={styles.categoriesSection}>
        <View style={styles.sectionHeaderRow}>
          <SkeletonItem width={140} height={22} borderRadius={8} />
          <SkeletonItem width={70} height={18} borderRadius={6} />
        </View>
        <View style={styles.categoriesGrid}>
          <SkeletonItem width="48%" height={100} borderRadius={radius.lg} />
          <SkeletonItem width="48%" height={100} borderRadius={radius.lg} />
          <SkeletonItem width="48%" height={100} borderRadius={radius.lg} />
          <SkeletonItem width="48%" height={100} borderRadius={radius.lg} />
        </View>
      </View>

      {/* Recent History Section Skeleton */}
      <View style={styles.historySection}>
        <SkeletonItem width={130} height={20} borderRadius={8} style={{ marginBottom: 12 }} />
        <SkeletonItem width="100%" height={68} borderRadius={radius.lg} style={{ marginBottom: 8 }} />
        <SkeletonItem width="100%" height={68} borderRadius={radius.lg} />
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
        <SkeletonItem width={180} height={36} borderRadius={18} />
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
});
