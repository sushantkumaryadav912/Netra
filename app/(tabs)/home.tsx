import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Search, Navigation, Clock, MapPin, ChevronRight, X } from 'lucide-react-native';
import { Card, Badge } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { useHistoryStore } from '@/src/store/historyStore';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { searchLocations, getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { colors, typography, spacing, radius } from '@/src/theme';
import type { Location } from '@/src/types';

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const historyEntries = useHistoryStore((s) => s.entries);
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);

  const provider = getMapDataProvider();
  const allLocations = useMemo(() => provider.getLocations(), []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchLocations(allLocations, searchQuery, 8);
  }, [searchQuery, allLocations]);

  const greeting = getGreeting();
  const firstName = user?.name?.split(' ')[0] || 'there';

  const handleSelectLocation = (location: Location) => {
    setSearchQuery('');
    setShowResults(false);
    router.push({ pathname: '/(tabs)/navigate', params: { destinationId: location.id } });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={() => router.push('/(tabs)/profile')}>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{firstName}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.avatar, pressed && { opacity: 0.8 }]}
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Open Profile"
          >
            <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </Pressable>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search color={colors.textTertiary} size={20} />
            <Text style={styles.searchPlaceholder}>Search classroom or place</Text>
          </View>
          {showResults && searchResults.length > 0 && (
            <View style={styles.searchResults}>
              {searchResults.map((result) => (
                <Pressable
                  key={result.location.id}
                  style={styles.searchResult}
                  onPress={() => handleSelectLocation(result.location)}
                >
                  <View style={styles.searchResultIcon}>
                    <MapPin color={colors.primary[500]} size={18} />
                  </View>
                  <View style={styles.searchResultInfo}>
                    <Text style={styles.searchResultName}>{result.location.name}</Text>
                    <Text style={styles.searchResultSubtitle}>
                      {getLocationTypeLabel(result.location.type)} · {formatLocationSubtitle(result.location)}
                    </Text>
                  </View>
                  <ChevronRight color={colors.neutral[400]} size={20} />
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <Pressable
          style={styles.startNavCard}
          onPress={() => router.push('/(tabs)/navigate')}
        >
          <View style={styles.startNavIcon}>
            <Navigation color={colors.textInverse} size={28} />
          </View>
          <View style={styles.startNavText}>
            <Text style={styles.startNavTitle}>Start Navigation</Text>
            <Text style={styles.startNavSubtitle}>Find your way around SIT</Text>
          </View>
          <ChevronRight color={colors.textInverse} size={24} />
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent</Text>
          {historyEntries.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>No recent destinations yet.</Text>
            </Card>
          ) : (
            historyEntries.slice(0, 5).map((entry) => (
              <Pressable
                key={entry.id}
                style={styles.recentItem}
                onPress={() =>
                  router.push({ pathname: '/(tabs)/navigate', params: { destinationId: entry.destinationId } })
                }
              >
                <View style={styles.recentIcon}>
                  <Clock color={colors.primary[500]} size={18} />
                </View>
                <View style={styles.recentInfo}>
                  <Text style={styles.recentName}>{entry.destinationName}</Text>
                  <Text style={styles.recentMeta}>
                    {getLocationTypeLabel(entry.destinationType)} · {formatTimeAgo(entry.timestamp)}
                  </Text>
                </View>
                <ChevronRight color={colors.neutral[400]} size={20} />
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <View style={styles.quickGrid}>
            {[
              { label: 'Classrooms', type: 'classroom' },
              { label: 'Labs', type: 'lab' },
              { label: 'Library', type: 'library' },
              { label: 'Cafeteria', type: 'cafeteria' },
            ].map((item) => (
              <Pressable
                key={item.type}
                style={styles.quickCard}
                onPress={() => router.push({ pathname: '/(tabs)/map', params: { filter: item.type } })}
              >
                <Badge label={item.label} variant="primary" size="md" />
                <Text style={styles.quickCount}>
                  {allLocations.filter((l) => l.type === item.type).length} locations
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const hours = Math.floor(diff / (60 * 60 * 1000));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
    paddingBottom: spacing[8],
  },
  greeting: {
    ...typography.body,
    color: colors.textSecondary,
  },
  userName: {
    ...typography.heading1,
    color: colors.textPrimary,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.title,
    color: colors.textInverse,
  },
  searchContainer: {
    paddingHorizontal: spacing[20],
    paddingVertical: spacing[12],
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral[100],
    borderRadius: radius.lg,
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    gap: spacing[12],
  },
  searchPlaceholder: {
    ...typography.body,
    color: colors.textTertiary,
  },
  searchResults: {
    marginTop: spacing[8],
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[12],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchResultIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  searchResultSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  startNavCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary[500],
    borderRadius: radius.lg,
    padding: spacing[20],
    marginHorizontal: spacing[20],
    marginBottom: spacing[8],
  },
  startNavIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[16],
  },
  startNavText: {
    flex: 1,
  },
  startNavTitle: {
    ...typography.title,
    color: colors.textInverse,
  },
  startNavSubtitle: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.8)',
    marginTop: spacing[2],
  },
  section: {
    paddingHorizontal: spacing[20],
    paddingTop: spacing[24],
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing[12],
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing[12],
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[12],
    marginBottom: spacing[8],
    borderWidth: 1,
    borderColor: colors.border,
  },
  recentIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  recentInfo: {
    flex: 1,
  },
  recentName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  recentMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[12],
  },
  quickCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[16],
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 140,
  },
  quickCount: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[8],
  },
});
