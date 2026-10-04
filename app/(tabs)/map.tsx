import { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowRight,
  Compass,
  Layers3,
  LocateFixed,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, IconButton } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { colors, radius, spacing, typography } from '@/src/theme';
import type { Location, LocationType } from '@/src/types';

const MAP_WIDTH = 900;
const MAP_HEIGHT = 560;
const SCALE = 9.2;
const ORIGIN_X = 0;
const ORIGIN_Y = -4;

const TYPE_COLORS: Record<LocationType, string> = {
  classroom: colors.primary[500],
  lab: colors.accent[600],
  office: colors.neutral[600],
  faculty_room: colors.neutral[600],
  washroom: colors.warning[500],
  staircase: colors.error[500],
  lift: colors.warning[500],
  entrance: colors.success[500],
  exit: colors.error[500],
  corridor: colors.neutral[300],
  junction: colors.neutral[300],
  cafeteria: colors.accent[600],
  library: colors.accent[600],
  auditorium: colors.accent[600],
  other: colors.neutral[500],
};

const FILTERS: Array<{ label: string; type: LocationType }> = [
  { label: 'Classrooms', type: 'classroom' },
  { label: 'Labs', type: 'lab' },
  { label: 'Facilities', type: 'library' },
  { label: 'Stairs & lifts', type: 'staircase' },
];

