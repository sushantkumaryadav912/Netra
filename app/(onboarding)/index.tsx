import { useRef } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView } from 'react-native';
import {
  MapPin,
  ScanLine,
  Navigation,
  Camera,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react-native';
import { colors, typography, spacing } from '@/src/theme';
import { useOnboardingStore } from '@/src/store/onboardingStore';

interface Slide {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: [string, string];
}

const SLIDES: Slide[] = [
  {
    icon: <MapPin color={colors.textInverse} size={56} strokeWidth={1.5} />,
    title: 'Find any location inside SIT',
    description:
      'Search for classrooms, labs, libraries, cafeterias, and more across the entire campus. Netra knows every floor and wing.',
    gradient: [colors.primary[800], colors.primary[500]],
  },
  {
    icon: <ScanLine color={colors.textInverse} size={56} strokeWidth={1.5} />,
    title: 'Scan your surroundings',
    description:
      'Not sure where you are? Point your camera at a room number or sign. Netra uses visual recognition to figure out your position.',
    gradient: [colors.primary[700], colors.accent[600]],
  },
  {
    icon: <Navigation color={colors.textInverse} size={56} strokeWidth={1.5} />,
    title: 'Follow the AR route',
    description:
      'Augmented reality arrows guide you turn by turn to your destination. No more confusion in long corridors.',
    gradient: [colors.accent[700], colors.primary[600]],
  },
  {
    icon: <Camera color={colors.textInverse} size={56} strokeWidth={1.5} />,
    title: 'Allow camera access',
    description:
      'Netra needs your camera for scanning and AR navigation. Your camera data stays on your device and is never stored.',
    gradient: [colors.primary[600], colors.accent[500]],
  },
];

export default function OnboardingScreen() {
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const currentIndex = useOnboardingStore((s) => s.currentIndex);
  const setIndex = useOnboardingStore((s) => s.setIndex);
  const complete = useOnboardingStore((s) => s.complete);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      const nextIndex = currentIndex + 1;
      setIndex(nextIndex);
      scrollRef.current?.scrollTo({ x: nextIndex * screenWidth, animated: true });
    } else {
      complete();
      router.replace('/(tabs)/home');
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      setIndex(prevIndex);
      scrollRef.current?.scrollTo({ x: prevIndex * screenWidth, animated: true });
    }
  };

  const handleSkip = () => {
    complete();
    router.replace('/(tabs)/home');
  };

  const isLast = currentIndex === SLIDES.length - 1;

  return (
    <View style={styles.container}>
      <StatusBar style="light" animated />
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
          if (index !== currentIndex) {
            setIndex(index);
          }
        }}
        style={styles.scrollView}
      >
        {SLIDES.map((slide, i) => (
          <LinearGradient
            key={i}
            colors={slide.gradient}
            style={styles.slide}
          >
            <SafeAreaView style={styles.slideSafe} edges={['top', 'left', 'right']}>
              <View style={styles.slideContent}>
                <View style={styles.iconCircle}>{slide.icon}</View>
                <Text style={styles.slideTitle}>{slide.title}</Text>
                <Text style={styles.slideDescription}>{slide.description}</Text>
              </View>
            </SafeAreaView>
          </LinearGradient>
        ))}
      </ScrollView>

      <SafeAreaView style={styles.footer} edges={['bottom', 'left', 'right']}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentIndex && styles.dotActive]}
            />
          ))}
        </View>

        <View style={styles.actions}>
          {currentIndex > 0 ? (
            <Pressable style={styles.secondaryButton} onPress={handlePrev}>
              <ArrowLeft color={colors.textPrimary} size={20} />
              <Text style={styles.secondaryButtonText}>Back</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.secondaryButton} onPress={handleSkip}>
              <Text style={styles.secondaryButtonText}>Skip</Text>
            </Pressable>
          )}

          <Pressable style={styles.primaryButton} onPress={handleNext}>
            <Text style={styles.primaryButtonText}>
              {isLast ? 'Start exploring SIT' : 'Next'}
            </Text>
            <ChevronRight color={colors.textInverse} size={20} />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

import { Dimensions } from 'react-native';
const screenWidth = Dimensions.get('window').width;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    width: screenWidth,
    flex: 1,
  },
  slideSafe: {
    flex: 1,
  },
  slideContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[32],
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[32],
  },
  slideTitle: {
    ...typography.heading1,
    color: colors.textInverse,
    textAlign: 'center',
  },
  slideDescription: {
    ...typography.body,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginTop: spacing[12],
    lineHeight: 24,
  },
  footer: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[24],
    paddingTop: spacing[16],
    paddingBottom: spacing[24],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[8],
    marginBottom: spacing[20],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral[300],
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary[500],
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingVertical: spacing[12],
    paddingHorizontal: spacing[16],
  },
  secondaryButtonText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    backgroundColor: colors.primary[500],
    paddingVertical: spacing[12],
    paddingHorizontal: spacing[24],
    borderRadius: 12,
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
});
