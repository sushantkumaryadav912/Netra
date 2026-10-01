import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Layers, Maximize2, Minimize2, ZoomIn, ZoomOut, Locate } from 'lucide-react-native';
import Svg, { Rect, Circle, Line, Text as SvgText, G } from 'react-native-svg';
import { Card, Badge, IconButton } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { colors, typography, spacing, radius } from '@/src/theme';
import type { Location, LocationType } from '@/src/types';

const SCALE = 9;
const ORIGIN_X = 0;
const ORIGIN_Y = -10;
const VIEW_WIDTH = 900;
const VIEW_HEIGHT = 500;

const TYPE_COLORS: Record<LocationType, string> = {
  classroom: colors.primary[500],
  lab: colors.accent[500],
  office: colors.neutral[600],
  faculty_room: colors.neutral[600],
  washroom: colors.neutral[400],
  staircase: colors.warning[500],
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

export default function MapScreen() {
  const provider = getMapDataProvider();
  const floors = provider.getFloors();
  const allLocations = provider.getLocations();
  const graph = provider.getGraph();
  const [selectedFloor, setSelectedFloor] = useState(4);
  const [zoom, setZoom] = useState(1);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [activeFilter, setActiveFilter] = useState<LocationType | null>(null);

  const floorLocations = useMemo(() => {
    let locs = allLocations.filter((l) => l.floor === selectedFloor);
    if (activeFilter) {
      locs = locs.filter((l) => l.type === activeFilter);
    }
    return locs;
  }, [allLocations, selectedFloor, activeFilter]);

  const floorEdges = useMemo(() => {
    const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
    return graph.edges
      .filter((e) => {
        const n1 = nodeMap.get(e.from);
        const n2 = nodeMap.get(e.to);
        return n1?.floor === selectedFloor && n2?.floor === selectedFloor;
      })
      .map((e) => {
        const n1 = nodeMap.get(e.from)!;
        const n2 = nodeMap.get(e.to)!;
        return { x1: n1.position.x, y1: n1.position.y, x2: n2.position.x, y2: n2.position.y };
      });
  }, [graph, selectedFloor]);

  const toScreenX = (x: number) => (x - ORIGIN_X) * SCALE * zoom + 20;
  const toScreenY = (y: number) => (y - ORIGIN_Y) * SCALE * zoom + 20;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Floor Map</Text>
        <View style={styles.floorSwitcher}>
          {floors.map((floor) => (
            <Pressable
              key={floor.id}
              style={[
                styles.floorButton,
                selectedFloor === floor.number && styles.floorButtonActive,
              ]}
              onPress={() => {
                setSelectedFloor(floor.number);
                setSelectedLocation(null);
              }}
            >
              <Text
                style={[
                  styles.floorButtonText,
                  selectedFloor === floor.number && styles.floorButtonTextActive,
                ]}
              >
                F{floor.number}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.mapContainer}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <Rect x={0} y={0} width={VIEW_WIDTH} height={VIEW_HEIGHT} fill={colors.neutral[50]} />

          <Rect
            x={toScreenX(3)}
            y={toScreenY(-5)}
            width={55 * SCALE * zoom}
            height={42 * SCALE * zoom}
            fill={colors.surface}
            stroke={colors.border}
            strokeWidth={2}
            rx={8}
          />

          {floorEdges.map((edge, i) => (
            <Line
              key={`edge-${i}`}
              x1={toScreenX(edge.x1)}
              y1={toScreenY(edge.y1)}
              x2={toScreenX(edge.x2)}
              y2={toScreenY(edge.y2)}
              stroke={colors.neutral[200]}
              strokeWidth={2}
              strokeDasharray="4 4"
            />
          ))}

          {floorLocations.map((loc) => {
            const cx = toScreenX(loc.position.x);
            const cy = toScreenY(loc.position.y);
            const color = TYPE_COLORS[loc.type] || colors.neutral[500];
            const isSelected = selectedLocation?.id === loc.id;
            return (
              <G key={loc.id} onPress={() => setSelectedLocation(loc)}>
                <Circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 16 : 10}
                  fill={color}
                  stroke={isSelected ? colors.primary[800] : colors.surface}
                  strokeWidth={isSelected ? 3 : 2}
                  opacity={0.9}
                />
                {(loc.type === 'classroom' || loc.type === 'lab' || loc.type === 'library' || loc.type === 'cafeteria' || loc.type === 'auditorium') && (
                  <SvgText
                    x={cx}
                    y={cy + 4}
                    fontSize={9}
                    fill={colors.textInverse}
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {loc.id.replace('CSE-LAB-', 'L')}
                  </SvgText>
                )}
              </G>
            );
          })}
        </Svg>

        <View style={styles.zoomControls}>
          <IconButton onPress={() => setZoom((z) => Math.min(z + 0.2, 2))} icon={<ZoomIn color={colors.textPrimary} size={20} />} size={40} />
          <IconButton onPress={() => setZoom((z) => Math.max(z - 0.2, 0.5))} icon={<ZoomOut color={colors.textPrimary} size={20} />} size={40} />
          <IconButton onPress={() => setZoom(1)} icon={<Locate color={colors.textPrimary} size={20} />} size={40} />
        </View>
      </View>

      <View style={styles.legend}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.legendItems}>
            {(['classroom', 'lab', 'library', 'cafeteria', 'staircase', 'lift', 'entrance', 'washroom'] as LocationType[]).map((type) => (
              <Pressable
                key={type}
                style={[styles.legendItem, activeFilter === type && styles.legendItemActive]}
                onPress={() => setActiveFilter(activeFilter === type ? null : type)}
              >
                <View style={[styles.legendDot, { backgroundColor: TYPE_COLORS[type] }]} />
                <Text style={styles.legendText}>{getLocationTypeLabel(type)}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      {selectedLocation && (
        <View style={styles.locationCard}>
          <Card>
            <View style={styles.locationCardContent}>
              <View style={styles.locationCardInfo}>
                <Text style={styles.locationName}>{selectedLocation.name}</Text>
                <Text style={styles.locationSubtitle}>
                  {getLocationTypeLabel(selectedLocation.type)} · {formatLocationSubtitle(selectedLocation)}
                </Text>
              </View>
              <Badge label={getLocationTypeLabel(selectedLocation.type)} variant="primary" />
            </View>
          </Card>
        </View>
      )}
    </SafeAreaView>
  );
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
    paddingBottom: spacing[12],
  },
  headerTitle: {
    ...typography.heading2,
    color: colors.textPrimary,
  },
  floorSwitcher: {
    flexDirection: 'row',
    gap: spacing[4],
    backgroundColor: colors.neutral[100],
    borderRadius: radius.md,
    padding: spacing[4],
  },
  floorButton: {
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: radius.sm,
  },
  floorButtonActive: {
    backgroundColor: colors.primary[500],
  },
  floorButtonText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  floorButtonTextActive: {
    color: colors.textInverse,
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: spacing[12],
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomControls: {
    position: 'absolute',
    right: spacing[12],
    bottom: spacing[12],
    gap: spacing[8],
  },
  legend: {
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
  },
  legendItems: {
    flexDirection: 'row',
    gap: spacing[8],
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[4],
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  legendItemActive: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  locationCard: {
    paddingHorizontal: spacing[12],
    paddingBottom: spacing[12],
  },
  locationCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationCardInfo: {
    flex: 1,
  },
  locationName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  locationSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
});