export default function MapScreen() {
  const provider = getMapDataProvider();
  const floors = provider.getFloors();
  const locations = provider.getLocations();
  const graph = provider.getGraph();
  const [selectedFloor, setSelectedFloor] = useState(4);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [activeFilter, setActiveFilter] = useState<LocationType | null>(null);
  const [zoom, setZoom] = useState(1);

  const floorLocations = useMemo(() => locations.filter((location) => {
    if (location.floor !== selectedFloor) return false;
    return !activeFilter || location.type === activeFilter;
  }), [activeFilter, locations, selectedFloor]);

  const floorEdges = useMemo(() => {
    const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
    return graph.edges.flatMap((edge) => {
      const from = nodes.get(edge.from);
      const to = nodes.get(edge.to);
      if (!from || !to || from.floor !== selectedFloor || to.floor !== selectedFloor) return [];
      return [{ from, to }];
    });
  }, [graph, selectedFloor]);

  const toX = (value: number) => (value - ORIGIN_X) * SCALE * zoom + 32;
  const toY = (value: number) => (value - ORIGIN_Y) * SCALE * zoom + 24;

  const openNavigation = (location: Location) => {
    router.push({ pathname: '/(tabs)/navigate', params: { destinationId: location.id } });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>SIT PUNE</Text>
            <Text style={styles.title}>Explore the campus</Text>
          </View>
          <View style={styles.headerIcon}>
            <Compass color={colors.primary[500]} size={22} />
          </View>
        </View>

        <View style={styles.searchBar}>
          <Search color={colors.textTertiary} size={18} />
          <Text style={styles.searchPlaceholder}>Search a room, lab, or facility</Text>
        </View>

        <View style={styles.floorHeader}>
          <View>
            <Text style={styles.floorLabel}>CURRENT MAP</Text>
            <Text style={styles.floorTitle}>Floor {selectedFloor} · Fourth floor plan</Text>
          </View>
          <View style={styles.floorSwitcher}>
            {floors.map((floor) => (
              <Pressable
                key={floor.id}
                onPress={() => { setSelectedFloor(floor.number); setSelectedLocation(null); }}
                style={[styles.floorButton, selectedFloor === floor.number && styles.floorButtonActive]}
              >
                <Text style={[styles.floorButtonText, selectedFloor === floor.number && styles.floorButtonTextActive]}>F{floor.number}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.mapShell}>
          <View style={styles.mapTopBar}>
            <View style={styles.mapTitleRow}>
              <View style={styles.liveDot} />
              <Text style={styles.mapTopTitle}>Interactive floor plan</Text>
            </View>
            <Text style={styles.mapTopMeta}>Wing A–E</Text>
          </View>
          <View style={styles.mapViewport}>
            <Svg width="100%" height={360} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
              <Rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#EEF3F6" />
              <Polygon points="92,52 620,52 778,160 778,430 116,430" fill="#FFFDF5" stroke="#D9CDB8" strokeWidth={4} />
              <Polygon points="115,76 610,76 710,150 710,184 164,184" fill="#F1D9D5" stroke="#C8AAA2" strokeWidth={2} />
              <Polygon points="165,184 710,184 710,397 165,397" fill="#F2D9D4" stroke="#C8AAA2" strokeWidth={2} />
              <Polygon points="165,184 710,184 676,340 232,340" fill="#F4E98A" stroke="#D2C56D" strokeWidth={2} />
              <Polygon points="92,300 178,300 178,396 116,430 76,382" fill="#D2E8F2" stroke="#A2C0CE" strokeWidth={2} />
              <Polygon points="76,382 150,348 198,430 116,430" fill="#263C76" opacity={0.95} />
              <Polygon points="82,200 170,184 202,285 120,320" fill="#2E8B6A" opacity={0.95} />

              {floorEdges.map(({ from, to }, index) => (
                <Line key={`edge-${index}`} x1={toX(from.position.x)} y1={toY(from.position.y)} x2={toX(to.position.x)} y2={toY(to.position.y)} stroke="#B3B9BE" strokeWidth={2.5} strokeDasharray="8 6" />
              ))}

              <Line x1="145" y1="206" x2="690" y2="206" stroke="#FFFFFF" strokeWidth={20} opacity={0.95} />
              <Line x1="145" y1="281" x2="690" y2="281" stroke="#FFFFFF" strokeWidth={14} opacity={0.95} />
              <Line x1="145" y1="360" x2="690" y2="360" stroke="#FFFFFF" strokeWidth={14} opacity={0.95} />
              <Line x1="420" y1="90" x2="420" y2="390" stroke="#FFFFFF" strokeWidth={16} opacity={0.95} />

              <SvgText x="272" y="124" fill="#8A625A" fontSize="16" fontWeight="700">WING B</SvgText>
              <SvgText x="302" y="240" fill="#8A625A" fontSize="16" fontWeight="700">WING C</SvgText>
              <SvgText x="278" y="324" fill="#8A625A" fontSize="16" fontWeight="700">WING D</SvgText>
              <SvgText x="100" y="365" fill="#FFFFFF" fontSize="14" fontWeight="700">WING E</SvgText>
              <SvgText x="702" y="270" fill="#8A625A" fontSize="14" fontWeight="700">WING A</SvgText>

              {floorLocations.map((location) => {
                const x = toX(location.position.x);
                const y = toY(location.position.y);
                const selected = selectedLocation?.id === location.id;
                return (
                  <G key={location.id} onPress={() => setSelectedLocation(location)}>
                    {selected && <Circle cx={x} cy={y} r={22} fill={TYPE_COLORS[location.type]} opacity={0.18} />}
                    <Circle cx={x} cy={y} r={selected ? 10 : 7} fill={TYPE_COLORS[location.type]} stroke="#FFFFFF" strokeWidth={2} />
                    {(location.type === 'classroom' || location.type === 'lab') && (
                      <SvgText x={x} y={y - 13} fill="#374151" fontSize="10" fontWeight="700" textAnchor="middle">{location.id.replace('CSE-LAB-', 'L')}</SvgText>
                    )}
                  </G>
                );
              })}

              <Circle cx={toX(12)} cy={toY(2)} r={11} fill={colors.primary[500]} stroke="#FFFFFF" strokeWidth={3} />
              <Circle cx={toX(12)} cy={toY(2)} r={4} fill="#FFFFFF" />
            </Svg>
            <View style={styles.mapControls}>
              <IconButton onPress={() => setZoom((value) => Math.min(value + 0.15, 1.5))} icon={<Plus color={colors.textPrimary} size={18} />} size={38} />
              <IconButton onPress={() => setZoom((value) => Math.max(value - 0.15, 0.75))} icon={<Minus color={colors.textPrimary} size={18} />} size={38} />
              <IconButton onPress={() => setZoom(1)} icon={<LocateFixed color={colors.primary[500]} size={18} />} size={38} />
            </View>
            <View style={styles.mapBadge}><Layers3 color={colors.primary[500]} size={15} /><Text style={styles.mapBadgeText}>Floor plan</Text></View>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((filter) => {
            const active = activeFilter === filter.type;
            return (
              <Pressable key={filter.type} onPress={() => setActiveFilter(active ? null : filter.type)} style={[styles.filterChip, active && styles.filterChipActive]}>
                <View style={[styles.filterDot, { backgroundColor: TYPE_COLORS[filter.type] }]} />
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{filter.label}</Text>
                {active && <X color={colors.primary[500]} size={13} />}
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}><View style={[styles.legendSwatch, { backgroundColor: colors.primary[500] }]} /><Text style={styles.legendText}>You are here</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendSwatch, { backgroundColor: colors.accent[600] }]} /><Text style={styles.legendText}>Destination types</Text></View>
          <Text style={styles.locationCount}>{floorLocations.length} places</Text>
        </View>

        {selectedLocation ? (
          <Card style={styles.selectedCard}>
            <View style={styles.selectedIcon}><Compass color={colors.primary[500]} size={22} /></View>
            <View style={styles.selectedInfo}>
              <Text style={styles.selectedName}>{selectedLocation.name}</Text>
              <Text style={styles.selectedMeta}>{getLocationTypeLabel(selectedLocation.type)} · {formatLocationSubtitle(selectedLocation)}</Text>
            </View>
            <Pressable style={styles.routeButton} onPress={() => openNavigation(selectedLocation)}>
              <ArrowRight color={colors.textInverse} size={18} />
            </Pressable>
          </Card>
        ) : (
          <View style={styles.mapHint}><Text style={styles.mapHintText}>Tap any room or marker to see details and start a route.</Text></View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing[20], paddingBottom: spacing[32] },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing[16], paddingBottom: spacing[16] },
  eyebrow: { ...typography.label, color: colors.primary[500], letterSpacing: 1.2 },
  title: { ...typography.heading1, color: colors.textPrimary, marginTop: spacing[4] },
  headerIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: spacing[8], backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing[16], paddingVertical: spacing[12] },
  searchPlaceholder: { ...typography.body, color: colors.textTertiary },
  floorHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing[24], marginBottom: spacing[12] },
  floorLabel: { ...typography.label, color: colors.textTertiary, letterSpacing: 0.8 },
  floorTitle: { ...typography.bodyMedium, color: colors.textPrimary, marginTop: spacing[4] },
  floorSwitcher: { flexDirection: 'row', backgroundColor: colors.neutral[100], borderRadius: radius.md, padding: spacing[4], gap: spacing[4] },
  floorButton: { paddingHorizontal: spacing[8], paddingVertical: spacing[8], borderRadius: radius.sm },
  floorButtonActive: { backgroundColor: colors.primary[500] },
  floorButtonText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  floorButtonTextActive: { color: colors.textInverse },
  mapShell: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  mapTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing[16], paddingVertical: spacing[12], borderBottomWidth: 1, borderBottomColor: colors.border },
  mapTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[8] },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success[500] },
  mapTopTitle: { ...typography.caption, color: colors.textPrimary, fontWeight: '600' },
  mapTopMeta: { ...typography.caption, color: colors.textSecondary },
  mapViewport: { height: 360, backgroundColor: '#EEF3F6' },
  mapControls: { position: 'absolute', right: spacing[12], bottom: spacing[12], gap: spacing[8] },
  mapBadge: { position: 'absolute', left: spacing[12], top: spacing[12], flexDirection: 'row', alignItems: 'center', gap: spacing[4], paddingHorizontal: spacing[8], paddingVertical: spacing[8], backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.full },
  mapBadgeText: { ...typography.caption, color: colors.primary[500], fontWeight: '600' },
  filters: { gap: spacing[8], paddingVertical: spacing[16] },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing[12], paddingVertical: spacing[8] },
  filterChipActive: { borderColor: colors.primary[300], backgroundColor: colors.primary[50] },
  filterDot: { width: 8, height: 8, borderRadius: 4 },
  filterText: { ...typography.caption, color: colors.textSecondary },
  filterTextActive: { color: colors.primary[600], fontWeight: '600' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[12], marginBottom: spacing[12] },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  legendSwatch: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...typography.caption, color: colors.textSecondary },
  locationCount: { ...typography.caption, color: colors.textTertiary, marginLeft: 'auto' },
  selectedCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[12] },
  selectedIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  selectedInfo: { flex: 1 },
  selectedName: { ...typography.bodyMedium, color: colors.textPrimary },
  selectedMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  routeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center' },
  mapHint: { paddingVertical: spacing[12], alignItems: 'center' },
  mapHintText: { ...typography.caption, color: colors.textTertiary, textAlign: 'center' },
});
