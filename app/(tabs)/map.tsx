import { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Modal } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  FlaskConical,
  Layers3,
  Library,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  Search,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react-native';
import Svg, { Circle, G, Image as SvgImage, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, IconButton, Badge } from '@/src/components/ui';
import { InteractiveMap, DroppedPin } from '@/src/components/InteractiveMap';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { searchLocations, getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { colors, radius, spacing, typography } from '@/src/theme';
import type { Location, LocationType } from '@/src/types';

const SIT_4TH_FLOOR_IMAGE = require('@/assets/images/sit_fourth_floor_new.png');

const MAP_WIDTH = 758;
const MAP_HEIGHT = 707;

const TYPE_COLORS: Record<LocationType, string> = {
  classroom: '#2563EB',
  lab: '#059669',
  office: '#64748B',
  faculty_room: '#475569',
  washroom: '#D97706',
  staircase: '#DC2626',
  lift: '#9333EA',
  entrance: '#10B981',
  exit: '#EF4444',
  corridor: '#94A3B8',
  junction: '#94A3B8',
  cafeteria: '#E11D48',
  library: '#D97706',
  auditorium: '#7C3AED',
  other: '#64748B',
};

const FILTERS: Array<{ label: string; type: LocationType | null }> = [
  { label: 'All Rooms', type: null },
  { label: 'Classrooms', type: 'classroom' },
  { label: 'Labs', type: 'lab' },
  { label: 'Library', type: 'library' },
  { label: 'Stairs & Exits', type: 'staircase' },
];

export default function MapScreen() {
  const params = useLocalSearchParams<{ filter?: string }>();
  const [dataVersion, setDataVersion] = useState(0);
  const provider = getMapDataProvider();

  // Dynamic sync with backend
  useEffect(() => {
    const unsubscribe = provider.addListener(() => {
      setDataVersion((v) => v + 1);
    });
    provider.syncWithBackend().catch((err) => {
      console.warn('Map screen sync error:', err);
    });
    return unsubscribe;
  }, [provider]);

  const floors = useMemo(() => provider.getFloors(), [provider, dataVersion]);
  const locations = useMemo(() => provider.getLocations(), [provider, dataVersion]);
  const graph = useMemo(() => provider.getGraph(), [provider, dataVersion]);

  const initialFilter = params.filter ? (params.filter as LocationType) : null;
  const [selectedFloor, setSelectedFloor] = useState(4);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [droppedPin, setDroppedPin] = useState<DroppedPin | null>(null);
  const [activeFilter, setActiveFilter] = useState<LocationType | null>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showFloorPicker, setShowFloorPicker] = useState(false);

  const floorLocations = useMemo(() => {
    return locations.filter((location) => {
      if (location.floor !== selectedFloor) return false;
      return !activeFilter || location.type === activeFilter;
    });
  }, [activeFilter, locations, selectedFloor]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchLocations(locations, searchQuery, 6);
  }, [searchQuery, locations]);

  const floorEdges = useMemo(() => {
    const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
    return graph.edges.flatMap((edge) => {
      const from = nodes.get(edge.from);
      const to = nodes.get(edge.to);
      if (!from || !to || from.floor !== selectedFloor || to.floor !== selectedFloor) return [];
      return [{ from, to }];
    });
  }, [graph, selectedFloor]);

  const toX = (val: number) => (val / 100) * MAP_WIDTH;
  const toY = (val: number) => (val / 100) * MAP_HEIGHT;

  const vWidth = MAP_WIDTH / zoom;
  const vHeight = MAP_HEIGHT / zoom;
  const vX = (MAP_WIDTH - vWidth) / 2;
  const vY = (MAP_HEIGHT - vHeight) / 2;

  const openNavigation = (location: Location) => {
    router.push({
      pathname: '/(tabs)/navigate',
      params: {
        destinationId: location.id,
        autoStart: 'true',
        destName: location.name,
        destFloor: String(location.floor),
        destWing: location.wing,
        destX: String(location.position.x),
        destY: String(location.position.y),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* Top Screen Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.eyebrow} numberOfLines={1}>SIT PUNE · CAMPUS DIRECTORY</Text>
            <Text style={styles.title} numberOfLines={1}>Campus Map</Text>
          </View>
          <View style={styles.headerBadge}>
            <Compass color={colors.primary[500]} size={16} />
            <Text style={styles.headerBadgeText}>
              {selectedFloor === 0 ? 'Ground Active' : `Floor ${selectedFloor} Active`}
            </Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search color={colors.primary[500]} size={18} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search room number (e.g. C404, LAB-3)"
              placeholderTextColor={colors.textTertiary}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <X color={colors.neutral[400]} size={18} />
              </Pressable>
            )}
          </View>

          {/* Search Dropdown */}
          {searchQuery.trim().length > 0 && (
            <View style={styles.searchResults}>
              {searchResults.length > 0 ? (
                searchResults.map((result) => (
                  <Pressable
                    key={result.location.id}
                    style={styles.searchResultRow}
                    onPress={() => {
                      setSelectedLocation(result.location);
                      setSearchQuery('');
                    }}
                  >
                    <View style={styles.searchResultIcon}>
                      <MapPin color={colors.primary[500]} size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.searchResultName}>{result.location.name}</Text>
                      <Text style={styles.searchResultMeta}>
                        {getLocationTypeLabel(result.location.type)} · Floor {result.location.floor}
                      </Text>
                    </View>
                    <Pressable
                      style={styles.searchResultNavBtn}
                      onPress={() => openNavigation(result.location)}
                    >
                      <Text style={styles.searchResultNavText}>Go</Text>
                      <ChevronRight color="#FFFFFF" size={14} />
                    </Pressable>
                  </Pressable>
                ))
              ) : (
                <View style={styles.emptySearch}>
                  <Text style={styles.emptySearchText}>No matching rooms found</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Horizontal Scrollable Floor Level Selector */}
        <View style={styles.floorSection}>
          <View style={styles.floorHeaderRow}>
            <View style={styles.floorTitleContainer}>
              <Text style={styles.floorLabel}>CAMPUS FLOORS ({floors.length} TOTAL)</Text>
              <Text style={styles.floorTitle} numberOfLines={1}>
                {selectedFloor === 0 ? 'Ground Floor' : `Floor ${selectedFloor}`} · SIT Main Building
              </Text>
            </View>
            <View style={styles.floorActiveCountBadge}>
              <Layers3 color={colors.primary[600]} size={14} />
              <Text style={styles.floorActiveCountText}>
                {selectedFloor === 0 ? 'Ground' : `F${selectedFloor}`}
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.floorPillsScroll}
          >
            {floors.map((floor) => {
              const isSelected = selectedFloor === floor.number;
              const label = floor.number === 0 ? 'Ground' : `Floor ${floor.number}`;
              return (
                <Pressable
                  key={floor.id}
                  onPress={() => {
                    setSelectedFloor(floor.number);
                    setSelectedLocation(null);
                  }}
                  style={[
                    styles.floorPill,
                    isSelected && styles.floorPillActive,
                  ]}
                >
                  <Building2
                    size={14}
                    color={isSelected ? '#FFFFFF' : colors.primary[600]}
                  />
                  <Text
                    style={[
                      styles.floorPillText,
                      isSelected && styles.floorPillTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                  {isSelected && <View style={styles.floorActiveDot} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Map Container Viewport */}
        <View style={styles.mapShell}>
          <View style={styles.mapTopBar}>
            <View style={styles.mapTitleRow}>
              <View style={styles.liveDot} />
              <Text style={styles.mapTopTitle}>
                {selectedFloor === 0 ? 'Ground Floor' : `Floor ${selectedFloor}`}
              </Text>
            </View>

            <Pressable
              style={styles.fullscreenHeaderBtn}
              onPress={() => setIsFullscreen(true)}
              accessibilityRole="button"
              accessibilityLabel="Full screen map"
            >
              <Maximize2 color={colors.primary[600]} size={14} />
              <Text style={styles.fullscreenHeaderText}>Full Screen</Text>
            </Pressable>
          </View>

          <InteractiveMap
            floor={selectedFloor}
            locations={floorLocations}
            floorEdges={floorEdges}
            selectedLocation={selectedLocation}
            onSelectLocation={(loc) => {
              setSelectedLocation(loc);
              if (loc) setDroppedPin(null);
            }}
            droppedPin={droppedPin}
            onDropPin={(pin) => {
              setDroppedPin(pin);
              if (pin) setSelectedLocation(null);
            }}
            height={380}
            isFullscreen={false}
            onToggleFullscreen={() => setIsFullscreen(true)}
            onNavigate={openNavigation}
          />

          {/* Interactive Map Floor Selection Badge */}
          <Pressable
            style={styles.mapBadge}
            onPress={() => setShowFloorPicker(true)}
            accessibilityRole="button"
            accessibilityLabel="Select floor"
          >
            <Layers3 color={colors.primary[500]} size={14} />
            <Text style={styles.mapBadgeText}>
              SIT {selectedFloor === 0 ? 'Ground Floor' : selectedFloor === 1 ? '1st Floor' : selectedFloor === 2 ? '2nd Floor' : selectedFloor === 3 ? '3rd Floor' : `${selectedFloor}th Floor`}
            </Text>
            <ChevronDown color={colors.primary[600]} size={14} />
          </Pressable>

          {/* Prominent Full Screen Map Floating Button */}
          <Pressable
            style={styles.floatingFullscreenFab}
            onPress={() => setIsFullscreen(true)}
            accessibilityRole="button"
            accessibilityLabel="Open Full Screen Map"
          >
            <Maximize2 color="#FFFFFF" size={14} />
            <Text style={styles.floatingFullscreenFabText}>Full Screen</Text>
          </Pressable>
        </View>

        {/* Interactive Floor Selection Sheet Modal */}
        <Modal
          visible={showFloorPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowFloorPicker(false)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowFloorPicker(false)}
          >
            <Pressable style={styles.floorPickerSheet} onPress={(e) => e.stopPropagation()}>
              <View style={styles.floorPickerHeader}>
                <View style={styles.floorPickerTitleWrap}>
                  <Building2 color={colors.primary[500]} size={20} />
                  <View>
                    <Text style={styles.floorPickerTitle}>Select Campus Floor</Text>
                    <Text style={styles.floorPickerSubtitle}>SIT Main Building · {floors.length} Floors Total</Text>
                  </View>
                </View>
                <Pressable
                  style={styles.closePickerBtn}
                  onPress={() => setShowFloorPicker(false)}
                >
                  <X color={colors.neutral[500]} size={18} />
                </Pressable>
              </View>

              <ScrollView style={styles.floorPickerList} showsVerticalScrollIndicator={false}>
                {floors.map((floor) => {
                  const isSelected = selectedFloor === floor.number;
                  const roomCount = locations.filter((l) => l.floor === floor.number).length;
                  const floorTitle = floor.number === 0 ? 'Ground Floor' : `${floor.number}th Floor (${floor.name})`;

                  return (
                    <Pressable
                      key={floor.id}
                      style={[styles.floorPickerRow, isSelected && styles.floorPickerRowActive]}
                      onPress={() => {
                        setSelectedFloor(floor.number);
                        setSelectedLocation(null);
                        setShowFloorPicker(false);
                      }}
                    >
                      <View style={[styles.floorPickerIconBox, isSelected && styles.floorPickerIconBoxActive]}>
                        <Building2 color={isSelected ? '#FFFFFF' : colors.primary[500]} size={18} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.floorPickerRowTitle, isSelected && styles.floorPickerRowTitleActive]}>
                          {floorTitle}
                        </Text>
                        <Text style={styles.floorPickerRowMeta}>
                          Wings A, B, C, D, E · {roomCount} rooms
                        </Text>
                      </View>
                      {isSelected ? (
                        <View style={styles.floorCheckBadge}>
                          <Check color="#FFFFFF" size={14} />
                        </View>
                      ) : (
                        <Badge label={`F${floor.number}`} variant="neutral" />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Filter Chips Horizontal Carousel */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((filter) => {
            const active = activeFilter === filter.type;
            const filterCount = filter.type
              ? locations.filter((l) => l.floor === selectedFloor && l.type === filter.type).length
              : locations.filter((l) => l.floor === selectedFloor).length;

            return (
              <Pressable
                key={filter.label}
                onPress={() => setActiveFilter(active ? null : filter.type)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                {filter.type && <View style={[styles.filterDot, { backgroundColor: TYPE_COLORS[filter.type] }]} />}
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{filter.label}</Text>
                <View style={[styles.filterCountBadge, active && styles.filterCountBadgeActive]}>
                  <Text style={[styles.filterCountText, active && styles.filterCountTextActive]}>{filterCount}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Selected Room Details Card or Tap Hint */}
        {selectedLocation ? (
          <Card style={styles.selectedCard}>
            <View style={styles.selectedHeader}>
              <View style={styles.selectedIconWrap}>
                <MapPin color={colors.primary[500]} size={22} />
              </View>

              <View style={styles.selectedInfo}>
                <Text style={styles.selectedName}>{selectedLocation.name}</Text>
                <Text style={styles.selectedMeta}>
                  {getLocationTypeLabel(selectedLocation.type)} · Floor {selectedLocation.floor} · Wing {selectedLocation.wing}
                </Text>
              </View>

              <Pressable style={styles.closeSelectedBtn} onPress={() => setSelectedLocation(null)}>
                <X color={colors.neutral[400]} size={18} />
              </Pressable>
            </View>

            <View style={styles.selectedSpecsRow}>
              <View style={styles.specChip}>
                <Text style={styles.specChipText}>Wing {selectedLocation.wing}</Text>
              </View>
              <View style={styles.specChip}>
                <Text style={styles.specChipText}>Floor {selectedLocation.floor}</Text>
              </View>
              <View style={styles.specChip}>
                <Text style={styles.specChipText}>SIT Campus</Text>
              </View>
            </View>

            <Pressable style={styles.startNavBtn} onPress={() => openNavigation(selectedLocation)}>
              <Navigation color="#FFFFFF" size={18} />
              <Text style={styles.startNavBtnText}>Start AR Guidance to {selectedLocation.id}</Text>
              <ArrowRight color="#FFFFFF" size={18} />
            </Pressable>
          </Card>
        ) : droppedPin ? (
          <Card style={styles.selectedCard}>
            <View style={styles.selectedHeader}>
              <View style={[styles.selectedIconWrap, { backgroundColor: '#FEE2E2' }]}>
                <MapPin color="#DC2626" size={22} />
              </View>

              <View style={styles.selectedInfo}>
                <Text style={styles.selectedName}>📍 Custom Pinned Location</Text>
                <Text style={styles.selectedMeta}>
                  {droppedPin.nearestLocation ? `Near ${droppedPin.nearestLocation.name} · Floor ${droppedPin.floor}` : `Floor ${droppedPin.floor}`}
                </Text>
              </View>

              <Pressable style={styles.closeSelectedBtn} onPress={() => setDroppedPin(null)}>
                <X color={colors.neutral[400]} size={18} />
              </Pressable>
            </View>

            <View style={styles.selectedSpecsRow}>
              <View style={styles.specChip}>
                <Text style={styles.specChipText}>Floor {droppedPin.floor}</Text>
              </View>
              <View style={styles.specChip}>
                <Text style={styles.specChipText}>
                  Coord ({droppedPin.position.x}%, {droppedPin.position.y}%)
                </Text>
              </View>
            </View>

            {droppedPin.nearestLocation && (
              <Pressable style={styles.startNavBtn} onPress={() => openNavigation(droppedPin.nearestLocation!)}>
                <Navigation color="#FFFFFF" size={18} />
                <Text style={styles.startNavBtnText}>Navigate to Nearest Room ({droppedPin.nearestLocation.id})</Text>
                <ArrowRight color="#FFFFFF" size={18} />
              </Pressable>
            )}
          </Card>
        ) : (
          <View style={styles.mapHint}>
            <Sparkles color={colors.primary[500]} size={16} />
            <Text style={styles.mapHintText}>Pinch to zoom, drag to move, or tap anywhere to pin & navigate.</Text>
          </View>
        )}

        {/* Evacuation Color Legend Sheet */}
        <Card style={styles.legendCard}>
          <Text style={styles.legendTitle}>
            SIT {selectedFloor === 0 ? 'Ground Floor' : selectedFloor === 1 ? '1st Floor' : selectedFloor === 2 ? '2nd Floor' : selectedFloor === 3 ? '3rd Floor' : `${selectedFloor}th Floor`} Department Color Legend
          </Text>
          <View style={styles.legendGrid}>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#F43F5E' }]} />
              <Text style={styles.legendBoxText}>Computer Science Dept</Text>
            </View>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#15803D' }]} />
              <Text style={styles.legendBoxText}>Student Activity Zone</Text>
            </View>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#DC2626' }]} />
              <Text style={styles.legendBoxText}>Drawing Hall / Labs</Text>
            </View>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#64748B' }]} />
              <Text style={styles.legendBoxText}>Admission Cell</Text>
            </View>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#FACC15' }]} />
              <Text style={styles.legendBoxText}>Open Courtyard</Text>
            </View>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#9333EA' }]} />
              <Text style={styles.legendBoxText}>Lift / Staircase Exits</Text>
            </View>
            <View style={styles.legendGridItem}>
              <View style={[styles.legendBox, { backgroundColor: '#1E3A8A' }]} />
              <Text style={styles.legendBoxText}>Conference Hall</Text>
            </View>
          </View>
        </Card>

      </ScrollView>

      {/* Fullscreen Map Modal */}
      <Modal
        visible={isFullscreen}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setIsFullscreen(false)}
      >
        <SafeAreaView style={styles.fullscreenModalView} edges={['top', 'left', 'right', 'bottom']}>
          {/* Fullscreen Header */}
          <View style={styles.fullscreenModalHeader}>
            <Pressable
              style={styles.fullscreenBackBtn}
              onPress={() => setIsFullscreen(false)}
              accessibilityLabel="Exit full screen"
            >
              <Minimize2 color={colors.textPrimary} size={20} />
            </Pressable>

            <View style={styles.fullscreenTitleWrap}>
              <Text style={styles.fullscreenModalTitle} numberOfLines={1}>
                SIT Campus Map · {selectedFloor === 0 ? 'Ground Floor' : `Floor ${selectedFloor}`}
              </Text>
              <Text style={styles.fullscreenModalSubtitle}>
                Pinch to zoom · Drag to pan · Tap to pin
              </Text>
            </View>

            <Pressable
              style={styles.fullscreenFloorBadge}
              onPress={() => setShowFloorPicker(true)}
              accessibilityLabel="Select floor in full screen"
            >
              <Layers3 color={colors.primary[600]} size={14} />
              <Text style={styles.fullscreenFloorText}>
                {selectedFloor === 0 ? 'Ground' : `F${selectedFloor}`}
              </Text>
              <ChevronDown color={colors.primary[600]} size={14} />
            </Pressable>
          </View>

          {/* Filter Pills in Fullscreen */}
          <View style={styles.fullscreenFiltersWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.fullscreenFilters}
            >
              {FILTERS.map((filter) => {
                const active = activeFilter === filter.type;
                return (
                  <Pressable
                    key={`fs-${filter.label}`}
                    onPress={() => setActiveFilter(active ? null : filter.type)}
                    style={[styles.fullscreenFilterChip, active && styles.fullscreenFilterChipActive]}
                  >
                    {filter.type && (
                      <View
                        style={[styles.filterDot, { backgroundColor: TYPE_COLORS[filter.type] }]}
                      />
                    )}
                    <Text
                      style={[
                        styles.fullscreenFilterText,
                        active && styles.fullscreenFilterTextActive,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Full-Screen Interactive Map Canvas */}
          <View style={{ flex: 1 }}>
            <InteractiveMap
              floor={selectedFloor}
              locations={floorLocations}
              floorEdges={floorEdges}
              selectedLocation={selectedLocation}
              onSelectLocation={(loc) => {
                setSelectedLocation(loc);
                if (loc) setDroppedPin(null);
              }}
              droppedPin={droppedPin}
              onDropPin={(pin) => {
                setDroppedPin(pin);
                if (pin) setSelectedLocation(null);
              }}
              isFullscreen={true}
              onToggleFullscreen={() => setIsFullscreen(false)}
              onNavigate={(loc) => {
                setIsFullscreen(false);
                openNavigation(loc);
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing[20],
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing[16],
    paddingBottom: spacing[12],
    gap: spacing[12],
  },
  headerTitleContainer: {
    flex: 1,
    marginRight: spacing[8],
  },
  eyebrow: {
    ...typography.label,
    color: colors.primary[500],
    letterSpacing: 1.1,
    fontSize: 10,
  },
  title: {
    ...typography.heading1,
    color: colors.textPrimary,
    marginTop: 2,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary[50],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  headerBadgeText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  searchContainer: {
    marginBottom: spacing[12],
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary[200],
    borderRadius: radius.lg,
    paddingHorizontal: spacing[16],
    paddingVertical: 12,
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
    shadowRadius: 10,
    elevation: 4,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[12],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing[12],
  },
  searchResultIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchResultName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  searchResultMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
  },
  searchResultNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.primary[500],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  searchResultNavText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  emptySearch: {
    padding: spacing[16],
    alignItems: 'center',
  },
  emptySearchText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  floorSection: {
    marginTop: spacing[8],
    marginBottom: 14,
  },
  floorHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  floorTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  floorLabel: {
    ...typography.label,
    color: colors.textTertiary,
    letterSpacing: 0.8,
    fontSize: 10,
  },
  floorTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    marginTop: 2,
  },
  floorActiveCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: colors.primary[50],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  floorActiveCountText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  floorPillsScroll: {
    gap: spacing[8],
    paddingRight: spacing[4],
  },
  floorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  floorPillActive: {
    backgroundColor: colors.primary[600],
    borderColor: colors.primary[700],
    shadowColor: colors.primary[600],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  floorPillText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  floorPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  floorActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    marginLeft: 2,
  },
  mapShell: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  mapTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[16],
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mapTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success[500],
  },
  mapTopTitle: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  mapTopMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
  },
  mapViewport: {
    height: 380,
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  mapControls: {
    position: 'absolute',
    right: spacing[12],
    bottom: spacing[12],
    gap: spacing[8],
  },
  mapBadge: {
    position: 'absolute',
    left: spacing[12],
    top: spacing[12],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.primary[300],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 20,
  },
  mapBadgeText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '800',
    fontSize: 12,
  },
  fullscreenHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  fullscreenHeaderText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  floatingFullscreenFab: {
    position: 'absolute',
    top: spacing[12] + 46,
    left: spacing[12],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.full,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 20,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  floatingFullscreenFabText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  fullscreenModalView: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  fullscreenModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    gap: spacing[8],
  },
  fullscreenBackBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenTitleWrap: {
    flex: 1,
  },
  fullscreenModalTitle: {
    ...typography.title,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  fullscreenModalSubtitle: {
    ...typography.caption,
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  fullscreenFloorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  fullscreenFloorText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  fullscreenFiltersWrap: {
    backgroundColor: '#1E293B',
    paddingVertical: spacing[8],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  fullscreenFilters: {
    paddingHorizontal: spacing[16],
    gap: spacing[8],
  },
  fullscreenFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  fullscreenFilterChipActive: {
    backgroundColor: colors.primary[600],
    borderColor: colors.primary[500],
  },
  fullscreenFilterText: {
    ...typography.caption,
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  fullscreenFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[20],
  },
  floorPickerSheet: {
    width: '100%',
    maxHeight: '75%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[20],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  floorPickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing[12],
  },
  floorPickerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  floorPickerTitle: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: '800',
    fontSize: 17,
  },
  floorPickerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closePickerBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorPickerList: {
    maxHeight: 380,
  },
  floorPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    padding: spacing[12],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[8],
    backgroundColor: colors.surface,
  },
  floorPickerRowActive: {
    backgroundColor: colors.primary[50],
    borderColor: colors.primary[400],
  },
  floorPickerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorPickerIconBoxActive: {
    backgroundColor: colors.primary[600],
  },
  floorPickerRowTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  floorPickerRowTitleActive: {
    color: colors.primary[700],
    fontWeight: '800',
  },
  floorPickerRowMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  floorCheckBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: {
    gap: spacing[8],
    paddingVertical: 14,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterChipActive: {
    borderColor: colors.primary[300],
    backgroundColor: colors.primary[50],
  },
  filterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  filterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.primary[700],
    fontWeight: '700',
  },
  filterCountBadge: {
    backgroundColor: colors.neutral[100],
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  filterCountBadgeActive: {
    backgroundColor: colors.primary[100],
  },
  filterCountText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  filterCountTextActive: {
    color: colors.primary[700],
  },
  selectedCard: {
    marginTop: spacing[4],
    padding: spacing[16],
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.primary[300],
    gap: 14,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
  },
  selectedIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedInfo: {
    flex: 1,
  },
  selectedName: {
    ...typography.heading2,
    color: colors.textPrimary,
  },
  selectedMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeSelectedBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSpecsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  specChip: {
    backgroundColor: colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  specChipText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 11,
  },
  startNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary[500],
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
  },
  startNavBtnText: {
    ...typography.bodyMedium,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  mapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: spacing[16],
    backgroundColor: colors.primary[50],
    borderRadius: radius.lg,
    marginVertical: spacing[4],
  },
  mapHintText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '600',
  },
  legendCard: {
    marginTop: spacing[16],
    padding: spacing[16],
  },
  legendTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing[12],
    fontSize: 11,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendGridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '47%',
  },
  legendBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  legendBoxText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
});
