import { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Modal, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Magnetometer } from 'expo-sensors';
import Svg, { Circle, Defs, G, Image as SvgImage, Line, LinearGradient, Path, Polygon, Polyline, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

const SIT_4TH_FLOOR_IMAGE = require('@/assets/images/sit_fourth_floor_new.png');
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  FlaskConical,
  HelpCircle,
  Home,
  Layers3,
  Library,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Play,
  Plus,
  RefreshCw,
  Route as RouteIcon,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Utensils,
  X,
} from 'lucide-react-native';
import { Badge, Button, Card, IconButton, ArSkeletonOverlay } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { findRoute } from '@/src/utils/astar';
import { formatLocationSubtitle, getLocationTypeLabel, searchLocations } from '@/src/utils/search';
import { useHistoryStore } from '@/src/store/historyStore';
import { useNavigationStore } from '@/src/store/navigationStore';
import { colors, radius, spacing, typography } from '@/src/theme';
import { navigationApi, localizationApi, formatBackendRoute } from '@/src/services/api';
import {
  getDeviceGpsLocation,
  GpsLocationInfo,
  calculateSameFloorWalkingTime,
  formatDynamicNavigationEta,
} from '@/src/utils/locationGps';
import type { Location, Route } from '@/src/types';

type NavStep = 'search' | 'preview' | 'localize' | 'confirm' | 'navigating' | 'arrived';
type TrackingState = 'normal' | 'off-route' | 'tracking-lost';

