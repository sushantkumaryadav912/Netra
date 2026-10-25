import { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Image as RNImage } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  Search,
  Navigation,
  Clock,
  MapPin,
  ChevronRight,
  X,
  BookOpen,
  FlaskConical,
  Library,
  Utensils,
  Sparkles,
  Compass,
  ScanLine,
  Building2,
  Layers,
  CheckCircle2,
} from 'lucide-react-native';
import { Card, Badge } from '@/src/components/ui';
import { useAuthStore } from '@/src/store/authStore';
import { useHistoryStore } from '@/src/store/historyStore';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { searchLocations, getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { normalizeImageUrl } from '@/src/utils/imageUtils';
import { colors, typography, spacing, radius } from '@/src/theme';
import type { Location } from '@/src/types';

const QUICK_CATEGORIES = [
  {
    id: 'classroom',
    title: 'Classrooms',
    subtitle: 'Lecture halls & rooms',
    icon: BookOpen,
    bgColor: '#EEF2FF',
    borderColor: '#C7D2FE',
    iconColor: '#4F46E5',
    accentColor: '#3730A3',
  },
  {
    id: 'lab',
    title: 'Computer Labs',
    subtitle: 'CS & Hardware labs',
    icon: FlaskConical,
    bgColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    iconColor: '#059669',
    accentColor: '#065F46',
  },
  {
    id: 'library',
    title: 'Central Library',
    subtitle: 'Study zones & stacks',
    icon: Library,
    bgColor: '#FEF3C7',
    borderColor: '#FDE68A',
    iconColor: '#D97706',
    accentColor: '#92400E',
  },
  {
    id: 'cafeteria',
    title: 'Cafeteria & Food',
    subtitle: 'Dining & break areas',
    icon: Utensils,
    bgColor: '#FFF1F2',
    borderColor: '#FECDD3',
    iconColor: '#E11D48',
    accentColor: '#9F1239',
  },
];

const POPULAR_IDS = ['401', 'CL-01', 'CL-03', 'SEM-HALL-4F', 'CC1'];

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const historyEntries = useHistoryStore((s) => s.entries);
  const [searchQuery, setSearchQuery] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [nlpCandidates, setNlpCandidates] = useState<Location[]>([]);
  const [nlpResponse, setNlpResponse] = useState<any | null>(null);

  const provider = getMapDataProvider();

  // Dynamic background sync with Render backend
  useEffect(() => {
    const unsubscribe = provider.addListener(() => {
      setDataVersion((v) => v + 1);
    });
    provider.syncWithBackend().catch((err) => {
      console.warn('Initial map sync error:', err);
    });
    return unsubscribe;
  }, [provider]);

  const allLocations = useMemo(() => provider.getLocations(), [provider, dataVersion]);

  const popularLocations = useMemo(() => {
    return POPULAR_IDS.map((id) => provider.getLocationById(id)).filter(
      (location): location is Location => Boolean(location)
    );
  }, [provider, dataVersion]);

  // Semantic Argus NLP query and search from backend
  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setNlpCandidates([]);
      setNlpResponse(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { nlpApi } = await import('@/src/services/api/nlpApi');
        
        // Execute primary Argus NLP understanding contract
        const queryRes = await nlpApi.query({ query: searchQuery.trim(), current_floor: 4 });
        if (queryRes) {
          setNlpResponse(queryRes);
          if (queryRes.destination) {
            const loc = provider.getLocationById(queryRes.destination.id) || {
              id: queryRes.destination.id,
              name: queryRes.destination.name,
              floor: queryRes.destination.floor ?? 4,
              wing: queryRes.destination.wing ?? 'C',
              type: (queryRes.destination.type || 'classroom') as any,
              position: { x: 50, y: 50 },
              keywords: [queryRes.destination.name],
            };
            setNlpCandidates([loc]);
            return;
          }
          if (queryRes.candidates && queryRes.candidates.length > 0) {
            const matched = queryRes.candidates.map((c) =>
              provider.getLocationById(c.destination.id) || {
                id: c.destination.id,
                name: c.destination.name,
                floor: c.destination.floor ?? 4,
                wing: c.destination.wing ?? 'C',
                type: ((c.destination as any).type || 'classroom') as any,
                position: { x: 50, y: 50 },
                keywords: [c.destination.name],
              }
            );
            setNlpCandidates(matched);
            return;
          }
        }

        // Semantic fallback search
        const res = await nlpApi.search(searchQuery.trim());
        if (res && res.candidates && res.candidates.length > 0) {
          const matched = res.candidates.map((c) =>
            provider.getLocationById(c.destination.id) || {
              id: c.destination.id,
              name: c.destination.name,
              floor: c.destination.floor ?? 4,
              wing: c.destination.wing ?? 'C',
              type: 'classroom' as const,
              position: { x: 50, y: 50 },
              keywords: [c.destination.name],
            }
          );
          setNlpCandidates(matched);
        }
      } catch (e) {
        // quiet fallback
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, provider]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const local = searchLocations(allLocations, searchQuery, 8);
    const localIds = new Set(local.map((l) => l.location.id));
    const semanticMatches = nlpCandidates
      .filter((loc) => !localIds.has(loc.id))
      .map((loc) => ({ location: loc, score: 0.95 }));
    return [...semanticMatches, ...local].slice(0, 8);
  }, [searchQuery, allLocations, nlpCandidates]);

  const greeting = getGreeting();
  const firstName = user?.name?.split(' ')[0] || 'there';

  const handleSelectLocation = (location: Location, autoStart: boolean = true) => {
    setSearchQuery('');
    setNlpResponse(null);
    router.navigate({
      pathname: '/(tabs)/navigate',
      params: { destinationId: location.id, autoStart: autoStart ? 'true' : 'false' },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
        
        {/* Top Header Bar */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.navigate('/(tabs)/profile')}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Open Profile"
          >
            <RNImage
              source={require('@/assets/images/Netra_Logo.png')}
              style={{ width: 44, height: 44, borderRadius: 22 }}
              resizeMode="contain"
            />
            <View>
              <View style={styles.statusChip}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>SIT Campus · Floor 4</Text>
              </View>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.userName}>{firstName}</Text>
            </View>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              style={({ pressed }) => [styles.scanHeaderBtn, pressed && { opacity: 0.8 }]}
              onPress={() => router.navigate('/(tabs)/navigate')}
              accessibilityRole="button"
              accessibilityLabel="Open Navigation Scanner"
            >
              <ScanLine color={colors.primary[600]} size={20} />
            </Pressable>
          </View>
        </View>

        {/* Search Container with Live Results Dropdown */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search color={colors.primary[500]} size={20} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Ask Argus or search rooms (e.g. 'AI lab')"
              placeholderTextColor={colors.textTertiary}
              style={styles.searchInput}
              returnKeyType="search"
              onSubmitEditing={async () => {
                if (nlpResponse?.destination) {
                  const loc = provider.getLocationById(nlpResponse.destination.id) || {
                    id: nlpResponse.destination.id,
                    name: nlpResponse.destination.name,
                    floor: nlpResponse.destination.floor ?? 4,
                    wing: nlpResponse.destination.wing ?? 'C',
                    type: 'classroom',
                  };
                  handleSelectLocation(loc as Location, true);
                  return;
                }
                if (searchQuery.trim().length >= 2) {
                  try {
                    const { nlpApi } = await import('@/src/services/api/nlpApi');
                    const res = await nlpApi.query({ query: searchQuery.trim(), current_floor: 4 });
                    if (res?.destination) {
                      const loc = provider.getLocationById(res.destination.id) || {
                        id: res.destination.id,
                        name: res.destination.name,
                        floor: res.destination.floor ?? 4,
                        wing: res.destination.wing ?? 'C',
                        type: 'classroom',
                      };
                      handleSelectLocation(loc as Location, true);
                      return;
                    }
                  } catch {
                    // quiet fallback
                  }
                }
                if (searchResults.length > 0) {
                  handleSelectLocation(searchResults[0].location, true);
                }
              }}
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => { setSearchQuery(''); setNlpResponse(null); }}>
                <X color={colors.neutral[400]} size={18} />
              </Pressable>
            ) : (
              <Sparkles color={colors.accent[500]} size={18} />
            )}
          </View>

          {/* Search Dropdown Results */}
          {searchQuery.trim().length > 0 && (
            <View style={styles.searchResults}>
              {/* Argus AI Understanding & Guidance Card */}
              {nlpResponse && (nlpResponse.destination || nlpResponse.response_text) && (
                <View style={styles.argusAiCard}>
                  <View style={styles.argusAiHeader}>
                    <View style={styles.argusAiBadge}>
                      <Sparkles color="#4338CA" size={12} />
                      <Text style={styles.argusAiBadgeText}>ARGUS AI</Text>
                    </View>
                    <Text style={styles.argusAiIntent}>
                      {(nlpResponse.intent || 'UNDERSTOOD').replace(/_/g, ' ')}
                    </Text>
                  </View>
                  <Text style={styles.argusAiResponseText}>{nlpResponse.response_text}</Text>
                  {nlpResponse.destination && (
                    <Pressable
                      style={styles.argusAiActionBtn}
                      onPress={() => {
                        const loc = provider.getLocationById(nlpResponse.destination.id) || {
                          id: nlpResponse.destination.id,
                          name: nlpResponse.destination.name,
                          floor: nlpResponse.destination.floor ?? 4,
                          wing: nlpResponse.destination.wing ?? 'C',
                          type: 'classroom',
                        };
                        handleSelectLocation(loc as Location, true);
                      }}
                    >
                      <Navigation color="#FFFFFF" size={13} />
                      <Text style={styles.argusAiActionBtnText}>
                        Start AR Navigation to {nlpResponse.destination.name}
                      </Text>
                      <ChevronRight color="#FFFFFF" size={15} />
                    </Pressable>
                  )}
                  {nlpResponse.status === 'AMBIGUOUS' && nlpResponse.candidates && nlpResponse.candidates.length > 0 && (
                    <View style={styles.argusCandidatesWrap}>
                      <Text style={styles.argusCandidatesLabel}>Matching campus locations:</Text>
                      {nlpResponse.candidates.map((cand: any) => (
                        <Pressable
                          key={cand.destination.id}
                          style={styles.argusCandidateChip}
                          onPress={() => {
                            const loc = provider.getLocationById(cand.destination.id) || {
                              id: cand.destination.id,
                              name: cand.destination.name,
                              floor: cand.destination.floor ?? 4,
                              wing: cand.destination.wing ?? 'C',
                              type: 'classroom',
                            };
                            handleSelectLocation(loc as Location, true);
                          }}
                        >
                          <MapPin size={12} color="#4F46E5" />
                          <Text style={styles.argusCandidateChipText}>
                            {cand.destination.name} (Floor {cand.destination.floor ?? '?'})
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              )}

              {/* Keyword & Search Matches */}
              {searchResults.length > 0 ? (
                searchResults.map((result) => (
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
                ))
              ) : !nlpResponse?.destination ? (
                <View style={styles.emptySearchDropdown}>
                  <Text style={styles.emptySearchText}>No destinations matched "{searchQuery}"</Text>
                </View>
              ) : null}
            </View>
          )}
        </View>

        {/* Hero Navigation Banner Card */}
        <Pressable
          style={({ pressed }) => [styles.heroNavCard, pressed && { opacity: 0.94 }]}
          onPress={() => router.navigate('/(tabs)/navigate')}
        >
          <View style={styles.heroGlowCircle} />
          <View style={styles.heroNavTop}>
            <View style={styles.heroBadge}>
              <Sparkles color="#FFFFFF" size={13} />
              <Text style={styles.heroBadgeText}>3D AR GUIDANCE ACTIVE</Text>
            </View>
            <View style={styles.heroIconWrap}>
              <Compass color="#FFFFFF" size={26} />
            </View>
          </View>

          <Text style={styles.heroNavTitle}>Start AR Navigation</Text>
          <Text style={styles.heroNavSubtitle}>
            Point your camera to view dynamic 3D floor arrows and reach your room in real-time.
          </Text>

          <View style={styles.heroCtaRow}>
            <Text style={styles.heroCtaText}>Launch Navigation</Text>
            <View style={styles.heroCtaArrow}>
              <ChevronRight color="#1C3D70" size={18} />
            </View>
          </View>
        </Pressable>

        {/* Campus Overview Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Building2 color={colors.primary[500]} size={18} />
            <Text style={styles.statNumber}>36</Text>
            <Text style={styles.statLabel}>Rooms</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Layers color={colors.accent[600]} size={18} />
            <Text style={styles.statNumber}>Floor 4</Text>
            <Text style={styles.statLabel}>Active Level</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <CheckCircle2 color={colors.success[600]} size={18} />
            <Text style={styles.statNumber}>98%</Text>
            <Text style={styles.statLabel}>AR Accuracy</Text>
          </View>
        </View>

        {/* Popular Destinations Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Popular Destinations</Text>
              <Text style={styles.sectionSubtitle}>Most visited rooms in Wing C</Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.popularCarousel}>
            {popularLocations.map((location) => (
              <Pressable
                key={location.id}
                style={({ pressed }) => [styles.popularCard, pressed && { opacity: 0.9 }]}
                onPress={() => handleSelectLocation(location)}
              >
                <View style={styles.popularIconWrap}>
                  <MapPin color={colors.primary[500]} size={18} />
                </View>
                <Text style={styles.popularName} numberOfLines={1}>{location.name}</Text>
                <Text style={styles.popularMeta}>Floor {location.floor} · Wing {location.wing}</Text>
                <View style={styles.popularNavPill}>
                  <Text style={styles.popularNavPillText}>Navigate</Text>
                  <Navigation color={colors.primary[600]} size={12} fill={colors.primary[600]} />
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Quick Access Grid Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Quick Access</Text>
              <Text style={styles.sectionSubtitle}>Browse SIT campus facilities</Text>
            </View>
            <Pressable onPress={() => router.navigate('/(tabs)/map')} style={styles.viewAllBtn}>
              <Text style={styles.viewAllText}>View Map</Text>
              <ChevronRight color={colors.primary[600]} size={16} />
            </Pressable>
          </View>

          <View style={styles.quickGrid}>
            {QUICK_CATEGORIES.map((item) => {
              const IconComponent = item.icon;
              const count = allLocations.filter((l) => l.type === item.id).length;
              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.quickCardEnhanced,
                    { borderColor: item.borderColor },
                    pressed && styles.quickCardPressed,
                  ]}
                  onPress={() => router.navigate({ pathname: '/(tabs)/map', params: { filter: item.id } })}
                >
                  <View style={styles.quickCardTop}>
                    <View style={[styles.quickIconContainer, { backgroundColor: item.bgColor }]}>
                      <IconComponent color={item.iconColor} size={22} />
                    </View>

                    <View style={[styles.quickCountPill, { backgroundColor: item.bgColor }]}>
                      <Text style={[styles.quickCountText, { color: item.accentColor }]}>{count}</Text>
                    </View>
                  </View>

                  <View style={styles.quickCardBottom}>
                    <Text style={styles.quickTitleEnhanced}>{item.title}</Text>
                    <Text style={styles.quickSubtitleEnhanced}>{item.subtitle}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Recent Destinations Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Recent History</Text>
              <Text style={styles.sectionSubtitle}>Your past navigation routes</Text>
            </View>
            <Pressable onPress={() => router.navigate('/(tabs)/history')} style={styles.viewAllBtn}>
              <Text style={styles.viewAllText}>Full History</Text>
              <ChevronRight color={colors.primary[600]} size={16} />
            </Pressable>
          </View>

          {historyEntries.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>No recent destinations yet.</Text>
            </Card>
          ) : (
            historyEntries.slice(0, 4).map((entry) => (
              <Pressable
                key={entry.id}
                style={styles.recentItem}
                onPress={() =>
                  router.navigate({ pathname: '/(tabs)/navigate', params: { destinationId: entry.destinationId } })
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
  scrollContent: {
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
    paddingBottom: spacing[8],
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    marginBottom: spacing[4],
    alignSelf: 'flex-start',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success[500],
  },
  statusText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  greeting: {
    ...typography.body,
    color: colors.textSecondary,
  },
  userName: {
    ...typography.heading1,
    color: colors.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
  },
  scanHeaderBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.primary[200],
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    gap: 10,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  searchResults: {
    marginTop: spacing[8],
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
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
  emptySearchDropdown: {
    padding: spacing[16],
    alignItems: 'center',
  },
  emptySearchText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  argusAiCard: {
    backgroundColor: '#EEF2FF',
    borderBottomWidth: 1.5,
    borderBottomColor: '#C7D2FE',
    padding: spacing[12],
  },
  argusAiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  argusAiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  argusAiBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: '#4338CA',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  argusAiIntent: {
    ...typography.caption,
    color: '#6366F1',
    fontWeight: '600',
    fontSize: 11,
  },
  argusAiResponseText: {
    ...typography.body,
    color: '#1E1B4B',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing[8],
  },
  argusAiActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    gap: 6,
  },
  argusAiActionBtnText: {
    ...typography.button,
    color: '#FFFFFF',
    fontSize: 12,
  },
  argusCandidatesWrap: {
    marginTop: spacing[8],
    gap: 6,
  },
  argusCandidatesLabel: {
    ...typography.caption,
    color: '#4338CA',
    fontWeight: '600',
    fontSize: 11,
    marginBottom: 2,
  },
  argusCandidateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  argusCandidateChipText: {
    ...typography.caption,
    color: '#312E81',
    fontWeight: '500',
    fontSize: 12,
  },
  heroNavCard: {
    backgroundColor: '#1C3D70',
    borderRadius: radius.xl,
    padding: spacing[20],
    marginHorizontal: spacing[20],
    marginTop: spacing[8],
    position: 'relative',
    overflow: 'hidden',
  },
  heroGlowCircle: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
  },
  heroNavTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[12],
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  heroBadgeText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 0.6,
  },
  heroIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNavTitle: {
    ...typography.heading1,
    color: '#FFFFFF',
    fontSize: 22,
  },
  heroNavSubtitle: {
    ...typography.body,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: spacing[4],
    lineHeight: 20,
    fontSize: 13,
  },
  heroCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.full,
    marginTop: spacing[16],
  },
  heroCtaText: {
    ...typography.bodyMedium,
    color: '#1C3D70',
    fontWeight: '800',
    fontSize: 13,
  },
  heroCtaArrow: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    marginHorizontal: spacing[20],
    marginTop: spacing[16],
    borderRadius: radius.lg,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statItem: {
    alignItems: 'center',
    gap: 3,
  },
  statNumber: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  section: {
    paddingHorizontal: spacing[20],
    paddingTop: spacing[24],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[12],
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    ...typography.caption,
    color: colors.primary[600],
    fontWeight: '700',
  },
  popularCarousel: {
    gap: spacing[12],
    paddingRight: spacing[20],
  },
  popularCard: {
    width: 145,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  popularIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  popularName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  popularMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
  },
  popularNavPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary[50],
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.sm,
    marginTop: 4,
  },
  popularNavPillText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[12],
  },
  quickCardEnhanced: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing[16],
    borderWidth: 1.5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  quickCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  quickCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCountPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  quickCountText: {
    ...typography.caption,
    fontWeight: '800',
    fontSize: 12,
  },
  quickCardBottom: {
    gap: 3,
  },
  quickTitleEnhanced: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  quickSubtitleEnhanced: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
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
});
