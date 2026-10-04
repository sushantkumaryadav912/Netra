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
  Info,
} from 'lucide-react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, IconButton } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { colors, radius, spacing, typography } from '@/src/theme';
import type { Location, LocationType } from '@/src/types';

const MAP_WIDTH = 900;
const MAP_HEIGHT = 560;
const SCALE = 8.8;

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

  const toX = (value: number) => value * SCALE * zoom + 50;
  const toY = (value: number) => value * SCALE * zoom + 20;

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
            <Svg width="100%" height={380} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
              {/* Background Canvas */}
              <Rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#F8FAFC" rx={12} />

              {/* Red Evacuation Frame */}
              <Rect x="15" y="15" width="870" height="530" fill="none" stroke="#B91C1C" strokeWidth={3} rx={8} />

              {/* Central Yellow Open Space Courtyard */}
              <Polygon
                points="330,110 670,170 650,410 400,410 310,310"
                fill="#FACC15"
                stroke="#CA8A04"
                strokeWidth={3}
              />
              <SvgText x="470" y="260" fill="#854D0E" fontSize="16" fontWeight="700" textAnchor="middle">
                OPEN SPACE
              </SvgText>

              {/* Computer Science Dept Wings (Pink Areas) */}
              <Polygon points="210,270 340,90 400,50 440,80 320,290" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />
              <Polygon points="400,50 710,130 760,170 720,210 440,80" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />
              <Polygon points="710,130 840,170 840,460 770,460 770,200" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />
              <Polygon points="770,410 840,460 380,460 380,410 700,410" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />

              {/* Wing E Circular Sector Complex (Bottom Left Hub) */}
              <Circle cx="200" cy="390" r="110" fill="#EFEFEF" stroke="#94A3B8" strokeWidth={3} />
              <Path d="M 200 390 L 95 340 A 110 110 0 0 1 200 280 Z" fill="#DC2626" stroke="#FFFFFF" strokeWidth={2} />
              <Path d="M 200 390 L 200 280 A 110 110 0 0 1 310 380 Z" fill="#15803D" stroke="#FFFFFF" strokeWidth={2} />
              <Path d="M 200 390 L 310 380 A 110 110 0 0 1 230 498 Z" fill="#64748B" stroke="#FFFFFF" strokeWidth={2} />
              <Path d="M 200 390 L 230 498 A 110 110 0 0 1 95 340 Z" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth={2} />

              <Rect x="160" y="350" width="80" height="80" fill="#FFFFFF" stroke="#475569" strokeWidth={2} />
              <Rect x="175" y="365" width="50" height="50" fill="#CBD5E1" stroke="#64748B" strokeWidth={1.5} />

              {/* Main White Corridors */}
              <Polygon points="240,300 370,110 400,130 270,320" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />
              <Polygon points="370,110 680,175 670,200 380,135" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />
              <Polygon points="680,175 710,185 710,425 680,425" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />
              <Polygon points="710,400 710,425 330,425 330,400" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />

              {/* Lifts & Exits / Staircases (Purple & Striped Blocks) */}
              <G transform="translate(325,175) rotate(-55)">
                <Rect x="0" y="0" width="45" height="28" fill="#FFFFFF" stroke="#DC2626" strokeWidth={2} />
                <Line x1="10" y1="0" x2="10" y2="28" stroke="#94A3B8" strokeWidth={1.5} />
                <Line x1="20" y1="0" x2="20" y2="28" stroke="#94A3B8" strokeWidth={1.5} />
                <Line x1="30" y1="0" x2="30" y2="28" stroke="#94A3B8" strokeWidth={1.5} />
                <Rect x="45" y="0" width="22" height="28" fill="#9333EA" stroke="#FFFFFF" strokeWidth={1} />
                <SvgText x="56" y="19" fill="#FFFFFF" fontSize="10" fontWeight="700" textAnchor="middle">LIFT</SvgText>
              </G>

              <G transform="translate(640,280)">
                <Rect x="0" y="0" width="40" height="38" fill="#FFFFFF" stroke="#DC2626" strokeWidth={2} />
                <Line x1="0" y1="10" x2="40" y2="10" stroke="#94A3B8" strokeWidth={1.5} />
                <Line x1="0" y1="20" x2="40" y2="20" stroke="#94A3B8" strokeWidth={1.5} />
                <Line x1="0" y1="30" x2="40" y2="30" stroke="#94A3B8" strokeWidth={1.5} />
                <Rect x="0" y="38" width="40" height="22" fill="#9333EA" stroke="#FFFFFF" strokeWidth={1} />
                <SvgText x="20" y="53" fill="#FFFFFF" fontSize="10" fontWeight="700" textAnchor="middle">LIFT</SvgText>
              </G>

              <G transform="translate(450,360)">
                <Rect x="0" y="0" width="40" height="38" fill="#FFFFFF" stroke="#DC2626" strokeWidth={2} />
                <Line x1="10" y1="0" x2="10" y2="38" stroke="#94A3B8" strokeWidth={1.5} />
                <Line x1="20" y1="0" x2="20" y2="38" stroke="#94A3B8" strokeWidth={1.5} />
                <Line x1="30" y1="0" x2="30" y2="38" stroke="#94A3B8" strokeWidth={1.5} />
                <Rect x="-22" y="0" width="22" height="38" fill="#9333EA" stroke="#FFFFFF" strokeWidth={1} />
                <SvgText x="-11" y="24" fill="#FFFFFF" fontSize="10" fontWeight="700" textAnchor="middle">LIFT</SvgText>
              </G>

              {/* Red Wing Letters on Corridors */}
              <SvgText x="325" y="210" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">A</SvgText>
              <SvgText x="520" y="145" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">B</SvgText>
              <SvgText x="715" y="305" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">C</SvgText>
              <SvgText x="560" y="435" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">D</SvgText>
              <SvgText x="195" y="405" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">E</SvgText>

              {/* Wing E Sector Labels */}
              <SvgText x="135" y="325" fill="#FFFFFF" fontSize="10" fontWeight="700">Drawing Hall</SvgText>
              <SvgText x="215" y="335" fill="#FFFFFF" fontSize="10" fontWeight="700">Student Activity</SvgText>
              <SvgText x="215" y="475" fill="#FFFFFF" fontSize="10" fontWeight="700">Admission Cell</SvgText>
              <SvgText x="110" y="465" fill="#FFFFFF" fontSize="10" fontWeight="700">Conference Hall</SvgText>

              {/* Red EXIT markers */}
              <SvgText x="300" y="235" fill="#DC2626" fontSize="12" fontWeight="800" transform="rotate(-55 300 235)">EXIT ➔</SvgText>
              <SvgText x="715" y="260" fill="#DC2626" fontSize="12" fontWeight="800" transform="rotate(90 715 260)">EXIT ➔</SvgText>
              <SvgText x="430" y="420" fill="#DC2626" fontSize="12" fontWeight="800">⬅ EXIT</SvgText>

              {/* Navigation Graph Edges */}
              {floorEdges.map(({ from, to }, index) => (
                <Line key={`edge-${index}`} x1={toX(from.position.x)} y1={toY(from.position.y)} x2={toX(to.position.x)} y2={toY(to.position.y)} stroke="#3B82F6" strokeWidth={3} strokeDasharray="6 4" />
              ))}

              {/* Interactive Location Pins */}
              {floorLocations.map((location) => {
                const x = toX(location.position.x);
                const y = toY(location.position.y);
                const selected = selectedLocation?.id === location.id;
                return (
                  <G key={location.id} onPress={() => setSelectedLocation(location)}>
                    {selected && <Circle cx={x} cy={y} r={22} fill={TYPE_COLORS[location.type]} opacity={0.25} />}
                    <Circle cx={x} cy={y} r={selected ? 10 : 7} fill={TYPE_COLORS[location.type]} stroke="#FFFFFF" strokeWidth={2} />
                    <SvgText x={x} y={y - 12} fill="#0F172A" fontSize="10" fontWeight="700" textAnchor="middle">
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