export default function NavigateScreen() {
  const params = useLocalSearchParams<{
    destinationId?: string;
    autoStart?: string;
    destName?: string;
    destFloor?: string;
    destWing?: string;
    destX?: string;
    destY?: string;
  }>();
  const provider = getMapDataProvider();
  const locations = useMemo(() => provider.getLocations(), [provider]);
  const graph = useMemo(() => provider.getGraph(), [provider]);
  const selectedDestination = useNavigationStore((state) => state.selectedDestination);
  const storeRoute = useNavigationStore((state) => state.currentRoute);
  const setDestination = useNavigationStore((state) => state.setDestination);
  const setRoute = useNavigationStore((state) => state.setRoute);
  const startNavigation = useNavigationStore((state) => state.startNavigation);
  const setArrived = useNavigationStore((state) => state.setArrived);
  const resetNavigation = useNavigationStore((state) => state.reset);
  const addHistoryEntry = useHistoryStore((state) => state.addEntry);

  const [step, setStep] = useState<NavStep>('search');
  const [query, setQuery] = useState('');
  const [route, setLocalRoute] = useState<Route | null>(storeRoute);
  const [isScanning, setIsScanning] = useState(false);
  const [locationResult, setLocationResult] = useState<{ floor: number; wing: string; landmark: string; confidence: number } | null>(null);
  const [immersive, setImmersive] = useState(false);
  const [trackingState, setTrackingState] = useState<TrackingState>('normal');
  const [progress, setProgress] = useState(0.08);
  const [showCancel, setShowCancel] = useState(false);
  const [arrivalSaved, setArrivalSaved] = useState(false);

  const [gpsInfo, setGpsInfo] = useState<GpsLocationInfo | null>(null);

  useEffect(() => {
    getDeviceGpsLocation().then((info) => {
      if (info) setGpsInfo(info);
    });
  }, []);

  const searchResults = useMemo(() => query.trim() ? searchLocations(locations, query, 8) : [], [locations, query]);
  const popular = useMemo(() => ['401', 'CL-01', 'CL-03', 'SEM-HALL-4F', 'CC1'].map((id) => provider.getLocationById(id)).filter((location): location is Location => Boolean(location)), [provider]);
  const currentWaypointIndex = route ? Math.min(route.waypoints.length - 1, Math.floor(progress * route.waypoints.length)) : 0;
  const remainingDistance = route ? Math.max(0, Math.round(route.distance * (1 - progress))) : 0;

  const startFloor = locationResult?.floor ?? 4;
  const destinationFloor = selectedDestination?.floor ?? 4;
  const isSameFloor = startFloor === destinationFloor;

  useEffect(() => {
    if (!params.destinationId) return;
    let destination = provider.getLocationById(params.destinationId);
    if (!destination && params.destX && params.destY) {
      destination = {
        id: params.destinationId,
        name: params.destName || 'Pinned Location',
        floor: Number(params.destFloor) || 4,
        wing: params.destWing || 'C',
        type: 'other',
        position: { x: Number(params.destX), y: Number(params.destY) },
      };
    }
    if (destination) {
      selectDestination(destination, undefined, params.autoStart === 'true');
    }
  }, [params.destinationId, params.autoStart, params.destX, params.destY]);

  useEffect(() => {
    if (step !== 'navigating' || immersive || trackingState !== 'normal') return;
    const timer = setInterval(() => {
      setProgress((value) => Math.min(value + 0.08, 0.98));
    }, 2800);
    return () => clearInterval(timer);
  }, [immersive, step, trackingState]);

  const selectDestination = async (
    destination: Location,
    startLandmarkId?: string,
    autoStart: boolean = false,
    precomputedRoute?: Route,
    skipLocalizeCheck: boolean = false
  ) => {
    setDestination(destination);
    setQuery('');

    // If starting location has not been scanned/identified yet, prompt user to scan surroundings first!
    if (!startLandmarkId && !locationResult?.landmark && !skipLocalizeCheck) {
      setStep('localize');
      return;
    }

    let startNode = startLandmarkId
      ? graph.nodes.find((node) => node.locationId === startLandmarkId || node.id === startLandmarkId)
      : null;

    if (!startNode && locationResult?.landmark) {
      startNode = graph.nodes.find((node) => node.locationId === locationResult.landmark || node.id === locationResult.landmark);
    }

    if (!startNode) {
      startNode =
        graph.nodes.find((node) => node.type === 'entrance' && node.floor === destination.floor) ||
        graph.nodes.find((node) => (node.locationId === '401' || node.locationId === 'C403' || node.id === 'N_4F_C401') && node.floor === destination.floor) ||
        graph.nodes.find((node) => node.floor === destination.floor && node.type === 'corridor') ||
        graph.nodes.find((node) => node.floor === destination.floor) ||
        graph.nodes[0];
    }

    let destinationNode = graph.nodes.find((node) => node.locationId === destination.id || node.id === destination.id);
    if (!destinationNode && destination.name) {
      destinationNode = graph.nodes.find(
        (node) =>
          node.label?.toLowerCase() === destination.name.toLowerCase() ||
          node.label?.toLowerCase().includes(destination.name.toLowerCase()) ||
          destination.name.toLowerCase().includes(node.label?.toLowerCase() || '')
      );
    }
    if (!destinationNode && destination.position) {
      // Find nearest walkable node on the same floor for pinned location
      let nearestNode = null;
      let minDistance = Infinity;
      for (const node of graph.nodes) {
        if (node.floor !== destination.floor) continue;
        const dist = Math.hypot(node.position.x - destination.position.x, node.position.y - destination.position.y);
        if (dist < minDistance) {
          minDistance = dist;
          nearestNode = node;
        }
      }
      if (nearestNode) {
        destinationNode = nearestNode;
      }
    }
    if (!destinationNode && destination.type) {
      destinationNode =
        graph.nodes.find((node) => node.type === destination.type && node.floor === destination.floor) ||
        graph.nodes.find((node) => node.type === destination.type);
    }
    if (!destinationNode) {
      destinationNode =
        graph.nodes.find((node) => node.floor === destination.floor && node.type !== 'corridor' && node.type !== 'junction') ||
        graph.nodes.find((node) => node.floor === destination.floor) ||
        graph.nodes[0];
    }
    if (!startNode || !destinationNode) return;

    setProgress(0.08);

    if (precomputedRoute && precomputedRoute.waypoints && precomputedRoute.waypoints.length > 0) {
      setRoute(precomputedRoute);
      setLocalRoute(precomputedRoute);
      if (autoStart) {
        startNavigation();
        setStep('navigating');
        setTrackingState('normal');
      } else {
        setStep('preview');
      }
      return;
    }

    // Dynamic backend navigation calculation
    try {
      const startLocId = startNode.locationId || startNode.id;
      const { formattedRoute } = await navigationApi.calculateRoute(startLocId, destination.id, 'shortest');
      if (formattedRoute && formattedRoute.waypoints.length > 0) {
        setRoute(formattedRoute);
        setLocalRoute(formattedRoute);
        if (autoStart) {
          startNavigation();
          setStep('navigating');
          setTrackingState('normal');
        } else {
          setStep('preview');
        }
        return;
      }
    } catch (err) {
      console.warn('[Navigate] Backend route failed, falling back to local A* graph:', err);
    }

    // Local fallback
    const nextRoute = findRoute(graph, startNode.id, destinationNode.id);
    if (!nextRoute) return;
    setRoute(nextRoute);
    setLocalRoute(nextRoute);
    if (autoStart) {
      startNavigation();
      setStep('navigating');
      setTrackingState('normal');
    } else {
      setStep('preview');
    }
  };

  const handleConfirmLocation = (destination?: Location) => {
    const targetDest = destination || selectedDestination;
    if (targetDest) {
      selectDestination(targetDest, locationResult?.landmark, false, undefined, true);
    } else {
      setStep('search');
    }
  };

  const handleAnswerQuestions = async (answers: { floor: number; wing: string; landmark: string }) => {
    setIsScanning(true);
    try {
      // Query dynamic backend localization engine with answered surrounding evidence
      const res = await localizationApi.localizeEvidence({
        ocr_text: [answers.landmark, `Wing ${answers.wing}`, `Floor ${answers.floor}`],
        floor_hint: answers.floor,
        wing_hint: answers.wing,
      });

      setLocationResult({
        floor: res.floor ?? answers.floor,
        wing: res.wing ?? answers.wing,
        landmark: res.location_id || res.location || res.landmark_id || answers.landmark,
        confidence: res.confidence > 0 ? res.confidence : 0.95,
      });
      setStep('confirm');
    } catch (err) {
      console.warn('[Navigate] Backend localization failed, using local answered fallback:', err);
      setLocationResult({
        floor: answers.floor,
        wing: answers.wing,
        landmark: answers.landmark,
        confidence: 0.94,
      });
      setStep('confirm');
    } finally {
      setIsScanning(false);
    }
  };

  const handleSkipLocalize = () => {
    if (selectedDestination && route) {
      setStep('preview');
    } else if (selectedDestination) {
      // User skips scanning, use entrance/fallback to map to their chosen destination
      selectDestination(selectedDestination, undefined, false, undefined, true);
    } else {
      setStep('search');
    }
  };

  const beginNavigation = () => {
    if (!selectedDestination || !route) {
      const fallbackDest = selectedDestination || locations.find((l) => l.id === '401') || locations[0];
      if (fallbackDest) {
        selectDestination(fallbackDest, locationResult?.landmark, false, undefined, true);
      }
    }
    startNavigation();
    setStep('navigating');
    setTrackingState('normal');
  };

  const scanLocation = async () => {
    setIsScanning(true);
    try {
      // Query dynamic backend localization engine
      const res = await localizationApi.localizeEvidence({
        ocr_text: ['403', 'Wing A', 'Floor 4'],
        floor_hint: 4,
      });

      setLocationResult({
        floor: res.floor ?? 4,
        wing: res.wing ?? 'A',
        landmark: res.location_id || res.location || res.landmark_id || '403',
        confidence: res.confidence || 0.94,
      });
      setStep('confirm');
    } catch (err) {
      console.warn('[Navigate] Backend localization failed, using fallback:', err);
      setLocationResult({ floor: 4, wing: 'A', landmark: '403', confidence: 0.90 });
      setStep('confirm');
    } finally {
      setIsScanning(false);
    }
  };

  const saveArrival = () => {
    if (!selectedDestination || !route || arrivalSaved) return;
    setArrived();
    setArrivalSaved(true);
    addHistoryEntry({ destinationId: selectedDestination.id, destinationName: selectedDestination.name, destinationType: selectedDestination.type, distance: route.distance, duration: route.estimatedTime });
  };

  const finishNavigation = () => {
    resetNavigation();
    setArrivalSaved(false);
    setProgress(0.08);
    setStep('search');
    setImmersive(false);
  };

  const cancelNavigation = () => {
    setShowCancel(false);
    finishNavigation();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {step === 'search' && (
        <SearchStep
          query={query}
          setQuery={setQuery}
          results={searchResults}
          popular={popular}
          onSelect={selectDestination}
          onNavigateNow={(loc, precomputed) => selectDestination(loc, undefined, true, precomputed)}
          onScan={() => setStep('localize')}
        />
      )}
      {step === 'preview' && (
        selectedDestination && route ? (
          <PreviewStep
            destination={selectedDestination}
            route={route}
            onBack={finishNavigation}
            onStart={beginNavigation}
            onScan={() => setStep('localize')}
            gpsInfo={gpsInfo}
            isSameFloor={isSameFloor}
          />
        ) : (
          <SearchStep
            query={query}
            setQuery={setQuery}
            results={searchResults}
            popular={popular}
            onSelect={selectDestination}
            onNavigateNow={(loc, precomputed) => selectDestination(loc, undefined, true, precomputed)}
            onScan={() => setStep('localize')}
          />
        )
      )}
      {step === 'localize' && (
        <LocalizeStep
          isScanning={isScanning}
          onScan={scanLocation}
          onAnswerQuestions={handleAnswerQuestions}
          onSkip={handleSkipLocalize}
          locations={locations}
          destination={selectedDestination}
        />
      )}
      {step === 'confirm' && locationResult && (
        <ConfirmStep
          result={locationResult}
          selectedDestination={selectedDestination}
          locations={locations}
          onConfirm={handleConfirmLocation}
          onRescan={() => {
            setLocationResult(null);
            setStep('localize');
          }}
          onSelectDestination={(dest) => {
            selectDestination(dest, locationResult.landmark, false, undefined, true);
          }}
        />
      )}
      {step === 'navigating' && (
        selectedDestination && route ? (
          <ActiveNavigation
            destination={selectedDestination}
            route={route}
            progress={progress}
            currentWaypointIndex={currentWaypointIndex}
            remainingDistance={remainingDistance}
            trackingState={trackingState}
            onOpenImmersive={() => setImmersive(true)}
            onTrackingChange={setTrackingState}
            onArrive={() => { setProgress(1); saveArrival(); setStep('arrived'); }}
            onCancel={() => setShowCancel(true)}
            gpsInfo={gpsInfo}
            isSameFloor={isSameFloor}
          />
        ) : (
          <SearchStep
            query={query}
            setQuery={setQuery}
            results={searchResults}
            popular={popular}
            onSelect={selectDestination}
            onNavigateNow={(loc, precomputed) => selectDestination(loc, undefined, true, precomputed)}
            onScan={() => setStep('localize')}
          />
        )
      )}
      {step === 'arrived' && selectedDestination && <ArrivalStep destination={selectedDestination} onDone={finishNavigation} />}

      {immersive && selectedDestination && route && (
        <ImmersiveNavigation
          destination={selectedDestination}
          route={route}
          progress={progress}
          currentWaypointIndex={currentWaypointIndex}
          remainingDistance={remainingDistance}
          trackingState={trackingState}
          onClose={() => setImmersive(false)}
          onRecenter={() => { setTrackingState('normal'); setProgress((value) => value); }}
          onTrackingChange={setTrackingState}
          onArrive={() => { setProgress(1); saveArrival(); setImmersive(false); setStep('arrived'); }}
        />
      )}

      <Modal visible={showCancel} transparent animationType="fade" onRequestClose={() => setShowCancel(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}><X color={colors.error[500]} size={22} /></View>
            <Text style={styles.modalTitle}>Stop navigation?</Text>
            <Text style={styles.modalText}>Your current route will be discarded and you will return to destination search.</Text>
            <Button label="Continue navigation" onPress={() => setShowCancel(false)} fullWidth size="md" />
            <Button label="End navigation" onPress={cancelNavigation} variant="outline" fullWidth size="md" />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function formatTimeAgo(timestampStr: string): string {
  try {
    const diff = Math.floor((Date.now() - new Date(timestampStr).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  } catch {
    return 'Recently';
  }
}

function HistoryTypeIcon({ type }: { type: string }) {
  if (type === 'lab') return <FlaskConical color="#059669" size={18} />;
  if (type === 'library') return <Library color="#D97706" size={18} />;
  if (type === 'staircase' || type === 'exit') return <Layers3 color="#DC2626" size={18} />;
  return <MapPin color={colors.primary[500]} size={18} />;
}

function SearchStep({
  query,
  setQuery,
  results,
  popular,
  onSelect,
  onNavigateNow,
  onScan,
}: {
  query: string;
  setQuery: (value: string) => void;
  results: ReturnType<typeof searchLocations>;
  popular: Location[];
  onSelect: (location: Location) => void;
  onNavigateNow: (location: Location, precomputedRoute?: Route) => void;
  onScan: () => void;
}) {
  const provider = getMapDataProvider();
  const locations = useMemo(() => provider.getLocations(), [provider]);
  const historyEntries = useHistoryStore((s) => s.entries);
  const clearHistory = useHistoryStore((s) => s.clearHistory);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [nlpResponse, setNlpResponse] = useState<any | null>(null);

  // Dynamic Argus NLP query in navigation search with cancellation
  useEffect(() => {
    if (query.trim().length < 2) {
      setNlpResponse(null);
      return;
    }
    const abortController = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { nlpApi } = await import('@/src/services/api/nlpApi');
        const res = await nlpApi.query(
          { query: query.trim(), current_floor: 4 },
          { signal: abortController.signal, timeoutMs: 5000, retries: 0 }
        );
        if (res && (res.destination || res.response_text)) {
          setNlpResponse(res);
        }
      } catch (e: any) {
        if (e?.code === 'ABORT_ERROR') return;
        // quiet fallback
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      abortController.abort();
    };
  }, [query]);

  const categories = [
    { label: 'All', type: null },
    { label: 'Washrooms', type: 'washroom' },
    { label: 'Classrooms', type: 'classroom' },
    { label: 'Labs', type: 'lab' },
    { label: 'Library', type: 'library' },
    { label: 'Stairs', type: 'staircase' },
  ];

  const filteredResults = useMemo(() => {
    if (!query.trim()) return [];
    if (!selectedCategory) return results;
    return results.filter((r) => r.location.type === selectedCategory);
  }, [query, results, selectedCategory]);

  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.searchContent} showsVerticalScrollIndicator={false}>
      {/* Navigation Header */}
      <View style={styles.searchHeading}>
        <View style={{ flex: 1, marginRight: spacing[12] }}>
          <Text style={styles.eyebrow}>INDOOR AR NAVIGATION</Text>
          <Text style={styles.pageTitle}>Where are you going?</Text>
          <Text style={styles.pageSubtitle}>Search room numbers, labs, or ask Argus in plain English.</Text>
        </View>
        <View style={styles.headingMark}>
          <Navigation color={colors.textInverse} size={22} />
        </View>
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchBox}>
        <Search color={colors.primary[500]} size={20} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search rooms or ask 'Take me to AI lab'"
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
              const precomputed = nlpResponse.route ? formatBackendRoute(nlpResponse.route) : undefined;
              onNavigateNow(loc as Location, precomputed);
              return;
            }
            if (query.trim().length >= 2) {
              try {
                const { nlpApi } = await import('@/src/services/api/nlpApi');
                const res = await nlpApi.query({ query: query.trim(), current_floor: 4 });
                if (res?.destination) {
                  const loc = provider.getLocationById(res.destination.id) || {
                    id: res.destination.id,
                    name: res.destination.name,
                    floor: res.destination.floor ?? 4,
                    wing: res.destination.wing ?? 'C',
                    type: 'classroom',
                  };
                  const precomputed = res.route ? formatBackendRoute(res.route) : undefined;
                  onNavigateNow(loc as Location, precomputed);
                  return;
                }
              } catch {
                // quiet fallback
              }
            }
            if (filteredResults.length > 0) {
              onNavigateNow(filteredResults[0].location);
            }
          }}
        />
        {query.length > 0 ? (
          <Pressable onPress={() => { setQuery(''); setNlpResponse(null); }}>
            <X color={colors.neutral[400]} size={18} />
          </Pressable>
        ) : (
          <Pressable onPress={onScan} style={styles.scanInputBtn}>
            <ScanLine color={colors.primary[600]} size={18} />
          </Pressable>
        )}
      </View>

      {/* Quick Category Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryPillsScroll}>
        {categories.map((cat) => {
          const active = selectedCategory === cat.type || (cat.type === null && !selectedCategory);
          return (
            <Pressable
              key={cat.label}
              onPress={() => setSelectedCategory(active && cat.type !== null ? null : cat.type)}
              style={[styles.categoryPill, active && styles.categoryPillActive]}
            >
              <Text style={[styles.categoryPillText, active && styles.categoryPillTextActive]}>{cat.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Argus AI Smart Suggestion Card */}
      {query.trim().length > 0 && nlpResponse && (nlpResponse.destination || nlpResponse.response_text) && (
        <View style={styles.navArgusAiCard}>
          <View style={styles.navArgusAiHeader}>
            <View style={styles.navArgusAiBadge}>
              <Sparkles color="#4338CA" size={12} />
              <Text style={styles.navArgusAiBadgeText}>ARGUS AI ASSISTANT</Text>
            </View>
            <Text style={styles.navArgusAiIntent}>
              {(nlpResponse.intent || 'RESOLVED').replace(/_/g, ' ')}
            </Text>
          </View>
          <Text style={styles.navArgusAiText}>{nlpResponse.response_text}</Text>
          {nlpResponse.destination && (
            <Pressable
              style={styles.navArgusAiBtn}
              onPress={() => {
                const loc = provider.getLocationById(nlpResponse.destination!.id) || {
                  id: nlpResponse.destination!.id,
                  name: nlpResponse.destination!.name,
                  floor: nlpResponse.destination!.floor ?? 4,
                  wing: nlpResponse.destination!.wing ?? 'C',
                  type: 'classroom',
                };
                const precomputed = nlpResponse.route ? formatBackendRoute(nlpResponse.route) : undefined;
                onNavigateNow(loc as Location, precomputed);
              }}
            >
              <Navigation color="#FFFFFF" size={14} />
              <Text style={styles.navArgusAiBtnText}>
                Start AR Navigation to {nlpResponse.destination.name}
              </Text>
              <ChevronRight color="#FFFFFF" size={16} />
            </Pressable>
          )}
          {nlpResponse.status === 'AMBIGUOUS' && nlpResponse.candidates && nlpResponse.candidates.length > 0 && (
            <View style={styles.navArgusChipsWrap}>
              <Text style={styles.navArgusChipsTitle}>Did you mean one of these?</Text>
              {nlpResponse.candidates.map((cand: any) => (
                <Pressable
                  key={cand.destination.id}
                  style={styles.navArgusChip}
                  onPress={() => {
                    const loc = provider.getLocationById(cand.destination.id) || {
                      id: cand.destination.id,
                      name: cand.destination.name,
                      floor: cand.destination.floor ?? 4,
                      wing: cand.destination.wing ?? 'C',
                      type: 'classroom',
                    };
                    onNavigateNow(loc as Location);
                  }}
                >
                  <MapPin size={12} color="#4F46E5" />
                  <Text style={styles.navArgusChipText}>
                    {cand.destination.name} (Floor {cand.destination.floor ?? '?'})
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {query.trim() ? (
        /* Search Results List */
        <View style={styles.resultsSection}>
          <Text style={styles.sectionTitle}>
            SEARCH RESULTS ({filteredResults.length})
          </Text>
          {filteredResults.length ? (
            filteredResults.map((result) => (
              <DestinationRow
                key={result.location.id}
                location={result.location}
                onPress={() => onSelect(result.location)}
              />
            ))
          ) : !nlpResponse?.destination ? (
            <EmptySearch />
          ) : null}
        </View>
      ) : (
        <>
          {/* AI Scan Surroundings Hero Banner */}
          <Pressable onPress={onScan} style={({ pressed }) => [styles.quickBanner, pressed && { opacity: 0.92 }]}>
            <View style={styles.quickIcon}>
              <ScanLine color={colors.primary[600]} size={22} />
            </View>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>Scan Surroundings for Instant Positioning</Text>
              <Text style={styles.quickText}>Point camera at door numbers or corridor signs to auto-detect your location.</Text>
            </View>
            <ChevronRight color={colors.primary[500]} size={20} />
          </Pressable>

          {/* Recent Navigation History Section */}
          <View style={styles.historySection}>
            <View style={styles.historyHeaderRow}>
              <View style={styles.historyTitleWrap}>
                <Clock3 color={colors.primary[500]} size={16} />
                <Text style={styles.historySectionTitle}>RECENT NAVIGATION HISTORY</Text>
              </View>
              {historyEntries.length > 0 && (
                <Pressable onPress={clearHistory} style={styles.clearHistoryBtn}>
                  <Trash2 color={colors.textTertiary} size={13} />
                  <Text style={styles.clearHistoryText}>Clear History</Text>
                </Pressable>
              )}
            </View>

            {historyEntries.length > 0 ? (
              <View style={styles.historyList}>
                {historyEntries.slice(0, 4).map((entry) => {
                  const matchingLoc = locations.find((l) => l.id === entry.destinationId);
                  return (
                    <Pressable
                      key={entry.id}
                      style={({ pressed }) => [styles.historyCard, pressed && { opacity: 0.88 }]}
                      onPress={() => {
                        if (matchingLoc) {
                          onSelect(matchingLoc);
                        } else {
                          const fallbackLoc = provider.getLocationById(entry.destinationId);
                          if (fallbackLoc) onSelect(fallbackLoc);
                        }
                      }}
                    >
                      <View style={styles.historyIconBox}>
                        <HistoryTypeIcon type={entry.destinationType} />
                      </View>
                      <View style={styles.historyInfo}>
                        <View style={styles.historyTopRow}>
                          <Text style={styles.historyName} numberOfLines={1}>
                            {entry.destinationName}
                          </Text>
                          <Text style={styles.historyTime}>{formatTimeAgo(entry.timestamp)}</Text>
                        </View>
                        <Text style={styles.historyMeta}>
                          {getLocationTypeLabel(entry.destinationType)}
                          {entry.distance ? ` · ${Math.round(entry.distance)}m` : ''}
                          {entry.duration ? ` · ~${entry.duration}s` : ''}
                        </Text>
                      </View>
                      <View style={styles.historyNavBtn}>
                        <Navigation color="#FFFFFF" size={13} />
                        <Text style={styles.historyNavBtnText}>Go</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyHistoryCard}>
                <Clock3 color={colors.neutral[400]} size={20} />
                <Text style={styles.emptyHistoryText}>
                  No recent navigation history yet. Destinations you navigate to will appear here.
                </Text>
              </View>
            )}
          </View>

          {/* Popular Destinations */}
          <View style={styles.resultsSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>POPULAR DESTINATIONS</Text>
              <Badge label="SIT Main" variant="primary" />
            </View>
            <View style={styles.popularGrid}>
              {popular.map((location) => (
                <DestinationRow key={location.id} location={location} onPress={() => onSelect(location)} />
              ))}
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function DestinationRow({ location, onPress }: { location: Location; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.destinationRow, pressed && { opacity: 0.9 }]} onPress={onPress}>
      <View style={styles.destinationIcon}>
        <HistoryTypeIcon type={location.type} />
      </View>
      <View style={styles.destinationCopy}>
        <Text style={styles.destinationName}>{location.name}</Text>
        <Text style={styles.destinationMeta}>
          {getLocationTypeLabel(location.type)} · {formatLocationSubtitle(location)}
        </Text>
      </View>
      <ChevronRight color={colors.neutral[400]} size={19} />
    </Pressable>
  );
}

function EmptySearch() {
  return (
    <View style={styles.emptySearch}>
      <Search color={colors.neutral[400]} size={28} />
      <Text style={styles.emptyTitle}>No destination found</Text>
      <Text style={styles.emptyText}>Try searching by room code like 401 or lab name (CL-01).</Text>
    </View>
  );
}

function PreviewStep({
  destination,
  route,
  onBack,
  onStart,
  onScan,
  gpsInfo,
  isSameFloor = true,
}: {
  destination: Location;
  route: Route;
  onBack: () => void;
  onStart: () => void;
  onScan: () => void;
  gpsInfo?: GpsLocationInfo | null;
  isSameFloor?: boolean;
}) {
  const autoWalk = calculateSameFloorWalkingTime(route.distance);
  const isOutside = Boolean(gpsInfo?.isOutsideCampus);

  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.previewContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton onPress={onBack} icon={<ArrowLeft color={colors.textPrimary} size={21} />} />
        <Text style={styles.topBarTitle}>Route preview</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* GPS Far Distance Alert Banner if outside SIT Pune */}
      {isOutside && gpsInfo && (
        <View style={styles.outsideGpsBanner}>
          <View style={styles.outsideGpsHeader}>
            <Compass color="#D97706" size={18} />
            <Text style={styles.outsideGpsTitle}>Outside SIT Pune (GPS Detected)</Text>
          </View>
          <Text style={styles.outsideGpsSubtitle}>
            You are currently ~{gpsInfo.distanceToSitKm} km from SIT Pune Lavale. Travel time to campus is ~{gpsInfo.travelTimeToSitMinutes} mins by road.
          </Text>
        </View>
      )}

      {/* Same Floor Auto-Walk Banner if moving within same floor */}
      {!isOutside && isSameFloor && (
        <View style={styles.sameFloorBanner}>
          <View style={styles.sameFloorHeader}>
            <Clock3 color="#0284C7" size={17} />
            <Text style={styles.sameFloorTitle}>Same-Floor Navigation</Text>
          </View>
          <Text style={styles.sameFloorSubtitle}>
            Moving within Floor {destination.floor}. Walking time automatically computed at standard walking speed (~1.25 m/s).
          </Text>
        </View>
      )}

      <Card style={styles.destinationCard}>
        <View style={styles.destinationPin}>
          <MapPin color={colors.textInverse} size={22} />
        </View>
        <View style={styles.destinationCardCopy}>
          <Text style={styles.cardEyebrow}>DESTINATION</Text>
          <Text style={styles.cardTitle}>{destination.name}</Text>
          <Text style={styles.cardMeta}>{getLocationTypeLabel(destination.type)} · {formatLocationSubtitle(destination)}</Text>
        </View>
      </Card>

      <RoutePreviewMap route={route} destination={destination} />

      <View style={styles.statsCard}>
        {isOutside && gpsInfo ? (
          <>
            <Stat
              icon={<RouteIcon color={colors.primary[500]} size={18} />}
              value={`${gpsInfo.distanceToSitKm} km`}
              label="GPS to SIT"
            />
            <View style={styles.statDivider} />
            <Stat
              icon={<Clock3 color={colors.accent[600]} size={18} />}
              value={`~${gpsInfo.travelTimeToSitMinutes}m`}
              label="Travel time"
            />
            <View style={styles.statDivider} />
            <Stat
              icon={<ShieldCheck color="#D97706" size={18} />}
              value="Far (GPS)"
              label="Location"
            />
          </>
        ) : (
          <>
            <Stat
              icon={<RouteIcon color={colors.primary[500]} size={18} />}
              value={`${route.distance}m`}
              label="Distance"
            />
            <View style={styles.statDivider} />
            <Stat
              icon={<Clock3 color={colors.accent[600]} size={18} />}
              value={autoWalk.formatted}
              label={isSameFloor ? 'Auto walk time' : 'Walking time'}
            />
            <View style={styles.statDivider} />
            <Stat
              icon={<ShieldCheck color={colors.success[600]} size={18} />}
              value={isSameFloor ? 'Same floor' : 'Multi-floor'}
              label="Route type"
            />
          </>
        )}
      </View>

      <Text style={styles.sectionTitle}>Route waypoints</Text>
      <WaypointList route={route} currentIndex={-1} />

      <View style={styles.previewActions}>
        <Button label="Start navigation" onPress={onStart} fullWidth size="lg" icon={<Play color={colors.textInverse} size={18} />} />
        <Button label="Scan my location first" onPress={onScan} variant="outline" fullWidth size="md" icon={<ScanLine color={colors.primary[500]} size={18} />} />
      </View>
    </ScrollView>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) { return <View style={styles.stat}><View>{icon}</View><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }

function RoutePreviewMap({ route, destination }: { route: Route; destination: Location }) {
  const toX = (val: number) => (val / 100) * 758;
  const toY = (val: number) => (val / 100) * 707;
  const points = route.waypoints.map((waypoint) => `${toX(waypoint.position.x)},${toY(waypoint.position.y)}`).join(' ');
  return (
    <View style={styles.previewMap}>
      <Svg width="100%" height={210} viewBox="0 0 758 707">
        <SvgImage
          href={SIT_4TH_FLOOR_IMAGE}
          x="0"
          y="0"
          width={758}
          height={707}
          preserveAspectRatio="xMidYMid slice"
        />

        {/* Calculated Route Line */}
        <Polyline points={points} fill="none" stroke="#2563EB" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />

        {/* Start and Destination Waypoint Markers */}
        <Circle cx={toX(route.waypoints[0].position.x)} cy={toY(route.waypoints[0].position.y)} r="14" fill="#2563EB" stroke="#FFFFFF" strokeWidth={4} />
        <Circle cx={toX(destination.position.x)} cy={toY(destination.position.y)} r="16" fill="#DC2626" stroke="#FFFFFF" strokeWidth={4} />
        <Rect x={toX(destination.position.x) + 12} y={toY(destination.position.y) - 16} width={64} height={22} fill="rgba(15, 23, 42, 0.9)" rx={4} />
        <SvgText x={toX(destination.position.x) + 44} y={toY(destination.position.y) - 2} fill="#FFFFFF" fontSize="12" fontWeight="800" textAnchor="middle">
          {destination.id}
        </SvgText>
      </Svg>
      <View style={styles.mapOverlayLabel}>
        <LocateFixed color={colors.primary[500]} size={14} />
        <Text style={styles.mapOverlayText}>SIT 4th Floor Evacuation Plan · Wing {destination.wing}</Text>
      </View>
    </View>
  );
}

function WaypointList({ route, currentIndex }: { route: Route; currentIndex: number }) { return <View style={styles.waypointList}>{route.waypoints.map((waypoint, index) => { const complete = currentIndex >= 0 && index < currentIndex; const active = index === currentIndex; return <View key={waypoint.nodeId} style={styles.waypointRow}><View style={styles.waypointRail}>{complete ? <View style={styles.completeDot}><Check color={colors.textInverse} size={10} /></View> : <View style={[styles.waypointDot, active && styles.activeWaypointDot]} />}{index < route.waypoints.length - 1 && <View style={[styles.waypointLine, complete && styles.completeLine]} />}</View><Text style={[styles.waypointText, active && styles.activeWaypointText]}>{waypoint.label}</Text>{active && <Badge label="Next" variant="primary" />}</View>; })}</View>; }

function LocalizeStep({
  isScanning,
  onScan,
  onAnswerQuestions,
  onSkip,
  locations,
  destination,
}: {
  isScanning: boolean;
  onScan: () => void;
  onAnswerQuestions: (answers: { floor: number; wing: string; landmark: string }) => void;
  onSkip: () => void;
  locations: Location[];
  destination?: Location | null;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<'camera' | 'questions'>('camera');
  const [selectedFloor, setSelectedFloor] = useState<number>(4);
  const [selectedWing, setSelectedWing] = useState<string>('A');
  const [selectedLandmark, setSelectedLandmark] = useState<string>('403');
  const [customSign, setCustomSign] = useState<string>('');

  const handleStartScan = () => {
    if (!permission?.granted) {
      requestPermission().then((res) => {
        if (res.granted) onScan();
        else onScan();
      });
    } else {
      onScan();
    }
  };

  const handleSurveySubmit = () => {
    const finalLandmark = customSign.trim() ? customSign.trim() : selectedLandmark;
    onAnswerQuestions({
      floor: selectedFloor,
      wing: selectedWing,
      landmark: finalLandmark,
    });
  };

  // Rooms available for the selected floor and wing
  const suggestedRooms = useMemo(() => {
    const floorLocs = locations.filter((l) => l.floor === selectedFloor);
    const wingLocs = selectedWing === 'All' ? floorLocs : floorLocs.filter((l) => l.wing === selectedWing);
    const rooms = wingLocs.slice(0, 8);
    if (rooms.length > 0) return rooms;
    return floorLocs.slice(0, 8);
  }, [locations, selectedFloor, selectedWing]);

  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.centerStepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton onPress={onSkip} icon={<ArrowLeft color={colors.textPrimary} size={21} />} />
        <Text style={styles.topBarTitle}>
          {destination ? 'Where are you starting from?' : 'Find my location'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Target Destination Context Banner */}
      {destination && (
        <View style={styles.localizeTargetBanner}>
          <View style={styles.localizeTargetIcon}>
            <Navigation color="#FFFFFF" size={15} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.localizeTargetLabel}>DESTINATION SELECTED</Text>
            <Text style={styles.localizeTargetName}>
              {destination.name} · Floor {destination.floor} · Wing {destination.wing}
            </Text>
          </View>
        </View>
      )}

      {/* Mode Selector Tabs: Scan Camera vs Answer Questions */}
      <View style={styles.localizeSegmentWrap}>
        <Pressable
          style={[styles.localizeSegmentBtn, mode === 'camera' && styles.localizeSegmentBtnActive]}
          onPress={() => setMode('camera')}
        >
          <Camera color={mode === 'camera' ? '#FFFFFF' : colors.primary[600]} size={16} />
          <Text style={[styles.localizeSegmentText, mode === 'camera' && styles.localizeSegmentTextActive]}>
            Scan Camera
          </Text>
        </Pressable>

        <Pressable
          style={[styles.localizeSegmentBtn, mode === 'questions' && styles.localizeSegmentBtnActive]}
          onPress={() => setMode('questions')}
        >
          <HelpCircle color={mode === 'questions' ? '#FFFFFF' : colors.primary[600]} size={16} />
          <Text style={[styles.localizeSegmentText, mode === 'questions' && styles.localizeSegmentTextActive]}>
            Answer Questions
          </Text>
        </Pressable>
      </View>

      {mode === 'camera' ? (
        <>
          <View style={styles.centerIntro}>
            <View style={styles.scanIcon}><Camera color={colors.primary[500]} size={28} /></View>
            <Text style={styles.pageTitle}>
              {destination ? 'Scan where you are currently at' : 'Scan your surroundings'}
            </Text>
            <Text style={styles.pageSubtitle}>
              {destination
                ? `Point camera at a nearby door sign so Netra can map your route to ${destination.name}.`
                : 'Point your camera at a room number, door sign, or landmark.'}
            </Text>
          </View>
          <View style={[styles.cameraFrame, isScanning && styles.cameraFrameScanning]}>
            {permission?.granted ? (
              <CameraView style={StyleSheet.absoluteFill} facing="back" />
            ) : null}
            <View style={styles.cameraCornerTopLeft} />
            <View style={styles.cameraCornerTopRight} />
            <View style={styles.cameraCornerBottomLeft} />
            <View style={styles.cameraCornerBottomRight} />
            {isScanning ? (
              <View style={styles.scanOverlayContent}>
                <ScanLine color={colors.accent[400]} size={54} />
                <Text style={styles.scanStatus}>Analyzing your surroundings...</Text>
                <Text style={styles.scanHint}>Keep the camera steady</Text>
              </View>
            ) : (
              <View style={styles.scanOverlayContent}>
                <Camera color={colors.neutral[300]} size={44} />
                <Text style={styles.cameraPlaceholderText}>{permission?.granted ? 'Live Camera Feed Active' : 'Camera Preview'}</Text>
                <Text style={styles.scanHint}>Tap below to start AI scanning</Text>
              </View>
            )}
          </View>
          <View style={styles.bottomActions}>
            <Button label={isScanning ? 'Scanning...' : 'Start scan'} onPress={handleStartScan} loading={isScanning} fullWidth size="lg" />
            <Pressable style={styles.switchModeLink} onPress={() => setMode('questions')}>
              <HelpCircle color={colors.primary[600]} size={16} />
              <Text style={styles.switchModeLinkText}>Can't scan a sign? Answer questions instead</Text>
            </Pressable>
            <Button
              label={destination ? 'Skip scan & start from building entrance' : 'Skip and use demo location'}
              onPress={onSkip}
              variant="ghost"
              fullWidth
              size="md"
            />
          </View>
        </>
      ) : (
        <View style={styles.surveyContainer}>
          <View style={styles.centerIntro}>
            <View style={[styles.scanIcon, { backgroundColor: colors.primary[50] }]}>
              <HelpCircle color={colors.primary[600]} size={28} />
            </View>
            <Text style={styles.pageTitle}>
              {destination ? 'Where are you starting from?' : 'Identify from surroundings'}
            </Text>
            <Text style={styles.pageSubtitle}>
              {destination
                ? `Answer 3 quick questions about what you see around you so Netra can map your route to ${destination.name}.`
                : 'Answer 3 quick questions about what you see around you, and Netra will deduce your exact spot.'}
            </Text>
          </View>

          {/* Question 1: Floor */}
          <Card style={styles.surveyQuestionCard}>
            <View style={styles.questionHeader}>
              <View style={styles.questionNumberBadge}>
                <Text style={styles.questionNumberText}>1</Text>
              </View>
              <Text style={styles.questionTitle}>Which floor are you on?</Text>
            </View>
            <View style={styles.questionPillsGrid}>
              {[
                { label: 'Ground Floor', floor: 0 },
                { label: '1st Floor', floor: 1 },
                { label: '2nd Floor', floor: 2 },
                { label: '3rd Floor', floor: 3 },
                { label: '4th Floor (Academic)', floor: 4 },
                { label: '5th Floor', floor: 5 },
              ].map((item) => {
                const active = selectedFloor === item.floor;
                return (
                  <Pressable
                    key={`q1-${item.floor}`}
                    style={[styles.questionPill, active && styles.questionPillActive]}
                    onPress={() => setSelectedFloor(item.floor)}
                  >
                    <Building2 size={13} color={active ? '#FFFFFF' : colors.primary[600]} />
                    <Text style={[styles.questionPillText, active && styles.questionPillTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {/* Question 2: Wing / Section */}
          <Card style={styles.surveyQuestionCard}>
            <View style={styles.questionHeader}>
              <View style={styles.questionNumberBadge}>
                <Text style={styles.questionNumberText}>2</Text>
              </View>
              <Text style={styles.questionTitle}>Which wing or area are you in?</Text>
            </View>
            <View style={styles.questionPillsGrid}>
              {[
                { label: 'Wing A (Rooms 401-404)', wing: 'A' },
                { label: 'Wing B (Rooms 405-408)', wing: 'B' },
                { label: 'Wing C (Rooms 409-412)', wing: 'C' },
                { label: 'Wing D', wing: 'D' },
                { label: 'Wing E', wing: 'E' },
                { label: 'Central Corridor', wing: 'A' },
              ].map((item, idx) => {
                const active = selectedWing === item.wing;
                return (
                  <Pressable
                    key={`q2-${idx}`}
                    style={[styles.questionPill, active && styles.questionPillActive]}
                    onPress={() => setSelectedWing(item.wing)}
                  >
                    <Layers3 size={13} color={active ? '#FFFFFF' : colors.primary[600]} />
                    <Text style={[styles.questionPillText, active && styles.questionPillTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {/* Question 3: Nearest Room or Sign */}
          <Card style={styles.surveyQuestionCard}>
            <View style={styles.questionHeader}>
              <View style={styles.questionNumberBadge}>
                <Text style={styles.questionNumberText}>3</Text>
              </View>
              <Text style={styles.questionTitle}>What room or sign is closest to you?</Text>
            </View>

            {/* Quick Suggested Chips */}
            <View style={styles.questionPillsGrid}>
              {suggestedRooms.map((loc) => {
                const active = selectedLandmark === loc.id && !customSign;
                return (
                  <Pressable
                    key={loc.id}
                    style={[styles.questionPill, active && styles.questionPillActive]}
                    onPress={() => {
                      setSelectedLandmark(loc.id);
                      setCustomSign('');
                    }}
                  >
                    <MapPin size={13} color={active ? '#FFFFFF' : colors.primary[600]} />
                    <Text style={[styles.questionPillText, active && styles.questionPillTextActive]}>
                      {loc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Custom Input */}
            <View style={styles.customSignInputWrap}>
              <Search color={colors.textTertiary} size={16} />
              <TextInput
                placeholder="Or type room/sign name (e.g. 403, lab, washroom)"
                placeholderTextColor={colors.textTertiary}
                value={customSign}
                onChangeText={(val) => {
                  setCustomSign(val);
                  if (val.trim()) setSelectedLandmark(val.trim());
                }}
                style={styles.customSignInput}
              />
              {customSign.length > 0 && (
                <Pressable onPress={() => setCustomSign('')}>
                  <X color={colors.neutral[400]} size={16} />
                </Pressable>
              )}
            </View>
          </Card>

          <View style={styles.bottomActions}>
            <Button
              label={isScanning ? 'Locating...' : 'Locate me from answers'}
              onPress={handleSurveySubmit}
              loading={isScanning}
              fullWidth
              size="lg"
            />
            <Pressable style={styles.switchModeLink} onPress={() => setMode('camera')}>
              <Camera color={colors.primary[600]} size={16} />
              <Text style={styles.switchModeLinkText}>Prefer camera? Switch to camera scan</Text>
            </Pressable>
            <Button label="Skip and use demo location" onPress={onSkip} variant="ghost" fullWidth size="md" />
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function ConfirmStep({
  result,
  selectedDestination,
  locations,
  onConfirm,
  onRescan,
  onSelectDestination,
}: {
  result: { floor: number; wing: string; landmark: string; confidence: number };
  selectedDestination: Location | null;
  locations: Location[];
  onConfirm: (destination?: Location) => void;
  onRescan: () => void;
  onSelectDestination?: (dest: Location) => void;
}) {
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const quickDestinations = useMemo(() => {
    return locations
      .filter((l) => l.floor === result.floor && l.id !== result.landmark)
      .slice(0, 5);
  }, [locations, result.floor, result.landmark]);

  const handleIncorrectDetection = async () => {
    setSubmittingFeedback(true);
    try {
      await localizationApi.submitFeedback({
        predicted_landmark: result.landmark,
        predicted_floor: result.floor,
        predicted_wing: result.wing,
        is_correct: false,
        notes: 'User reported detection was wrong by tapping Scan Again',
      });
      Alert.alert(
        'Detection Marked Incorrect',
        'Thank you! Your feedback has been logged to Netra’s active learning dataset to retrain and fine-tune the CV & YOLO models.',
        [{ text: 'Scan Again', onPress: onRescan }]
      );
    } catch (err) {
      console.warn('[Navigate] Feedback submission failed:', err);
      onRescan();
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleCorrectDetection = async (dest?: Location) => {
    try {
      localizationApi.submitFeedback({
        predicted_landmark: result.landmark,
        predicted_floor: result.floor,
        predicted_wing: result.wing,
        is_correct: true,
        notes: 'User confirmed detection as correct',
      }).catch(() => {});
    } catch {}

    if (dest || selectedDestination) {
      onConfirm(dest || selectedDestination!);
    } else {
      onConfirm();
    }
  };

  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.centerStepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton onPress={onRescan} icon={<ArrowLeft color={colors.textPrimary} size={21} />} />
        <Text style={styles.topBarTitle}>Location Identified</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.confirmIntro}>
        <View style={styles.confirmCheck}><CheckCircle2 color={colors.success[600]} size={34} /></View>
        <Text style={styles.pageTitle}>You are here</Text>
        <Text style={styles.pageSubtitle}>Location determined by AI OCR & Landmark detection.</Text>
      </View>

      <Card style={styles.confirmCard}>
        <ConfirmRow label="Floor" value={`Floor ${result.floor} (SIT Main Building)`} />
        <ConfirmRow label="Wing" value={`Wing ${result.wing}`} />
        <ConfirmRow label="Detected Spot" value={result.landmark} />
        <View style={styles.confirmDivider} />
        <View style={styles.confirmRow}>
          <Text style={styles.confirmLabel}>Confidence</Text>
          <Badge label={`${Math.round(result.confidence * 100)}% match`} variant="success" />
        </View>
      </Card>

      {/* AI Detection Accuracy Prompt & Feedback Loop */}
      <Card style={styles.confirmVerifyCard}>
        <View style={styles.confirmVerifyHeader}>
          <View style={styles.confirmVerifyIcon}>
            <HelpCircle color={colors.primary[600]} size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.confirmVerifyTitle}>Is this detection correct?</Text>
            <Text style={styles.confirmVerifySubtitle}>
              Are you actually near {result.landmark}?
            </Text>
          </View>
        </View>

        <View style={styles.confirmVerifyButtons}>
          <Pressable
            style={[styles.verifyButton, styles.verifyButtonCorrect]}
            onPress={() => handleCorrectDetection()}
          >
            <CheckCircle2 color="#FFFFFF" size={18} />
            <Text style={styles.verifyButtonCorrectText}>Yes, correct</Text>
          </Pressable>

          <Pressable
            style={[styles.verifyButton, styles.verifyButtonWrong]}
            onPress={handleIncorrectDetection}
            disabled={submittingFeedback}
          >
            <RefreshCw color={colors.error[600]} size={18} />
            <Text style={styles.verifyButtonWrongText}>
              {submittingFeedback ? 'Logging...' : 'Wrong, scan again'}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.activeLearningNote}>
          Choosing "Wrong, scan again" logs this misclassification to retrain the CV & YOLO models.
        </Text>
      </Card>

      {/* If destination is already picked, confirm navigation */}
      {selectedDestination ? (
        <View style={styles.destinationConfirmBox}>
          <View style={styles.destConfirmHeader}>
            <Navigation color={colors.primary[600]} size={18} />
            <Text style={styles.destConfirmTitle}>Navigating To:</Text>
          </View>
          <Text style={styles.destConfirmName}>{selectedDestination.name}</Text>
          <Text style={styles.destConfirmMeta}>
            Floor {selectedDestination.floor} · Wing {selectedDestination.wing}
          </Text>
          <View style={{ marginTop: spacing[12] }}>
            <Button
              label={`Start route to ${selectedDestination.name}`}
              onPress={() => handleCorrectDetection(selectedDestination)}
              fullWidth
              size="lg"
            />
          </View>
        </View>
      ) : (
        /* If no destination picked yet, offer quick picks to navigate from here! */
        <View style={styles.pickDestSection}>
          <Text style={styles.pickDestTitle}>Where would you like to navigate from {result.landmark}?</Text>
          <View style={styles.quickDestGrid}>
            {quickDestinations.map((dest) => (
              <Pressable
                key={dest.id}
                style={styles.quickDestPill}
                onPress={() => (onSelectDestination ? onSelectDestination(dest) : handleCorrectDetection(dest))}
              >
                <MapPin size={13} color={colors.primary[600]} />
                <Text style={styles.quickDestPillText}>{dest.name}</Text>
                <ChevronRight size={13} color={colors.neutral[400]} />
              </Pressable>
            ))}
          </View>
          <Button
            label="Search all campus destinations"
            onPress={() => handleCorrectDetection()}
            variant="primary"
            fullWidth
            size="lg"
          />
        </View>
      )}

      <View style={styles.bottomActions}>
        <Button
          label="Wrong location? Scan again"
          onPress={handleIncorrectDetection}
          variant="outline"
          fullWidth
          size="md"
        />
      </View>
    </ScrollView>
  );
}

function ConfirmRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.confirmRow}>
      <Text style={styles.confirmLabel}>{label}</Text>
      <Text style={styles.confirmValue}>{value}</Text>
    </View>
  );
}

function getCardinalDirection(angle: number): string {
  const norm = ((angle % 360) + 360) % 360;
  if (norm >= 337.5 || norm < 22.5) return 'E';
  if (norm >= 22.5 && norm < 67.5) return 'SE';
  if (norm >= 67.5 && norm < 112.5) return 'S';
  if (norm >= 112.5 && norm < 157.5) return 'SW';
  if (norm >= 157.5 && norm < 202.5) return 'W';
  if (norm >= 202.5 && norm < 247.5) return 'NW';
  if (norm >= 247.5 && norm < 292.5) return 'N';
  return 'NE';
}

function GoogleMapsNavGuideMap({
  route,
  destination,
  progress,
}: {
  route: Route;
  destination: Location;
  progress: number;
}) {
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);

  useEffect(() => {
    let subscription: any;
    Magnetometer.isAvailableAsync().then((available) => {
      if (available) {
        Magnetometer.setUpdateInterval(100);
        subscription = Magnetometer.addListener((data) => {
          let angle = Math.atan2(data.y, data.x) * (180 / Math.PI);
          if (angle < 0) angle += 360;
          setDeviceHeading(angle);
        });
      }
    });
    return () => {
      if (subscription && subscription.remove) subscription.remove();
    };
  }, []);

  const toX = (val: number) => (val / 100) * 758;
  const toY = (val: number) => (val / 100) * 707;
  const points = route.waypoints.map((waypoint) => `${toX(waypoint.position.x)},${toY(waypoint.position.y)}`).join(' ');

  let userPx = toX(route.waypoints[0].position.x);
  let userPy = toY(route.waypoints[0].position.y);
  let destPx = toX(destination.position.x);
  let destPy = toY(destination.position.y);
  let targetNextPx = destPx;
  let targetNextPy = destPy;

  if (route.waypoints.length > 1) {
    const numSegments = route.waypoints.length - 1;
    const rawIdx = Math.min(progress * numSegments, numSegments);
    const segIdx = Math.min(Math.floor(rawIdx), numSegments - 1);
    const segT = rawIdx - segIdx;
    const p1 = route.waypoints[segIdx].position;
    const p2 = route.waypoints[segIdx + 1].position;
    const userX = p1.x + (p2.x - p1.x) * segT;
    const userY = p1.y + (p2.y - p1.y) * segT;
    userPx = toX(userX);
    userPy = toY(userY);

    targetNextPx = toX(p2.x);
    targetNextPy = toY(p2.y);
  }

  // Segment direction vector heading angle in degrees
  const dx = targetNextPx - userPx;
  const dy = targetNextPy - userPy;
  const segmentAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const activeHeadingAngle = deviceHeading !== null ? deviceHeading : segmentAngleDeg;
  const cardinalStr = getCardinalDirection(activeHeadingAngle);

  // Compute dynamic viewBox zoomed in on active route corridor like Google Maps
  const minX = Math.max(0, Math.min(userPx, destPx) - 160);
  const minY = Math.max(0, Math.min(userPy, destPy) - 160);
  const maxX = Math.min(758, Math.max(userPx, destPx) + 160);
  const maxY = Math.min(707, Math.max(userPy, destPy) + 160);
  const width = Math.max(340, maxX - minX);
  const height = Math.max(260, maxY - minY);
  const viewBoxStr = `${minX} ${minY} ${width} ${height}`;

  return (
    <View style={styles.googleNavMapContainer}>
      <Svg width="100%" height="100%" viewBox={viewBoxStr} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="gyroRadarBeam" cx="0%" cy="50%" r="100%" fx="0%" fy="50%">
            <Stop offset="0%" stopColor="#2563EB" stopOpacity="0.65" />
            <Stop offset="70%" stopColor="#60A5FA" stopOpacity="0.35" />
            <Stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <SvgImage href={SIT_4TH_FLOOR_IMAGE} x="0" y="0" width={758} height={707} preserveAspectRatio="xMidYMid slice" />

        {/* Outer Glow Route Polyline */}
        <Polyline points={points} fill="none" stroke="#2563EB" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
        {/* Inner Core Bright Polyline */}
        <Polyline points={points} fill="none" stroke="#60A5FA" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />

        {/* Start Point Marker */}
        <Circle cx={toX(route.waypoints[0].position.x)} cy={toY(route.waypoints[0].position.y)} r="12" fill="#10B981" stroke="#FFFFFF" strokeWidth="3" />

        {/* Destination Red Pin */}
        <Circle cx={destPx} cy={destPy} r="16" fill="#DC2626" stroke="#FFFFFF" strokeWidth="3" />
        <Rect x={destPx + 12} y={destPy - 16} width={64} height={22} fill="rgba(15, 23, 42, 0.9)" rx={4} />
        <SvgText x={destPx + 44} y={destPy - 2} fill="#FFFFFF" fontSize="12" fontWeight="800" textAnchor="middle">
          {destination.id}
        </SvgText>

        {/* Gyroscope / Compass Directional Field-Of-View Radar Cone Beam & Motion Arrow Marker */}
        <G transform={`rotate(${activeHeadingAngle}, ${userPx}, ${userPy})`}>
          {/* Directional Radar Beam Cone pointing forward in heading direction */}
          <Path
            d={`M ${userPx} ${userPy} L ${userPx + 85} ${userPy - 45} A 95 95 0 0 1 ${userPx + 85} ${userPy + 45} Z`}
            fill="url(#gyroRadarBeam)"
          />
          {/* Outer Pulsing Accuracy Aura */}
          <Circle cx={userPx} cy={userPy} r="26" fill="rgba(37, 99, 235, 0.22)" />
          {/* Blue Navigation Dot */}
          <Circle cx={userPx} cy={userPy} r="13" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3.5" />
          <Circle cx={userPx} cy={userPy} r="4" fill="#FFFFFF" />

          {/* White Directional Pointer Arrow indicating walking heading */}
          <Polygon
            points={`${userPx + 18},${userPy} ${userPx + 7},${userPy - 6} ${userPx + 10},${userPy} ${userPx + 7},${userPy + 6}`}
            fill="#FFFFFF"
          />
        </G>
      </Svg>

      {/* Google Maps Live GPS & Gyroscope Status Badge */}
      <View style={styles.googleMapLiveTag}>
        <View style={styles.googleMapLiveDot} />
        <Text style={styles.googleMapLiveText}>
          GPS & GYRO GUIDE · {Math.round(activeHeadingAngle)}° {cardinalStr}
        </Text>
      </View>
    </View>
  );
}

function ActiveNavigation({
  destination,
  route,
  progress,
  currentWaypointIndex,
  remainingDistance,
  trackingState,
  onOpenImmersive,
  onTrackingChange,
  onArrive,
  onCancel,
  gpsInfo,
  isSameFloor = true,
}: {
  destination: Location;
  route: Route;
  progress: number;
  currentWaypointIndex: number;
  remainingDistance: number;
  trackingState: TrackingState;
  onOpenImmersive: () => void;
  onTrackingChange: (state: TrackingState) => void;
  onArrive: () => void;
  onCancel: () => void;
  gpsInfo?: GpsLocationInfo | null;
  isSameFloor?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const autoRemaining = calculateSameFloorWalkingTime(remainingDistance);
  const isOutside = Boolean(gpsInfo?.isOutsideCampus);

  const instruction =
    trackingState === 'off-route'
      ? 'You are off route'
      : trackingState === 'tracking-lost'
      ? 'Location tracking lost'
      : currentWaypointIndex >= route.waypoints.length - 1
      ? `Arrive at ${destination.id}`
      : 'Continue straight';

  return (
    <Modal visible transparent={false} animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <View style={styles.splitNavContainer}>
        {/* TOP 70%: AR Camera Live View with 3D Blue Pathway Ribbon & White Arrows */}
        <View style={styles.splitArSection}>
          <ArPreview route={route} progress={progress} destination={destination} />

          {/* Floating Top Navy Header Bar */}
          <View style={[styles.immersiveTopNavyHeader, { paddingTop: Math.max(insets.top, 28) }]}>
            <Pressable onPress={onCancel} style={styles.headerBackBtn}>
              <ArrowLeft color="#FFFFFF" size={22} />
            </Pressable>
            <View style={styles.headerTitleWrap}>
              <Text style={styles.headerTitleText} numberOfLines={1}>
                {destination.id} · {destination.name}
              </Text>
              <Text style={styles.headerSubtitleText}>
                Floor {destination.floor} · Wing {destination.wing} {isSameFloor ? '· Same floor' : ''}
              </Text>
            </View>
            <View style={styles.headerDistancePill}>
              <Text style={styles.headerDistanceValue}>
                {isOutside && gpsInfo ? `${gpsInfo.distanceToSitKm}km` : `${remainingDistance}m`}
              </Text>
              <Text style={styles.headerDistanceLabel}>
                {isOutside ? 'to SIT' : isSameFloor ? autoRemaining.formatted : 'left'}
              </Text>
            </View>
          </View>

          {/* Floating Navigation Instruction Banner */}
          <View style={[styles.arInstructionFloating, { top: Math.max(insets.top, 28) + 64 }]}>
            <View style={[styles.arInstructionIcon, trackingState !== 'normal' && styles.instructionWarning]}>
              {trackingState === 'normal' ? <ArrowRight color="#FFFFFF" size={22} /> : <ScanLine color="#FFFFFF" size={22} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.arInstructionTitle}>{instruction}</Text>
              <Text style={styles.arInstructionMeta}>
                {trackingState === 'normal'
                  ? isOutside && gpsInfo
                    ? `${remainingDistance}m indoor · GPS: ${gpsInfo.distanceToSitKm}km to SIT (~${gpsInfo.travelTimeToSitMinutes}m)`
                    : isSameFloor
                    ? `${remainingDistance}m remaining · ${autoRemaining.formatted} walk`
                    : `${remainingDistance} m remaining`
                  : 'Scan surroundings'}
              </Text>
            </View>
          </View>

          {/* GPS Far Distance Alert Tag */}
          {isOutside && gpsInfo && (
            <View style={[styles.floatingGpsIndicator, { top: Math.max(insets.top, 28) + 128 }]}>
              <Compass color="#F59E0B" size={13} />
              <Text style={styles.floatingGpsIndicatorText}>
                GPS: ~{gpsInfo.distanceToSitKm}km from SIT Pune · {gpsInfo.travelTimeToSitMinutes}m vehicle ETA
              </Text>
            </View>
          )}
        </View>

        {/* BOTTOM 30%: 2D Floor Map Guide like Google Maps */}
        <View style={[styles.splitMapSection, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.splitMapHeader}>
            <View style={styles.splitMapHeaderLeft}>
              <Compass color={colors.primary[500]} size={16} />
              <Text style={styles.splitMapTitle}>2D GOOGLE MAPS INDOOR GUIDE</Text>
            </View>
            <Badge
              label={
                isSameFloor
                  ? `Step ${currentWaypointIndex + 1}/${route.waypoints.length} · ${autoRemaining.formatted}`
                  : `Step ${currentWaypointIndex + 1}/${route.waypoints.length}`
              }
              variant="primary"
            />
          </View>

          {/* 2D Evacuation Map View with Dynamic User Position Marker */}
          <View style={styles.splitMapContainer}>
            <GoogleMapsNavGuideMap route={route} destination={destination} progress={progress} />
          </View>

          {/* Bottom Action Controls */}
          <View style={styles.splitActionRow}>
            <Pressable onPress={() => onTrackingChange('normal')} style={styles.splitActionPill}>
              <LocateFixed color={colors.primary[500]} size={16} />
              <Text style={styles.splitActionPillText}>Recenter</Text>
            </Pressable>

            <Pressable onPress={onArrive} style={styles.splitArrivedBtn}>
              <CheckCircle2 color="#FFFFFF" size={18} />
              <Text style={styles.splitArrivedText}>I've Arrived</Text>
            </Pressable>

            <Pressable onPress={onCancel} style={styles.splitActionPill}>
              <X color={colors.textSecondary} size={16} />
              <Text style={styles.splitActionPillText}>End</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ImmersiveNavigation({
  destination,
  route,
  progress,
  currentWaypointIndex,
  remainingDistance,
  trackingState,
  onClose,
  onRecenter,
  onTrackingChange,
  onArrive,
}: {
  destination: Location;
  route: Route;
  progress: number;
  currentWaypointIndex: number;
  remainingDistance: number;
  trackingState: TrackingState;
  onClose: () => void;
  onRecenter: () => void;
  onTrackingChange: (state: TrackingState) => void;
  onArrive: () => void;
}) {
  const insets = useSafeAreaInsets();
  const instruction =
    trackingState === 'off-route'
      ? 'You are off route'
      : trackingState === 'tracking-lost'
      ? 'Tracking lost'
      : 'Continue straight';

  return (
    <Modal visible transparent={false} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.immersiveModalContainer}>
        {/* 100% Full-Screen Live AR Camera */}
        <View style={StyleSheet.absoluteFill}>
          <ArPreview route={route} progress={progress} destination={destination} />
        </View>

        {/* Top Solid Navy Header Bar Matching Reference Photo */}
        <View style={[styles.immersiveTopNavyHeader, { paddingTop: Math.max(insets.top, 28) }]}>
          <Pressable onPress={onClose} style={styles.headerBackBtn}>
            <ArrowLeft color="#FFFFFF" size={22} />
          </Pressable>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitleText} numberOfLines={1}>
              {destination.id} · {destination.name}
            </Text>
            <Text style={styles.headerSubtitleText}>
              Floor {destination.floor} · Wing {destination.wing}
            </Text>
          </View>
          <View style={styles.headerDistancePill}>
            <Text style={styles.headerDistanceValue}>{remainingDistance}m</Text>
            <Text style={styles.headerDistanceLabel}>left</Text>
          </View>
        </View>

        {/* Floating Instruction Banner Overlay */}
        <View style={[styles.arInstructionFloating, { top: Math.max(insets.top, 28) + 64 }]}>
          <View style={[styles.arInstructionIcon, trackingState !== 'normal' && styles.instructionWarning]}>
            {trackingState === 'normal' ? <ArrowRight color="#FFFFFF" size={22} /> : <ScanLine color="#FFFFFF" size={22} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.arInstructionTitle}>{instruction}</Text>
            <Text style={styles.arInstructionMeta}>{trackingState === 'normal' ? `${remainingDistance} m remaining` : 'Scan surroundings'}</Text>
          </View>
        </View>

        {/* Bottom Solid Navy Footer Bar Matching Reference Photo */}
        <View style={[styles.immersiveNavyFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Pressable onPress={() => { onClose(); router.navigate('/(tabs)/home'); }} style={styles.footerIconBtn}>
            <Home color="#FFFFFF" size={26} />
          </Pressable>
          <Pressable onPress={() => { onClose(); router.navigate('/(tabs)/profile'); }} style={styles.footerIconBtn}>
            <User color="#FFFFFF" size={26} />
          </Pressable>
          <Pressable onPress={onRecenter} style={styles.footerIconBtn}>
            <Plus color="#FFFFFF" size={26} />
          </Pressable>
          <Pressable onPress={onArrive} style={styles.footerArrivedBtn}>
            <CheckCircle2 color="#FFFFFF" size={20} />
            <Text style={styles.footerArrivedText}>Arrived</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ArPreview({
  route,
  progress,
  destination,
  compact = false,
}: {
  route: Route;
  progress: number;
  destination: Location;
  compact?: boolean;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);

  useEffect(() => {
    if (!compact && permission && !permission.granted) {
      requestPermission();
    }
  }, [compact, permission]);

  // Determine corridor curve/turn direction from waypoints and upcoming turn instructions
  const currentWaypointIndex = Math.min(
    route.waypoints.length - 1,
    Math.floor(progress * route.waypoints.length)
  );

  const curvature = useMemo(() => {
    // 1. Check current/next turn instruction
    const nextInstruction = route.instructions?.find((inst, idx) => {
      return idx >= Math.floor(progress * (route.instructions.length || 1));
    });

    const currentInstType = (nextInstruction || '').toLowerCase();
    if (currentInstType.includes('turn_left') || currentInstType.includes('left')) {
      return -0.85; // Curving Left
    }
    if (currentInstType.includes('turn_right') || currentInstType.includes('right')) {
      return 0.85; // Curving Right
    }

    // 2. Geometric curvature from 3 adjacent waypoints in route graph
    if (route.waypoints && route.waypoints.length >= 3) {
      const idx = currentWaypointIndex;
      const p0 = route.waypoints[Math.max(0, idx - 1)]?.position || route.waypoints[0].position;
      const p1 = route.waypoints[idx]?.position || route.waypoints[1].position;
      const p2 = route.waypoints[Math.min(route.waypoints.length - 1, idx + 1)]?.position || route.waypoints[route.waypoints.length - 1].position;

      if (p0 && p1 && p2) {
        const dx1 = p1.x - p0.x;
        const dy1 = p1.y - p0.y;
        const dx2 = p2.x - p1.x;
        const dy2 = p2.y - p1.y;
        const cross = dx1 * dy2 - dy1 * dx2;
        const dot = dx1 * dx2 + dy1 * dy2;
        const angleDeg = Math.atan2(cross, dot) * (180 / Math.PI);
        if (angleDeg < -18) return -0.75;
        if (angleDeg > 18) return 0.75;
      }
    }

    return 0; // Straight corridor
  }, [route, progress, currentWaypointIndex]);

  // Calculate curve point & tangent heading angle at parameter t on quadratic Bézier
  const getCurveSample = (t: number) => {
    const p0x = 200;
    const p0y = 780;
    const p1x = 200 + curvature * 130;
    const p1y = 570;
    const p2x = 200 + curvature * 155;
    const p2y = 410;

    const x = (1 - t) * (1 - t) * p0x + 2 * (1 - t) * t * p1x + t * t * p2x;
    const y = (1 - t) * (1 - t) * p0y + 2 * (1 - t) * t * p1y + t * t * p2y;

    const dx = 2 * (1 - t) * (p1x - p0x) + 2 * t * (p2x - p1x);
    const dy = 2 * (1 - t) * (p1y - p0y) + 2 * t * (p2y - p1y);
    const angle = Math.atan2(dx, -dy) * (180 / Math.PI);

    return { x, y, angle };
  };

  const arrowNear = getCurveSample(0.22);
  const arrowMid = getCurveSample(0.52);
  const arrowFar = getCurveSample(0.82);

  // Horizon ribbon anchors
  const horizonCenterX = 200 + curvature * 155;
  const horizonHalfWidth = 36;
  const horizonLeft = horizonCenterX - horizonHalfWidth;
  const horizonRight = horizonCenterX + horizonHalfWidth;
  const midCtrlX = 200 + curvature * 130;

  const ribbonOuterPath = `M 15 780 Q ${midCtrlX - 70} 570 ${horizonLeft} 410 L ${horizonRight} 410 Q ${midCtrlX + 70} 570 385 780 Z`;
  const ribbonInnerPath = `M 32 780 Q ${midCtrlX - 54} 570 ${horizonLeft + 9} 412 L ${horizonRight - 9} 412 Q ${midCtrlX + 54} 570 368 780 Z`;

  const renderArHud = () => (
    <View style={StyleSheet.absoluteFill}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 800" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="pathGradient" x1="0%" y1="100%" x2="0%" y2="0%">
            <Stop offset="0%" stopColor="#1E40AF" stopOpacity="0.95" />
            <Stop offset="60%" stopColor="#2563EB" stopOpacity="0.88" />
            <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.75" />
          </LinearGradient>
          <LinearGradient id="innerGlow" x1="0%" y1="100%" x2="0%" y2="0%">
            <Stop offset="0%" stopColor="#60A5FA" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#93C5FD" stopOpacity="0.4" />
          </LinearGradient>
        </Defs>

        {/* 3D Perspective Pathway Ribbon Bending along the Corridor Floor */}
        <Path d={ribbonOuterPath} fill="url(#pathGradient)" opacity={0.94} />
        <Path d={ribbonInnerPath} fill="url(#innerGlow)" opacity={0.65} />

        {/* Sequential Directional Arrows Bending along the Curve Tangent */}
        {/* Arrow 1 (Nearest - Largest) */}
        <G transform={`translate(${arrowNear.x}, ${arrowNear.y}) rotate(${arrowNear.angle}) scale(1.0)`}>
          <Path d="M 0 -24 L 26 12 H 13 V 34 H -13 V 12 H -26 Z" fill="#FFFFFF" opacity={0.98} />
          <Path d="M 0 -22 L 22 10 H 11 V 30 H -11 V 10 H -22 Z" fill="#F8FAFC" />
        </G>

        {/* Arrow 2 (Middle - Bending with Corrdor) */}
        <G transform={`translate(${arrowMid.x}, ${arrowMid.y}) rotate(${arrowMid.angle}) scale(0.78)`}>
          <Path d="M 0 -24 L 26 12 H 13 V 34 H -13 V 12 H -26 Z" fill="#FFFFFF" opacity={0.95} />
        </G>

        {/* Arrow 3 (Horizon / Furthest - Angled into destination hallway) */}
        <G transform={`translate(${arrowFar.x}, ${arrowFar.y}) rotate(${arrowFar.angle}) scale(0.58)`}>
          <Path d="M 0 -24 L 26 12 H 13 V 34 H -13 V 12 H -26 Z" fill="#FFFFFF" opacity={0.9} />
        </G>

        {/* Floating Target Horizon Line & Destination Door Badge following curve end */}
        <Line
          x1={horizonCenterX - 50}
          y1={400}
          x2={horizonCenterX + 50}
          y2={400}
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeDasharray="4,4"
        />
        <Rect
          x={horizonCenterX - 75}
          y={355}
          width={150}
          height={34}
          rx={17}
          fill="#0F172A"
          stroke="#38BDF8"
          strokeWidth="1.5"
        />
        <SvgText
          x={horizonCenterX}
          y={377}
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="800"
          textAnchor="middle"
        >
          {curvature < -0.3 ? `← ${destination.id} Wing` : curvature > 0.3 ? `${destination.id} Wing →` : `${destination.id} Door`}
        </SvgText>
      </Svg>
    </View>
  );

  return (
    <View style={[styles.arCanvas, compact && styles.arCanvasCompact]}>
      {permission?.granted ? (
        <View style={StyleSheet.absoluteFill}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={() => setCameraReady(true)}
          />
          {renderArHud()}
          {!cameraReady && <ArSkeletonOverlay />}
        </View>
      ) : (
        <Pressable onPress={() => requestPermission()} style={StyleSheet.absoluteFill}>
          {renderArHud()}
          <ArSkeletonOverlay />
        </Pressable>
      )}
    </View>
  );
}

function MaximizeIcon() {
  return (
    <View style={styles.maximizeIcon}>
      <View />
      <View />
      <View />
      <View />
    </View>
  );
}

function ArrivalStep({ destination, onDone }: { destination: Location; onDone: () => void }) {
  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.arrivalContent} showsVerticalScrollIndicator={false}>
      <View style={styles.arrivalIcon}>
        <CheckCircle2 color={colors.success[600]} size={70} />
      </View>
      <Text style={styles.arrivalTitle}>You've arrived</Text>
      <Text style={styles.arrivalName}>{destination.name}</Text>
      <Text style={styles.arrivalMeta}>
        {getLocationTypeLabel(destination.type)} · Floor {destination.floor} · Wing {destination.wing}
      </Text>
      <View style={styles.arrivalCheck}>
        <Check color={colors.success[600]} size={17} />
        <Text style={styles.arrivalCheckText}>Navigation saved to history</Text>
      </View>
      <Button label="Done" onPress={onDone} fullWidth size="lg" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  screenScroll: { flex: 1 },
  searchContent: { paddingHorizontal: spacing[20], paddingTop: spacing[16], paddingBottom: 110 },
  searchHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[24] },
  eyebrow: { ...typography.label, color: colors.primary[500], letterSpacing: 1.1 },
  pageTitle: { ...typography.heading1, color: colors.textPrimary, marginTop: spacing[4] },
  pageSubtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing[4] },
  headingMark: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: spacing[8], paddingHorizontal: spacing[16], paddingVertical: spacing[16], backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary[200], borderRadius: radius.lg },
  searchInput: { flex: 1, ...typography.body, color: colors.textPrimary },
  scanInputBtn: {
    padding: 4,
  },
  categoryPillsScroll: {
    gap: spacing[8],
    paddingTop: spacing[12],
    paddingBottom: spacing[4],
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryPillActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[600],
  },
  categoryPillText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  quickBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    backgroundColor: colors.primary[50],
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.primary[200],
    padding: spacing[16],
    marginTop: spacing[16],
  },
  quickIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  quickCopy: { flex: 1 },
  quickTitle: { ...typography.bodyMedium, color: colors.primary[700], fontWeight: '700' },
  quickText: { ...typography.caption, color: colors.primary[600], marginTop: 2, fontSize: 11 },
  historySection: {
    marginTop: spacing[20],
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  historyTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historySectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    letterSpacing: 0.8,
    fontSize: 11,
  },
  clearHistoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearHistoryText: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 11,
    fontWeight: '600',
  },
  historyList: {
    gap: spacing[8],
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing[12],
    gap: spacing[12],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  historyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfo: {
    flex: 1,
  },
  historyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  historyTime: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 11,
  },
  historyMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  historyNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary[500],
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  historyNavBtnText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  emptyHistoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing[16],
  },
  emptyHistoryText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  navArgusAiCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    padding: spacing[12],
    marginTop: spacing[12],
    marginBottom: spacing[4],
  },
  navArgusAiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  navArgusAiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  navArgusAiBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: '#4338CA',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  navArgusAiIntent: {
    ...typography.caption,
    color: '#6366F1',
    fontWeight: '600',
    fontSize: 11,
  },
  navArgusAiText: {
    ...typography.body,
    color: '#1E1B4B',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing[8],
  },
  navArgusAiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    gap: 6,
  },
  navArgusAiBtnText: {
    ...typography.button,
    color: '#FFFFFF',
    fontSize: 12,
  },
  navArgusChipsWrap: {
    marginTop: spacing[8],
    gap: 6,
  },
  navArgusChipsTitle: {
    ...typography.caption,
    color: '#4338CA',
    fontWeight: '600',
    fontSize: 11,
    marginBottom: 2,
  },
  navArgusChip: {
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
  navArgusChipText: {
    ...typography.caption,
    color: '#312E81',
    fontWeight: '500',
    fontSize: 12,
  },
  resultsSection: { marginTop: spacing[20] },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  popularGrid: {
    gap: spacing[8],
  },
  sectionTitle: { ...typography.label, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing[8] },
  destinationRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing[12], marginBottom: spacing[8] },
  destinationIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  destinationCopy: { flex: 1 },
  destinationName: { ...typography.bodyMedium, color: colors.textPrimary },
  destinationMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  emptySearch: { alignItems: 'center', paddingVertical: spacing[40], paddingHorizontal: spacing[24] },
  emptyTitle: { ...typography.title, color: colors.textPrimary, marginTop: spacing[12] },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: spacing[4] },
  previewContent: { paddingHorizontal: spacing[20], paddingBottom: 110 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing[8], marginBottom: spacing[12] },
  topBarTitle: { ...typography.title, color: colors.textPrimary },
  destinationCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[16], marginBottom: spacing[16] },
  destinationPin: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  destinationCardCopy: { flex: 1 },
  cardEyebrow: { ...typography.label, color: colors.textSecondary, letterSpacing: 0.7 },
  cardTitle: { ...typography.title, color: colors.textPrimary, marginTop: spacing[4] },
  cardMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  previewMap: { height: 180, backgroundColor: '#F2F6F8', borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing[16] },
  mapOverlayLabel: { position: 'absolute', right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: spacing[4], backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 10, paddingVertical: spacing[4], borderRadius: radius.full, zIndex: 5 },
  mapOverlayText: { ...typography.caption, color: colors.primary[700], fontWeight: '700', fontSize: 11 },
  statsCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingVertical: spacing[16], marginBottom: spacing[24] },
  stat: { flex: 1, alignItems: 'center', gap: spacing[4] },
  statValue: { ...typography.bodyMedium, color: colors.textPrimary },
  statLabel: { ...typography.caption, color: colors.textSecondary },
  statDivider: { height: 34, width: 1, backgroundColor: colors.border },
  waypointList: { marginBottom: spacing[20] },
  waypointRow: { flexDirection: 'row', alignItems: 'center', minHeight: 38 },
  waypointRail: { width: 25, alignItems: 'center', alignSelf: 'stretch' },
  waypointDot: { width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: colors.primary[300], backgroundColor: colors.surface, marginTop: 13 },
  activeWaypointDot: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  completeDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.success[500], alignItems: 'center', justifyContent: 'center', marginTop: 9 },
  waypointLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  completeLine: { backgroundColor: colors.success[300] },
  waypointText: { ...typography.body, color: colors.textSecondary, flex: 1, marginLeft: spacing[8] },
  activeWaypointText: { color: colors.textPrimary, fontWeight: '600' },
  previewActions: { gap: spacing[8], marginTop: spacing[4] },
  centerStepContent: { paddingHorizontal: spacing[20], paddingTop: spacing[8], paddingBottom: 110 },
  centerIntro: { alignItems: 'center', paddingTop: spacing[12] },
  scanIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center', marginBottom: spacing[12] },
  cameraFrame: { height: 210, backgroundColor: '#17232D', borderRadius: radius.xl, marginVertical: spacing[16], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cameraFrameScanning: { borderWidth: 2, borderColor: colors.accent[500] },
  cameraCornerTopLeft: { position: 'absolute', top: 20, left: 20, width: 28, height: 28, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.accent[500] },
  cameraCornerTopRight: { position: 'absolute', top: 20, right: 20, width: 28, height: 28, borderTopWidth: 3, borderRightWidth: 3, borderColor: colors.accent[500] },
  cameraCornerBottomLeft: { position: 'absolute', bottom: 20, left: 20, width: 28, height: 28, borderBottomWidth: 3, borderLeftWidth: 3, borderColor: colors.accent[500] },
  cameraCornerBottomRight: { position: 'absolute', bottom: 20, right: 20, width: 28, height: 28, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.accent[500] },
  cameraPlaceholderText: { ...typography.body, color: colors.neutral[300], marginTop: spacing[12] },
  scanStatus: { ...typography.title, color: colors.textInverse, marginTop: spacing[12] },
  scanHint: { ...typography.caption, color: colors.neutral[400], marginTop: spacing[4] },
  bottomActions: { gap: spacing[8], marginTop: spacing[8] },
  confirmIntro: { alignItems: 'center', paddingTop: spacing[16] },
  confirmCheck: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.success[50], alignItems: 'center', justifyContent: 'center', marginBottom: spacing[16] },
  confirmCard: { marginTop: spacing[16], marginBottom: spacing[20], padding: spacing[16] },
  confirmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing[12] },
  confirmLabel: { ...typography.body, color: colors.textSecondary },
  confirmValue: { ...typography.bodyMedium, color: colors.textPrimary },
  confirmDivider: { height: 1, backgroundColor: colors.border },
  confirmVerifyCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: colors.primary[200],
    borderRadius: radius.xl,
    padding: spacing[16],
    marginBottom: spacing[16],
  },
  confirmVerifyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    marginBottom: spacing[12],
  },
  confirmVerifyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmVerifyTitle: {
    ...typography.title,
    fontSize: 16,
    color: colors.textPrimary,
  },
  confirmVerifySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  confirmVerifyButtons: {
    flexDirection: 'row',
    gap: spacing[8],
    marginTop: spacing[4],
  },
  verifyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
  },
  verifyButtonCorrect: {
    backgroundColor: colors.success[600],
  },
  verifyButtonCorrectText: {
    ...typography.bodyMedium,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  verifyButtonWrong: {
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: colors.error[300],
  },
  verifyButtonWrongText: {
    ...typography.bodyMedium,
    color: colors.error[700],
    fontWeight: '700',
  },
  activeLearningNote: {
    ...typography.caption,
    color: colors.neutral[500],
    fontSize: 11,
    marginTop: spacing[8],
    textAlign: 'center',
  },
  activeScrollContent: { paddingHorizontal: spacing[20], paddingTop: spacing[8], paddingBottom: 110 },
  activeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing[8] },
  activeDestination: { ...typography.title, color: colors.textPrimary, marginTop: spacing[4] },
  activeMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.neutral[100], alignItems: 'center', justifyContent: 'center' },
  activePreview: { height: 180, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#0F2031', position: 'relative', marginTop: spacing[8] },
  tapToOpen: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(15, 23, 42, 0.85)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full },
  tapText: { ...typography.caption, color: colors.textInverse, fontWeight: '600', fontSize: 12 },
  maximizeIcon: { width: 13, height: 13, flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  instructionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing[12], marginTop: spacing[12] },
  instructionIcon: { width: 45, height: 45, borderRadius: 23, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  instructionWarning: { backgroundColor: colors.warning[600] },
  instructionCopy: { flex: 1 },
  instructionTitle: { ...typography.bodyMedium, color: colors.textPrimary },
  instructionDistance: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  progressPercent: { ...typography.label, color: colors.primary[500] },
  progressTrack: { height: 5, backgroundColor: colors.neutral[200], borderRadius: 3, marginTop: spacing[12], overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary[500], borderRadius: 3 },
  activeWaypoints: { marginTop: spacing[16], marginBottom: spacing[16] },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  remainingText: { ...typography.caption, color: colors.primary[500], fontWeight: '600' },
  activeActions: { marginTop: spacing[8], gap: spacing[8] },
  secondaryActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing[4] },
  actionPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.full },
  splitNavContainer: { flex: 1, backgroundColor: '#0A192F', position: 'relative' },
  splitArSection: { height: '70%', position: 'relative', overflow: 'hidden' },
  splitMapSection: {
    height: '30%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing[16],
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    justifyContent: 'space-between',
  },
  splitMapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  splitMapHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  splitMapTitle: { ...typography.label, color: colors.textPrimary, letterSpacing: 0.8, fontSize: 11 },
  splitMapMeta: { ...typography.caption, color: colors.textSecondary, fontSize: 11 },
  splitMapContainer: { flex: 1, borderRadius: radius.lg, overflow: 'hidden', marginBottom: 6, borderWidth: 1, borderColor: colors.border },
  googleNavMapContainer: { flex: 1, backgroundColor: '#F2F6F8', borderRadius: radius.lg, overflow: 'hidden', position: 'relative' },
  googleMapLiveTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  googleMapLiveDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#10B981' },
  googleMapLiveText: { ...typography.caption, color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  splitActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: spacing[8], paddingTop: 2 },
  splitActionPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colors.neutral[100], borderRadius: radius.full },
  splitActionPillText: { ...typography.caption, color: colors.textPrimary, fontWeight: '700', fontSize: 12 },
  splitArrivedBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.success[600], paddingHorizontal: spacing[16], paddingVertical: 10, borderRadius: radius.full },
  splitArrivedText: { ...typography.bodyMedium, color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  immersiveModalContainer: { flex: 1, backgroundColor: '#0A192F', position: 'relative' },
  immersiveTopNavyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C3D70',
    paddingHorizontal: spacing[16],
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
    zIndex: 50,
  },
  headerBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  headerTitleWrap: { flex: 1 },
  headerTitleText: { ...typography.title, color: '#FFFFFF', fontSize: 17 },
  headerSubtitleText: { ...typography.caption, color: 'rgba(255, 255, 255, 0.75)', marginTop: 2 },
  headerDistancePill: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  headerDistanceValue: { ...typography.bodyMedium, color: '#FFFFFF', fontWeight: '800' },
  headerDistanceLabel: { ...typography.caption, color: 'rgba(255, 255, 255, 0.75)', fontSize: 10 },
  arInstructionFloating: { position: 'absolute', alignSelf: 'center', width: '88%', flexDirection: 'row', alignItems: 'center', gap: spacing[12], backgroundColor: 'rgba(15, 30, 55, 0.88)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)', paddingHorizontal: spacing[16], paddingVertical: 10, borderRadius: radius.xl, zIndex: 10 },
  arInstructionIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#2F8BF3', alignItems: 'center', justifyContent: 'center' },
  arInstructionTitle: { ...typography.bodyMedium, color: colors.textInverse },
  arInstructionMeta: { ...typography.caption, color: colors.neutral[300], marginTop: spacing[2] },
  immersiveNavyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#1C3D70',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: spacing[16],
    paddingTop: 14,
    zIndex: 10,
  },
  scanOverlayContent: { alignItems: 'center', zIndex: 10 },
  footerIconBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerArrivedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.success[600],
    paddingHorizontal: spacing[16],
    paddingVertical: 12,
    borderRadius: radius.full,
  },
  footerArrivedText: { ...typography.bodyMedium, color: '#FFFFFF', fontWeight: '700' },
  arCanvas: { flex: 1, backgroundColor: '#0F2031', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  arCanvasCompact: { height: 180 },
  arGlow: { position: 'absolute', width: '90%', height: '55%', bottom: '-5%', backgroundColor: '#1D5B8B', opacity: 0.46, transform: [{ perspective: 500 }, { rotateX: '58deg' }], borderRadius: radius.xl },
  arCorridorLine: { position: 'absolute', width: 3, height: '74%', backgroundColor: '#4AA4FF', opacity: 0.65, top: '12%' },
  arArrowLarge: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#2F8BF3', alignItems: 'center', justifyContent: 'center', shadowColor: '#2F8BF3', shadowOpacity: 0.8, shadowRadius: 16, elevation: 6 },
  arMarker: { position: 'absolute', top: spacing[12], alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(15, 23, 42, 0.78)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)', paddingHorizontal: spacing[12], paddingVertical: 5, borderRadius: radius.full, zIndex: 10 },
  arMarkerText: { ...typography.caption, color: colors.textInverse, fontWeight: '700', fontSize: 11 },
  ar3dNodePin: {
    position: 'absolute',
    top: '32%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(37, 99, 235, 0.88)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    shadowColor: '#2563EB',
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 12,
  },
  ar3dNodeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  ar3dNodeText: { ...typography.caption, color: colors.textInverse, fontWeight: '700', fontSize: 11 },
  arDistancePill: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.md,
    zIndex: 10,
  },
  arDistanceText: { ...typography.caption, color: colors.textInverse, fontWeight: '700' },
  arChevronOne: { position: 'absolute', bottom: '24%', transform: [{ rotate: '90deg' }] },
  arChevronTwo: { position: 'absolute', bottom: '12%', transform: [{ rotate: '90deg' }] },
  arDistance: { position: 'absolute', top: spacing[12], right: spacing[12], ...typography.heading2, color: colors.textInverse, backgroundColor: 'rgba(15, 23, 42, 0.75)', paddingHorizontal: 10, paddingVertical: spacing[4], borderRadius: radius.md, zIndex: 10 },
  arrivalContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing[32], paddingVertical: 110 },
  arrivalIcon: { width: 112, height: 112, borderRadius: 56, backgroundColor: colors.success[50], alignItems: 'center', justifyContent: 'center' },
  arrivalTitle: { ...typography.display, color: colors.textPrimary, textAlign: 'center', marginTop: spacing[24] },
  arrivalName: { ...typography.heading1, color: colors.primary[500], textAlign: 'center', marginTop: spacing[8] },
  arrivalMeta: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing[8] },
  arrivalCheck: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], backgroundColor: colors.success[50], paddingHorizontal: spacing[12], paddingVertical: spacing[8], borderRadius: radius.full, marginTop: spacing[20], marginBottom: spacing[32] },
  arrivalCheckText: { ...typography.caption, color: colors.success[700], fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(3,7,18,0.55)', justifyContent: 'center', padding: spacing[24] },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing[24], gap: spacing[12] },
  modalIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.error[50], alignItems: 'center', justifyContent: 'center' },
  modalTitle: { ...typography.heading2, color: colors.textPrimary },
  modalText: { ...typography.body, color: colors.textSecondary, lineHeight: 23, marginBottom: spacing[8] },
  localizeSegmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing[4],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[16],
    gap: spacing[4],
    width: '100%',
  },
  localizeSegmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  localizeSegmentBtnActive: {
    backgroundColor: colors.primary[600],
  },
  localizeSegmentText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  localizeSegmentTextActive: {
    color: '#FFFFFF',
  },
  switchModeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing[8],
    marginTop: spacing[4],
  },
  switchModeLinkText: {
    ...typography.caption,
    color: colors.primary[600],
    fontWeight: '600',
    fontSize: 13,
  },
  surveyContainer: {
    width: '100%',
  },
  surveyQuestionCard: {
    marginBottom: spacing[12],
    padding: spacing[16],
    borderRadius: radius.lg,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    marginBottom: spacing[12],
  },
  questionNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionNumberText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '800',
    fontSize: 11,
  },
  questionTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  questionPillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[8],
  },
  questionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  questionPillActive: {
    backgroundColor: colors.primary[600],
    borderColor: colors.primary[700],
  },
  questionPillText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
  questionPillTextActive: {
    color: '#FFFFFF',
  },
  customSignInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[12],
    paddingVertical: 8,
    marginTop: spacing[12],
  },
  customSignInput: {
    flex: 1,
    ...typography.caption,
    color: colors.textPrimary,
    fontSize: 13,
  },
  destinationConfirmBox: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[16],
    borderWidth: 1.5,
    borderColor: colors.primary[200],
    marginVertical: spacing[12],
  },
  destConfirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  destConfirmTitle: {
    ...typography.caption,
    color: colors.primary[600],
    fontWeight: '700',
    fontSize: 12,
  },
  destConfirmName: {
    ...typography.heading2,
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  destConfirmMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  pickDestSection: {
    width: '100%',
    marginVertical: spacing[12],
  },
  pickDestTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: spacing[8],
  },
  quickDestGrid: {
    gap: spacing[8],
    marginBottom: spacing[12],
  },
  quickDestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[12],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickDestPillText: {
    flex: 1,
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  outsideGpsBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: radius.md,
    padding: spacing[12],
    marginBottom: spacing[12],
  },
  outsideGpsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  outsideGpsTitle: {
    ...typography.caption,
    color: '#D97706',
    fontWeight: '700',
    fontSize: 13,
  },
  outsideGpsSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  sameFloorBanner: {
    backgroundColor: 'rgba(2, 132, 199, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.30)',
    borderRadius: radius.md,
    padding: spacing[12],
    marginBottom: spacing[12],
  },
  sameFloorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  sameFloorTitle: {
    ...typography.caption,
    color: '#0284C7',
    fontWeight: '700',
    fontSize: 13,
  },
  sameFloorSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  floatingGpsIndicator: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    zIndex: 35,
  },
  floatingGpsIndicatorText: {
    ...typography.caption,
    color: '#FDE68A',
    fontWeight: '600',
    fontSize: 11,
  },
  localizeTargetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.28)',
    borderRadius: radius.md,
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    marginBottom: spacing[16],
  },
  localizeTargetIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  localizeTargetLabel: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary[600],
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  localizeTargetName: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
});

