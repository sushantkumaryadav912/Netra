import { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Search,
  MapPin,
  Navigation,
  ChevronRight,
  ArrowLeft,
  Clock,
  Route as RouteIcon,
  Play,
  X,
  CheckCircle,
  Camera,
  ScanLine,
} from 'lucide-react-native';
import { Card, Badge, Button, IconButton } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { searchLocations, getLocationTypeLabel, formatLocationSubtitle } from '@/src/utils/search';
import { findRoute, findNearestNode } from '@/src/utils/astar';
import { useNavigationStore } from '@/src/store/navigationStore';
import { useHistoryStore } from '@/src/store/historyStore';
import { colors, typography, spacing, radius, shadows } from '@/src/theme';
import type { Location, Route } from '@/src/types';

type NavStep = 'search' | 'preview' | 'localize' | 'confirm' | 'navigating' | 'arrived';

export default function NavigateScreen() {
  const params = useLocalSearchParams<{ destinationId?: string }>();
  const provider = getMapDataProvider();
  const allLocations = useMemo(() => provider.getLocations(), []);
  const graph = useMemo(() => provider.getGraph(), []);

  const { selectedDestination, currentRoute, isNavigating, hasArrived, setDestination, setRoute, startNavigation, stopNavigation, setArrived, reset } = useNavigationStore();
  const addHistoryEntry = useHistoryStore((s) => s.addEntry);

  const [step, setStep] = useState<NavStep>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [route, setLocalRoute] = useState<Route | null>(null);
  const [localizeResult, setLocalizeResult] = useState<{ floor: number; wing: string; landmark: string; confidence: number } | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (params.destinationId) {
      const loc = provider.getLocationById(params.destinationId);
      if (loc) {
        setDestination(loc);
        calculateRoute(loc);
        setStep('preview');
      }
    }
  }, [params.destinationId]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchLocations(allLocations, searchQuery, 10);
  }, [searchQuery, allLocations]);

  const calculateRoute = (destination: Location) => {
    const startNode = graph.nodes.find((n) => n.type === 'entrance' && n.floor === destination.floor);
    const destNode = graph.nodes.find((n) => n.locationId === destination.id);
    if (startNode && destNode) {
      const r = findRoute(graph, startNode.id, destNode.id);
      if (r) {
        setRoute(r);
        setLocalRoute(r);
      }
    }
  };

  const handleSelectDestination = (location: Location) => {
    setDestination(location);
    setSearchQuery('');
    calculateRoute(location);
    setStep('preview');
  };

  const handleStartNavigation = () => {
    startNavigation();
    setStep('navigating');
  };

  const handleScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setLocalizeResult({
        floor: 4,
        wing: 'C',
        landmark: 'C403',
        confidence: 0.94,
      });
      setStep('confirm');
    }, 2000);
  };

  const handleConfirmLocation = () => {
    setStep('navigating');
    startNavigation();
  };

  const handleArrived = () => {
    setArrived();
    setStep('arrived');
    if (selectedDestination) {
      addHistoryEntry({
        destinationId: selectedDestination.id,
        destinationName: selectedDestination.name,
        destinationType: selectedDestination.type,
        distance: route?.distance,
        duration: route?.estimatedTime,
      });
    }
  };

  const handleReset = () => {
    reset();
    setStep('search');
    setSearchQuery('');
    setLocalRoute(null);
    setLocalizeResult(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      {step === 'search' && (
        <SearchStep
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          searchResults={searchResults}
          onSelect={handleSelectDestination}
        />
      )}

      {step === 'preview' && selectedDestination && route && (
        <PreviewStep
          destination={selectedDestination}
          route={route}
          onStart={handleStartNavigation}
          onScan={() => setStep('localize')}
          onBack={handleReset}
        />
      )}

      {step === 'localize' && (
        <LocalizeStep
          isScanning={isScanning}
          onScan={handleScan}
          onSkip={() => setStep('preview')}
        />
      )}

      {step === 'confirm' && localizeResult && (
        <ConfirmLocationStep
          result={localizeResult}
          onConfirm={handleConfirmLocation}
          onRescan={() => {
            setLocalizeResult(null);
            setStep('localize');
          }}
        />
      )}

      {step === 'navigating' && selectedDestination && route && (
        <NavigatingStep
          destination={selectedDestination}
          route={route}
          onArrived={handleArrived}
          onCancel={handleReset}
        />
      )}

      {step === 'arrived' && selectedDestination && (
        <ArrivedStep destination={selectedDestination} onDone={handleReset} />
      )}
    </SafeAreaView>
  );
}

