import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  PanResponder,
  LayoutChangeEvent,
  Animated,
} from 'react-native';
import {
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  LocateFixed,
  MapPin,
  Navigation,
  ArrowRight,
  X,
  Compass,
} from 'lucide-react-native';
import Svg, {
  Circle,
  G,
  Image as SvgImage,
  Line,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { colors, radius, spacing, typography } from '@/src/theme';
import { getLocationTypeLabel } from '@/src/utils/search';
import type { Location, LocationType, GraphNode } from '@/src/types';

const SIT_4TH_FLOOR_IMAGE = require('@/assets/images/sit_fourth_floor_new.png');

export const MAP_WIDTH = 758;
export const MAP_HEIGHT = 707;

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

export interface DroppedPin {
  id: string;
  name: string;
  floor: number;
  position: { x: number; y: number };
  nearestLocation?: Location;
}

interface InteractiveMapProps {
  floor: number;
  locations: Location[];
  floorEdges: Array<{ from: GraphNode; to: GraphNode }>;
  selectedLocation: Location | null;
  onSelectLocation: (loc: Location | null) => void;
  droppedPin: DroppedPin | null;
  onDropPin: (pin: DroppedPin | null) => void;
  height?: number | string;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onNavigate: (loc: Location) => void;
}

export function InteractiveMap({
  floor,
  locations,
  floorEdges,
  selectedLocation,
  onSelectLocation,
  droppedPin,
  onDropPin,
  height = 380,
  isFullscreen = false,
  onToggleFullscreen,
  onNavigate,
}: InteractiveMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [containerLayout, setContainerLayout] = useState({ width: 380, height: typeof height === 'number' ? height : 380 });

  // Refs for tracking gestures in PanResponder without stale closures
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const layoutRef = useRef(containerLayout);
  const initialPan = useRef({ x: 0, y: 0 });
  const initialPinchDist = useRef(0);
  const initialPinchZoom = useRef(1);
  const isPinching = useRef(false);
  const touchStartTime = useRef(0);

  // Sync refs with state
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  useEffect(() => {
    layoutRef.current = containerLayout;
  }, [containerLayout]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    if (width > 0 && h > 0) {
      setContainerLayout({ width, height: h });
    }
  };

  const handleTap = (tapX: number, tapY: number) => {
    const { width: cWidth, height: cHeight } = layoutRef.current;
    const curZoom = zoomRef.current;
    const curPan = panRef.current;

    const vWidth = MAP_WIDTH / curZoom;
    const vHeight = MAP_HEIGHT / curZoom;
    const vX = (MAP_WIDTH - vWidth) / 2 + curPan.x;
    const vY = (MAP_HEIGHT - vHeight) / 2 + curPan.y;

    const svgX = vX + (tapX / (cWidth || 380)) * vWidth;
    const svgY = vY + (tapY / (cHeight || 380)) * vHeight;

    const pctX = Math.max(2, Math.min(98, Number(((svgX / MAP_WIDTH) * 100).toFixed(1))));
    const pctY = Math.max(2, Math.min(98, Number(((svgY / MAP_HEIGHT) * 100).toFixed(1))));

    // Find if tapped directly near an existing room on this floor (within ~4.5%)
    let closest: Location | null = null;
    let minDist = Infinity;

    for (const loc of locations) {
      if (loc.floor !== floor) continue;
      const d = Math.hypot(loc.position.x - pctX, loc.position.y - pctY);
      if (d < minDist) {
        minDist = d;
        closest = loc;
      }
    }

    if (closest && minDist < 4.5) {
      onSelectLocation(closest);
      onDropPin(null);
      return;
    }

    // Drop a custom pin at the tapped location
    const pin: DroppedPin = {
      id: `pin-${Math.round(pctX)}-${Math.round(pctY)}`,
      name: closest ? `Point near ${closest.name}` : `Pinned Point (${pctX}%, ${pctY}%)`,
      floor,
      position: { x: pctX, y: pctY },
      nearestLocation: closest || undefined,
    };
    onDropPin(pin);
    onSelectLocation(null);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return Math.abs(gestureState.dx) > 2 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: (evt) => {
          touchStartTime.current = Date.now();
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            isPinching.current = true;
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            initialPinchDist.current = Math.hypot(dx, dy);
            initialPinchZoom.current = zoomRef.current;
          } else {
            isPinching.current = false;
            initialPinchDist.current = 0;
            initialPan.current = { ...panRef.current };
          }
        },
        onPanResponderMove: (evt, gestureState) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            // Multi-touch pinch zoom
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            const currentDist = Math.hypot(dx, dy);
            if (!isPinching.current || initialPinchDist.current === 0) {
              isPinching.current = true;
              initialPinchDist.current = currentDist;
              initialPinchZoom.current = zoomRef.current;
            } else if (initialPinchDist.current > 0) {
              const scale = currentDist / initialPinchDist.current;
              const nextZoom = Math.min(4.5, Math.max(0.6, Number((initialPinchZoom.current * scale).toFixed(3))));
              zoomRef.current = nextZoom;
              setZoom(nextZoom);
            }
          } else if (touches.length === 1 && isPinching.current) {
            // Switched from pinch to pan
            isPinching.current = false;
            initialPinchDist.current = 0;
            initialPan.current = { ...panRef.current };
          } else if (!isPinching.current) {
            // Single finger pan / drag
            const { width: cW, height: cH } = layoutRef.current;
            const curZoom = zoomRef.current;
            const scaleX = (MAP_WIDTH / (cW || 380)) / curZoom;
            const scaleY = (MAP_HEIGHT / (cH || 380)) / curZoom;

            const nextX = initialPan.current.x - gestureState.dx * scaleX;
            const nextY = initialPan.current.y - gestureState.dy * scaleY;

            // Bounded limits
            const maxPanX = (MAP_WIDTH * 0.85) / curZoom;
            const maxPanY = (MAP_HEIGHT * 0.85) / curZoom;
            const clampedX = Math.max(-maxPanX, Math.min(maxPanX, nextX));
            const clampedY = Math.max(-maxPanY, Math.min(maxPanY, nextY));

            panRef.current = { x: clampedX, y: clampedY };
            setPan({ x: clampedX, y: clampedY });
          }
        },
        onPanResponderRelease: (evt, gestureState) => {
          const elapsed = Date.now() - touchStartTime.current;
          const moved = Math.hypot(gestureState.dx, gestureState.dy);

          if (!isPinching.current && moved < 8 && elapsed < 350) {
            handleTap(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
          }
          isPinching.current = false;
          initialPinchDist.current = 0;
        },
      }),
    [floor, locations, onDropPin, onSelectLocation]
  );

  const toX = (val: number) => (val / 100) * MAP_WIDTH;
  const toY = (val: number) => (val / 100) * MAP_HEIGHT;

  const vWidth = MAP_WIDTH / zoom;
  const vHeight = MAP_HEIGHT / zoom;
  const vX = (MAP_WIDTH - vWidth) / 2 + pan.x;
  const vY = (MAP_HEIGHT - vHeight) / 2 + pan.y;

  const handleZoomIn = () => {
    const next = Math.min(zoom + 0.3, 3.8);
    setZoom(next);
    zoomRef.current = next;
  };

  const handleZoomOut = () => {
    const next = Math.max(zoom - 0.3, 0.65);
    setZoom(next);
    zoomRef.current = next;
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
  };

  // Active target for navigation: supports both room selection and arbitrary custom dropped pins
  const navDestination: Location | null = useMemo(() => {
    if (selectedLocation) return selectedLocation;
    if (droppedPin) {
      if (droppedPin.nearestLocation) {
        return {
          ...droppedPin.nearestLocation,
          name: `Pinned Location (Near ${droppedPin.nearestLocation.name})`,
          position: droppedPin.position,
        };
      }
      return {
        id: droppedPin.id,
        name: droppedPin.name,
        floor: droppedPin.floor,
        wing: 'C',
        type: 'other',
        position: droppedPin.position,
        description: `Pinned Location on Floor ${droppedPin.floor}`,
      };
    }
    return null;
  }, [selectedLocation, droppedPin]);

  return (
    <View style={[styles.container, isFullscreen && styles.fullscreenContainer]}>
      {/* Interactive Map Viewport with PanResponder */}
      <View
        style={[styles.viewport, { height: isFullscreen ? '100%' : height }]}
        onLayout={onLayout}
        {...panResponder.panHandlers}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`${vX} ${vY} ${vWidth} ${vHeight}`}
        >
          {/* Floor Plan Background Image */}
          <SvgImage
            href={SIT_4TH_FLOOR_IMAGE}
            x="0"
            y="0"
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Navigation Corridor Edges */}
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
              opacity={0.75}
            />
          ))}

          {/* Location Pins */}
          {locations
            .filter((l) => l.floor === floor)
            .map((location) => {
              const x = toX(location.position.x);
              const y = toY(location.position.y);
              const selected = selectedLocation?.id === location.id;
              const pinColor = TYPE_COLORS[location.type] || colors.primary[500];

              return (
                <G
                  key={location.id}
                  onPress={() => {
                    onSelectLocation(location);
                    onDropPin(null);
                  }}
                >
                  {selected && (
                    <Circle
                      cx={x}
                      cy={y}
                      r={28}
                      fill={pinColor}
                      opacity={0.35}
                    />
                  )}
                  <Circle
                    cx={x}
                    cy={y}
                    r={selected ? 13 : 9}
                    fill={pinColor}
                    stroke="#FFFFFF"
                    strokeWidth={selected ? 3.5 : 2.5}
                  />
                  <Rect
                    x={x - 26}
                    y={y - 24}
                    width={52}
                    height={16}
                    fill="rgba(15, 23, 42, 0.9)"
                    rx={4}
                  />
                  <SvgText
                    x={x}
                    y={y - 12}
                    fill="#FFFFFF"
                    fontSize="10"
                    fontWeight="800"
                    textAnchor="middle"
                  >
                    {location.id}
                  </SvgText>
                </G>
              );
            })}

          {/* Dropped Custom Pin (Google Maps Style) */}
          {droppedPin && droppedPin.floor === floor && (
            <G>
              {/* Outer pulsing ring */}
              <Circle
                cx={toX(droppedPin.position.x)}
                cy={toY(droppedPin.position.y)}
                r={26}
                fill="#EF4444"
                opacity={0.32}
              />
              {/* Pin marker base */}
              <Circle
                cx={toX(droppedPin.position.x)}
                cy={toY(droppedPin.position.y)}
                r={13}
                fill="#DC2626"
                stroke="#FFFFFF"
                strokeWidth={3.5}
              />
              {/* Center dot */}
              <Circle
                cx={toX(droppedPin.position.x)}
                cy={toY(droppedPin.position.y)}
                r={4}
                fill="#FFFFFF"
              />
              {/* Tooltip badge */}
              <Rect
                x={toX(droppedPin.position.x) - 46}
                y={toY(droppedPin.position.y) - 34}
                width={92}
                height={20}
                fill="#0F172A"
                rx={5}
              />
              <SvgText
                x={toX(droppedPin.position.x)}
                y={toY(droppedPin.position.y) - 20}
                fill="#FFFFFF"
                fontSize="10"
                fontWeight="800"
                textAnchor="middle"
              >
                📍 Dropped Pin
              </SvgText>
            </G>
          )}
        </Svg>

        {/* Floating Google Maps-Style Controls */}
        <View style={styles.floatingControls}>
          <Pressable style={styles.controlBtn} onPress={handleZoomIn} accessibilityLabel="Zoom in">
            <Plus color={colors.textPrimary} size={18} />
          </Pressable>
          <View style={styles.controlDivider} />
          <Pressable style={styles.controlBtn} onPress={handleZoomOut} accessibilityLabel="Zoom out">
            <Minus color={colors.textPrimary} size={18} />
          </Pressable>
          <View style={styles.controlDivider} />
          <Pressable style={styles.controlBtn} onPress={handleReset} accessibilityLabel="Center map">
            <LocateFixed color={colors.primary[500]} size={18} />
          </Pressable>
          {onToggleFullscreen && (
            <>
              <View style={styles.controlDivider} />
              <Pressable
                style={[styles.controlBtn, isFullscreen && styles.controlBtnActive]}
                onPress={onToggleFullscreen}
                accessibilityLabel={isFullscreen ? 'Exit full screen' : 'Full screen map'}
              >
                {isFullscreen ? (
                  <Minimize2 color={colors.primary[600]} size={18} />
                ) : (
                  <Maximize2 color={colors.textPrimary} size={18} />
                )}
              </Pressable>
            </>
          )}
        </View>

        {/* Gesture Hint Pill */}
        <View style={styles.gestureHintPill}>
          <Compass color={colors.primary[600]} size={12} />
          <Text style={styles.gestureHintText}>
            Pinch to zoom · Drag to pan · Tap to pin
          </Text>
        </View>
      </View>

      {/* Floating Pin / Room Action Card (Google Maps Style) */}
      {(selectedLocation || droppedPin) && (
        <View style={styles.floatingActionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardIconBox}>
              <MapPin color={droppedPin ? '#DC2626' : colors.primary[500]} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {droppedPin ? 'Pinned Location' : selectedLocation?.name}
              </Text>
              <Text style={styles.cardSubtitle} numberOfLines={1}>
                {droppedPin
                  ? `Near ${droppedPin.nearestLocation?.name || 'Corridor'} · Floor ${droppedPin.floor}`
                  : `${getLocationTypeLabel(selectedLocation?.type || 'classroom')} · Floor ${selectedLocation?.floor} · Wing ${selectedLocation?.wing}`}
              </Text>
            </View>
            <Pressable
              style={styles.cardCloseBtn}
              onPress={() => {
                onSelectLocation(null);
                onDropPin(null);
              }}
            >
              <X color={colors.neutral[400]} size={18} />
            </Pressable>
          </View>

          {navDestination && (
            <Pressable
              style={styles.navigateBtn}
              onPress={() => onNavigate(navDestination)}
              accessibilityRole="button"
              accessibilityLabel={droppedPin ? 'Mark and navigate to pin' : `Navigate to ${navDestination.id}`}
            >
              <Navigation color="#FFFFFF" size={18} />
              <Text style={styles.navigateBtnText}>
                {droppedPin ? 'Mark & Navigate to Pin' : `Navigate to ${navDestination.id}`}
              </Text>
              <ArrowRight color="#FFFFFF" size={16} />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  fullscreenContainer: {
    flex: 1,
    borderRadius: radius.none,
    backgroundColor: '#0F172A',
  },
  viewport: {
    width: '100%',
    position: 'relative',
    backgroundColor: '#0F172A',
    overflow: 'hidden',
  },
  floatingControls: {
    position: 'absolute',
    right: spacing[12],
    top: spacing[12],
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: radius.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    overflow: 'hidden',
  },
  controlBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnActive: {
    backgroundColor: colors.primary[50],
  },
  controlDivider: {
    height: 1,
    backgroundColor: colors.neutral[200],
  },
  gestureHintPill: {
    position: 'absolute',
    bottom: spacing[8],
    alignSelf: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[4],
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  gestureHintText: {
    ...typography.caption,
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '600',
  },
  floatingActionCard: {
    position: 'absolute',
    bottom: spacing[12],
    left: spacing[12],
    right: spacing[12],
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing[16],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    zIndex: 20,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    marginBottom: spacing[12],
  },
  cardIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    ...typography.title,
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  cardCloseBtn: {
    padding: spacing[4],
  },
  navigateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[8],
    backgroundColor: colors.primary[600],
    paddingVertical: spacing[12],
    borderRadius: radius.md,
  },
  navigateBtnText: {
    ...typography.button,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
