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
import Svg, { Circle, G, Image as SvgImage, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, IconButton } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { colors, radius, spacing, typography } from '@/src/theme';
import type { Location, LocationType } from '@/src/types';

const SIT_4TH_FLOOR_IMAGE = require('@/assets/images/sit_fourth_floor.jpg');

const MAP_WIDTH = 758;
const MAP_HEIGHT = 707;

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
  { label: 'Facilities', type: 'other' },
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

  // Convert percentage positions (0..100) into image pixel coordinates (758x707)
  const toX = (val: number) => (val / 100) * MAP_WIDTH;
  const toY = (val: number) => (val / 100) * MAP_HEIGHT;

  // Calculate dynamic viewBox for synchronized zooming
  const vWidth = MAP_WIDTH / zoom;
  const vHeight = MAP_HEIGHT / zoom;
  const vX = (MAP_WIDTH - vWidth) / 2;
  const vY = (MAP_HEIGHT - vHeight) / 2;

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
              <Text style={styles.mapTopTitle}>Symbiosis Institute of Technology</Text>
            </View>
            <Text style={styles.mapTopMeta}>Fourth Floor Evacuation Plan</Text>
          </View>
          <View style={styles.mapViewport}>
            <Svg width="100%" height={380} viewBox={`${vX} ${vY} ${vWidth} ${vHeight}`}>
              {/* Actual Evacuation Plan Image Background */}
              <SvgImage
                href={SIT_4TH_FLOOR_IMAGE}
                x="0"
                y="0"
                width={MAP_WIDTH}
                height={MAP_HEIGHT}
                preserveAspectRatio="xMidYMid slice"
              />

              {/* Navigation Graph Edges Overlay */}
              {floorEdges.map(({ from, to }, index) => (
                <Line
                  key={`edge-${index}`}
                  x1={toX(from.position.x)}
                  y1={toY(from.position.y)}
                  x2={toX(to.position.x)}
                  y2={toY(to.position.y)}
                  stroke="#2563EB"
                  strokeWidth={4}
                  strokeDasharray="6 4"
                />
              ))}

              {/* Interactive Location Pins mapped to Image */}
              {floorLocations.map((location) => {
                const x = toX(location.position.x);
                const y = toY(location.position.y);
                const selected = selectedLocation?.id === location.id;
                return (
                  <G key={location.id} onPress={() => setSelectedLocation(location)}>
                    {selected && <Circle cx={x} cy={y} r={24} fill={TYPE_COLORS[location.type]} opacity={0.3} />}
                    <Circle cx={x} cy={y} r={selected ? 12 : 8} fill={TYPE_COLORS[location.type]} stroke="#FFFFFF" strokeWidth={2.5} />
                    <Rect x={x - 24} y={y - 22} width={48} height={14} fill="rgba(15, 23, 42, 0.85)" rx={3} />
                    <SvgText x={x} y={y - 12} fill="#FFFFFF" fontSize="9" fontWeight="800" textAnchor="middle">
                      {location.id}
                    </SvgText>
                  </G>
                );
              })}
            </Svg>

            <View style={styles.mapControls}>
              <IconButton onPress={() => setZoom((value) => Math.min(value + 0.15, 1.5))} icon={<Plus color={colors.textPrimary} size={18} />} size={38} />
              <IconButton onPress={() => setZoom((value) => Math.max(value - 0.15, 0.75))} icon={<Minus color={colors.textPrimary} size={18} />} size={38} />
              <IconButton onPress={() => setZoom(1)} icon={<LocateFixed color={colors.primary[500]} size={18} />} size={38} />
            </View>
            <View style={styles.mapBadge}><Layers3 color={colors.primary[500]} size={15} /><Text style={styles.mapBadgeText}>SIT 4th Floor</Text></View>
          </View>
        </View>

        {/* --- OFFICIAL EVACUATION PLAN LEGEND --- */}
        <Card style={styles.legendCard}>
          <Text style={styles.legendTitle}>Evacuation Plan Color Legend</Text>
          <View style={styles.legendGrid}>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#F43F5E' }]} /><Text style={styles.legendBoxText}>Computer Science Dept</Text></View>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#15803D' }]} /><Text style={styles.legendBoxText}>Student Activity</Text></View>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#DC2626' }]} /><Text style={styles.legendBoxText}>Drawing Hall</Text></View>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#64748B' }]} /><Text style={styles.legendBoxText}>Admission Cell</Text></View>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#FACC15' }]} /><Text style={styles.legendBoxText}>Open Space (Courtyard)</Text></View>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#9333EA' }]} /><Text style={styles.legendBoxText}>Lift / Staircase Exit</Text></View>
            <View style={styles.legendGridItem}><View style={[styles.legendBox, { backgroundColor: '#1E3A8A' }]} /><Text style={styles.legendBoxText}>Conference Hall</Text></View>
          </View>
        </Card>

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
          <View style={styles.mapHint}><Text style={styles.mapHintText}>Tap any room pin or landmark to select and navigate.</Text></View>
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
  mapViewport: { height: 380, backgroundColor: '#F8FAFC' },
  mapControls: { position: 'absolute', right: spacing[12], bottom: spacing[12], gap: spacing[8] },
  mapBadge: { position: 'absolute', left: spacing[12], top: spacing[12], flexDirection: 'row', alignItems: 'center', gap: spacing[4], paddingHorizontal: spacing[8], paddingVertical: spacing[8], backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.full },
  mapBadgeText: { ...typography.caption, color: colors.primary[500], fontWeight: '600' },
  legendCard: { marginTop: spacing[16], padding: 14 },
  legendTitle: { ...typography.label, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing[12] },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[8] },
  legendGridItem: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '48%' },
  legendBox: { width: 12, height: 12, borderRadius: 3 },
  legendBoxText: { ...typography.caption, color: colors.textPrimary, fontSize: 11 },
  filters: { gap: spacing[8], paddingVertical: spacing[12] },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing[12], paddingVertical: spacing[8] },
  filterChipActive: { borderColor: colors.primary[300], backgroundColor: colors.primary[50] },
  filterDot: { width: 8, height: 8, borderRadius: 4 },
  filterText: { ...typography.caption, color: colors.textSecondary },
  filterTextActive: { color: colors.primary[600], fontWeight: '600' },
  selectedCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[12], marginTop: spacing[8] },
  selectedIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  selectedInfo: { flex: 1 },
  selectedName: { ...typography.bodyMedium, color: colors.textPrimary },
  selectedMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  routeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center' },
  mapHint: { paddingVertical: spacing[12], alignItems: 'center' },
  mapHintText: { ...typography.caption, color: colors.textTertiary, textAlign: 'center' },
});