function SearchStep({ searchQuery, setSearchQuery, searchResults, onSelect }: {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  searchResults: ReturnType<typeof searchLocations>;
  onSelect: (loc: Location) => void;
}) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Where do you want to go?</Text>
      <View style={styles.searchInputWrapper}>
        <Search color={colors.textTertiary} size={20} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search classroom or place..."
          placeholderTextColor={colors.textTertiary}
          autoFocus
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <X color={colors.textTertiary} size={18} />
          </Pressable>
        )}
      </View>

      {searchQuery.trim() === '' ? (
        <View style={styles.popularContainer}>
          <Text style={styles.sectionLabel}>Popular Destinations</Text>
          {[
            { id: 'C404', name: 'Classroom C404', type: 'classroom' },
            { id: 'CSE-LAB-3', name: 'CSE Lab 3', type: 'lab' },
            { id: 'LIB-4F', name: 'Library Reading Hall', type: 'library' },
            { id: 'CAF-4F', name: 'Cafeteria 4th Floor', type: 'cafeteria' },
          ].map((item) => {
            const loc = getMapDataProvider().getLocationById(item.id);
            if (!loc) return null;
            return (
              <Pressable key={item.id} style={styles.resultItem} onPress={() => onSelect(loc)}>
                <View style={styles.resultIcon}>
                  <MapPin color={colors.primary[500]} size={18} />
                </View>
                <View style={styles.resultInfo}>
                  <Text style={styles.resultName}>{loc.name}</Text>
                  <Text style={styles.resultSubtitle}>
                    {getLocationTypeLabel(loc.type)} · {formatLocationSubtitle(loc)}
                  </Text>
                </View>
                <ChevronRight color={colors.neutral[400]} size={20} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <ScrollView style={styles.resultsList} showsVerticalScrollIndicator={false}>
          {searchResults.length === 0 ? (
            <Text style={styles.noResults}>No locations found.</Text>
          ) : (
            searchResults.map((result) => (
              <Pressable
                key={result.location.id}
                style={styles.resultItem}
                onPress={() => onSelect(result.location)}
              >
                <View style={styles.resultIcon}>
                  <MapPin color={colors.primary[500]} size={18} />
                </View>
                <View style={styles.resultInfo}>
                  <Text style={styles.resultName}>{result.location.name}</Text>
                  <Text style={styles.resultSubtitle}>
                    {getLocationTypeLabel(result.location.type)} · {formatLocationSubtitle(result.location)}
                  </Text>
                </View>
                <ChevronRight color={colors.neutral[400]} size={20} />
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function PreviewStep({ destination, route, onStart, onScan, onBack }: {
  destination: Location;
  route: Route;
  onStart: () => void;
  onScan: () => void;
  onBack: () => void;
}) {
  return (
    <ScrollView style={styles.stepContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.previewHeader}>
        <IconButton onPress={onBack} icon={<ArrowLeft color={colors.textPrimary} size={22} />} />
        <Text style={styles.stepTitle}>Route Preview</Text>
        <View style={{ width: 44 }} />
      </View>

      <Card style={styles.previewCard}>
        <View style={styles.previewDestination}>
          <View style={styles.previewDestIcon}>
            <MapPin color={colors.primary[500]} size={24} />
          </View>
          <View>
            <Text style={styles.previewLabel}>Destination</Text>
            <Text style={styles.previewDestName}>{destination.name}</Text>
            <Text style={styles.previewDestMeta}>
              {getLocationTypeLabel(destination.type)} · {formatLocationSubtitle(destination)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.routeStats}>
        <View style={styles.routeStat}>
          <RouteIcon color={colors.primary[500]} size={20} />
          <Text style={styles.routeStatValue}>{route.distance}m</Text>
          <Text style={styles.routeStatLabel}>Distance</Text>
        </View>
        <View style={styles.routeStatDivider} />
        <View style={styles.routeStat}>
          <Clock color={colors.accent[500]} size={20} />
          <Text style={styles.routeStatValue}>~{route.estimatedTime}s</Text>
          <Text style={styles.routeStatLabel}>Est. time</Text>
        </View>
      </View>

      <View style={styles.waypointsContainer}>
        <Text style={styles.sectionLabel}>Waypoints</Text>
        {route.waypoints.map((wp, i) => (
          <View key={wp.nodeId} style={styles.waypointItem}>
            <View style={styles.waypointConnector}>
              <View style={[styles.waypointDot, i === 0 && styles.waypointDotStart, i === route.waypoints.length - 1 && styles.waypointDotEnd]} />
              {i < route.waypoints.length - 1 && <View style={styles.waypointLine} />}
            </View>
            <Text style={styles.waypointLabel}>{wp.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.previewActions}>
        <Button label="Start AR Navigation" onPress={onStart} fullWidth size="lg" icon={<Play color={colors.textInverse} size={18} />} />
        <Button label="Scan My Location First" onPress={onScan} variant="outline" fullWidth size="md" />
      </View>
    </ScrollView>
  );
}

function LocalizeStep({ isScanning, onScan, onSkip }: {
  isScanning: boolean;
  onScan: () => void;
  onSkip: () => void;
}) {
  return (
    <View style={styles.localizeContainer}>
      <Text style={styles.stepTitle}>Scan Your Surroundings</Text>
      <Text style={styles.localizeSubtitle}>
        Point your camera at a room number, sign, or landmark. We'll figure out where you are.
      </Text>

      <View style={styles.cameraPlaceholder}>
        {isScanning ? (
          <>
            <ScanLine color={colors.primary[500]} size={48} />
            <Text style={styles.scanningText}>Scanning...</Text>
            <View style={styles.scanningBar} />
          </>
        ) : (
          <>
            <Camera color={colors.neutral[400]} size={64} />
            <Text style={styles.cameraText}>Camera preview</Text>
            <Text style={styles.cameraHint}>Tap "Start Scan" to begin</Text>
          </>
        )}
      </View>

      <View style={styles.localizeActions}>
        <Button
          label={isScanning ? 'Scanning...' : 'Start Scan'}
          onPress={onScan}
          loading={isScanning}
          fullWidth
          size="lg"
        />
        <Button label="Skip" onPress={onSkip} variant="ghost" fullWidth size="md" />
      </View>
    </View>
  );
}

function ConfirmLocationStep({ result, onConfirm, onRescan }: {
  result: { floor: number; wing: string; landmark: string; confidence: number };
  onConfirm: () => void;
  onRescan: () => void;
}) {
  return (
    <View style={styles.confirmContainer}>
      <View style={styles.confirmIcon}>
        <CheckCircle color={colors.success[500]} size={64} />
      </View>
      <Text style={styles.stepTitle}>We think you're here:</Text>
      <Card style={styles.confirmCard}>
        <View style={styles.confirmRow}>
          <Text style={styles.confirmLabel}>Floor</Text>
          <Text style={styles.confirmValue}>{result.floor}</Text>
        </View>
        <View style={styles.confirmDivider} />
        <View style={styles.confirmRow}>
          <Text style={styles.confirmLabel}>Wing</Text>
          <Text style={styles.confirmValue}>{result.wing}</Text>
        </View>
        <View style={styles.confirmDivider} />
        <View style={styles.confirmRow}>
          <Text style={styles.confirmLabel}>Near</Text>
          <Text style={styles.confirmValue}>{result.landmark}</Text>
        </View>
        <View style={styles.confirmDivider} />
        <View style={styles.confirmRow}>
          <Text style={styles.confirmLabel}>Confidence</Text>
          <Badge label={`${(result.confidence * 100).toFixed(0)}%`} variant="success" />
        </View>
      </Card>
      <View style={styles.confirmActions}>
        <Button label="This is correct" onPress={onConfirm} fullWidth size="lg" />
        <Button label="Scan again" onPress={onRescan} variant="outline" fullWidth size="md" />
      </View>
    </View>
  );
}

function NavigatingStep({ destination, route, onArrived, onCancel }: {
  destination: Location;
  route: Route;
  onArrived: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={styles.navigatingContainer}>
      <View style={styles.navHeader}>
        <View style={styles.navDestinationInfo}>
          <Text style={styles.navDestinationLabel}>Navigating to</Text>
          <Text style={styles.navDestinationName}>{destination.name}</Text>
        </View>
        <Badge label={`${route.distance}m`} variant="primary" size="md" />
      </View>

      <View style={styles.navMapPlaceholder}>
        <Navigation color={colors.primary[500]} size={64} />
        <Text style={styles.navMapText}>AR + 2D Navigation View</Text>
        <Text style={styles.navMapHint}>Unity AR integration will appear here</Text>
      </View>

      <View style={styles.navInstructions}>
        <Text style={styles.navNextInstruction}>Follow the route</Text>
        <Text style={styles.navDistanceRemaining}>~{route.distance}m remaining</Text>
      </View>

      <View style={styles.navWaypoints}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {route.waypoints.map((wp, i) => (
            <View key={wp.nodeId} style={styles.navWaypointChip}>
              <Text style={styles.navWaypointText}>{wp.label}</Text>
              {i < route.waypoints.length - 1 && <ChevronRight color={colors.neutral[400]} size={16} />}
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.navActions}>
        <Button label="I've Arrived" onPress={onArrived} variant="success" fullWidth size="lg" />
        <Button label="Cancel Navigation" onPress={onCancel} variant="ghost" fullWidth size="md" />
      </View>
    </View>
  );
}

function ArrivedStep({ destination, onDone }: {
  destination: Location;
  onDone: () => void;
}) {
  return (
    <View style={styles.arrivedContainer}>
      <View style={styles.arrivedIcon}>
        <CheckCircle color={colors.success[500]} size={80} />
      </View>
      <Text style={styles.arrivedTitle}>You've arrived!</Text>
      <Text style={styles.arrivedDestination}>{destination.name}</Text>
      <Text style={styles.arrivedMeta}>
        {getLocationTypeLabel(destination.type)} · Floor {destination.floor} · Wing {destination.wing}
      </Text>
      <View style={styles.arrivedActions}>
        <Button label="Done" onPress={onDone} fullWidth size="lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  stepContainer: {
    flex: 1,
    paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
  },
  stepTitle: {
    ...typography.heading1,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    gap: spacing[12],
    marginTop: spacing[16],
  },
  searchInput: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
  },
  popularContainer: {
    marginTop: spacing[24],
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: spacing[12],
  },
  resultsList: {
    marginTop: spacing[16],
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[12],
    marginBottom: spacing[8],
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  resultSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  noResults: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[24],
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[16],
  },
  previewCard: {
    marginBottom: spacing[16],
  },
  previewDestination: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewDestIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  previewLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  previewDestName: {
    ...typography.title,
    color: colors.textPrimary,
    marginTop: spacing[2],
  },
  previewDestMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  routeStats: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[20],
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[20],
  },
  routeStat: {
    flex: 1,
    alignItems: 'center',
    gap: spacing[4],
  },
  routeStatDivider: {
    width: 1,
    backgroundColor: colors.border,
  },
  routeStatValue: {
    ...typography.heading2,
    color: colors.textPrimary,
  },
  routeStatLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  waypointsContainer: {
    marginBottom: spacing[24],
  },
  waypointItem: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
  },
  waypointConnector: {
    width: 24,
    alignItems: 'center',
    marginRight: spacing[12],
  },
  waypointDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary[500],
  },
  waypointDotStart: {
    backgroundColor: colors.success[500],
  },
  waypointDotEnd: {
    backgroundColor: colors.error[500],
  },
  waypointLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginTop: 2,
  },
  waypointLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  previewActions: {
    gap: spacing[12],
    paddingBottom: spacing[32],
  },
  localizeContainer: {
    flex: 1,
    paddingHorizontal: spacing[24],
    paddingTop: spacing[24],
    alignItems: 'center',
  },
  localizeSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[8],
  },
  cameraPlaceholder: {
    flex: 1,
    backgroundColor: colors.neutral[100],
    borderRadius: radius.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing[24],
    width: '100%',
  },
  scanningText: {
    ...typography.title,
    color: colors.primary[500],
    marginTop: spacing[16],
  },
  scanningBar: {
    width: '80%',
    height: 3,
    backgroundColor: colors.primary[200],
    borderRadius: 2,
    marginTop: spacing[16],
  },
  cameraText: {
    ...typography.body,
    color: colors.neutral[400],
    marginTop: spacing[12],
  },
  cameraHint: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing[4],
  },
  localizeActions: {
    gap: spacing[12],
    paddingBottom: spacing[32],
    width: '100%',
  },
  confirmContainer: {
    flex: 1,
    paddingHorizontal: spacing[24],
    paddingTop: spacing[32],
    alignItems: 'center',
  },
  confirmIcon: {
    marginBottom: spacing[16],
  },
  confirmCard: {
    width: '100%',
    marginTop: spacing[24],
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[12],
  },
  confirmDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  confirmLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  confirmValue: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  confirmActions: {
    gap: spacing[12],
    marginTop: 'auto',
    marginBottom: spacing[32],
    width: '100%',
  },
  navigatingContainer: {
    flex: 1,
    backgroundColor: colors.background,
  paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
  },
  navHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[16],
  },
  navDestinationInfo: {
    flex: 1,
  },
  navDestinationLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  navDestinationName: {
    ...typography.title,
    color: colors.textPrimary,
    marginTop: spacing[2],
  },
  navMapPlaceholder: {
    flex: 1,
    backgroundColor: colors.neutral[100],
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  navMapText: {
    ...typography.body,
    color: colors.neutral[400],
    marginTop: spacing[12],
  },
  navMapHint: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing[4],
  },
  navInstructions: {
    alignItems: 'center',
    paddingVertical: spacing[16],
  },
  navNextInstruction: {
    ...typography.heading2,
    color: colors.textPrimary,
  },
  navDistanceRemaining: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing[4],
  },
  navWaypoints: {
    marginBottom: spacing[16],
  },
  navWaypointChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
  },
  navWaypointText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  navActions: {
    gap: spacing[8],
    paddingBottom: spacing[24],
  },
  arrivedContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[32],
  },
  arrivedIcon: {
    marginBottom: spacing[24],
  },
  arrivedTitle: {
    ...typography.display,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  arrivedDestination: {
    ...typography.heading1,
    color: colors.primary[500],
    textAlign: 'center',
    marginTop: spacing[12],
  },
  arrivedMeta: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[8],
  },
  arrivedActions: {
    marginTop: spacing[40],
    width: '100%',
  },
});
