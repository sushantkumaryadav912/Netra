import { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Modal } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Play,
  Route as RouteIcon,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import { Badge, Button, Card, IconButton } from '@/src/components/ui';
import { getMapDataProvider } from '@/src/data/MapDataProvider';
import { findRoute } from '@/src/utils/astar';
import { formatLocationSubtitle, getLocationTypeLabel, searchLocations } from '@/src/utils/search';
import { useHistoryStore } from '@/src/store/historyStore';
import { useNavigationStore } from '@/src/store/navigationStore';
import { colors, radius, spacing, typography } from '@/src/theme';
import type { Location, Route } from '@/src/types';

type NavStep = 'search' | 'preview' | 'localize' | 'confirm' | 'navigating' | 'arrived';
type TrackingState = 'normal' | 'off-route' | 'tracking-lost';

export default function NavigateScreen() {
  const params = useLocalSearchParams<{ destinationId?: string }>();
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

  const searchResults = useMemo(() => query.trim() ? searchLocations(locations, query, 8) : [], [locations, query]);
  const popular = useMemo(() => ['C404', 'CSE-LAB-3', 'LIB-4F', 'STAIR-C-1'].map((id) => provider.getLocationById(id)).filter((location): location is Location => Boolean(location)), [provider]);
  const currentWaypointIndex = route ? Math.min(route.waypoints.length - 1, Math.floor(progress * route.waypoints.length)) : 0;
  const remainingDistance = route ? Math.max(0, Math.round(route.distance * (1 - progress))) : 0;

  useEffect(() => {
    if (!params.destinationId) return;
    const destination = provider.getLocationById(params.destinationId);
    if (destination) selectDestination(destination);
  }, [params.destinationId]);

  useEffect(() => {
    if (step !== 'navigating' || immersive || trackingState !== 'normal') return;
    const timer = setInterval(() => {
      setProgress((value) => Math.min(value + 0.1, 0.95));
    }, 3500);
    return () => clearInterval(timer);
  }, [immersive, step, trackingState]);

  const selectDestination = (destination: Location) => {
    const startNode = graph.nodes.find((node) => node.type === 'entrance' && node.floor === destination.floor);
    const destinationNode = graph.nodes.find((node) => node.locationId === destination.id);
    if (!startNode || !destinationNode) return;
    const nextRoute = findRoute(graph, startNode.id, destinationNode.id);
    if (!nextRoute) return;
    setDestination(destination);
    setRoute(nextRoute);
    setLocalRoute(nextRoute);
    setQuery('');
    setProgress(0.08);
    setStep('preview');
  };

  const beginNavigation = () => {
    startNavigation();
    setStep('navigating');
    setTrackingState('normal');
  };

  const scanLocation = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setLocationResult({ floor: 4, wing: 'C', landmark: 'C403', confidence: 0.94 });
      setStep('confirm');
    }, 1400);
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
      {step === 'search' && <SearchStep query={query} setQuery={setQuery} results={searchResults} popular={popular} onSelect={selectDestination} />}
      {step === 'preview' && selectedDestination && route && <PreviewStep destination={selectedDestination} route={route} onBack={finishNavigation} onStart={beginNavigation} onScan={() => setStep('localize')} />}
      {step === 'localize' && <LocalizeStep isScanning={isScanning} onScan={scanLocation} onSkip={() => setStep('preview')} />}
      {step === 'confirm' && locationResult && <ConfirmStep result={locationResult} onConfirm={beginNavigation} onRescan={() => { setLocationResult(null); setStep('localize'); }} />}
      {step === 'navigating' && selectedDestination && route && (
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
        />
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

function SearchStep({ query, setQuery, results, popular, onSelect }: { query: string; setQuery: (value: string) => void; results: ReturnType<typeof searchLocations>; popular: Location[]; onSelect: (location: Location) => void }) {
  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.searchContent} showsVerticalScrollIndicator={false}>
      <View style={styles.searchHeading}><View><Text style={styles.eyebrow}>NAVIGATION</Text><Text style={styles.pageTitle}>Where are you going?</Text><Text style={styles.pageSubtitle}>Choose a destination inside SIT.</Text></View><View style={styles.headingMark}><Navigation color={colors.textInverse} size={22} /></View></View>
      <View style={styles.searchBox}><Search color={colors.textTertiary} size={20} /><TextInput value={query} onChangeText={setQuery} placeholder="Search classroom, lab, or facility" placeholderTextColor={colors.textTertiary} style={styles.searchInput} /><MapPin color={colors.primary[500]} size={18} /></View>
      {query.trim() ? <View style={styles.resultsSection}><Text style={styles.sectionTitle}>Search results</Text>{results.length ? results.map((result) => <DestinationRow key={result.location.id} location={result.location} onPress={() => onSelect(result.location)} />) : <EmptySearch />}</View> : <><View style={styles.quickBanner}><View style={styles.quickIcon}><Sparkles color={colors.accent[600]} size={20} /></View><View style={styles.quickCopy}><Text style={styles.quickTitle}>Find your way around Floor 4</Text><Text style={styles.quickText}>Search by room number or tap a popular destination.</Text></View></View><View style={styles.resultsSection}><Text style={styles.sectionTitle}>Popular destinations</Text>{popular.map((location) => <DestinationRow key={location.id} location={location} onPress={() => onSelect(location)} />)}</View></>}
    </ScrollView>
  );
}

function DestinationRow({ location, onPress }: { location: Location; onPress: () => void }) {
  return <Pressable style={styles.destinationRow} onPress={onPress}><View style={styles.destinationIcon}><MapPin color={colors.primary[500]} size={18} /></View><View style={styles.destinationCopy}><Text style={styles.destinationName}>{location.name}</Text><Text style={styles.destinationMeta}>{getLocationTypeLabel(location.type)} · {formatLocationSubtitle(location)}</Text></View><ChevronRight color={colors.neutral[400]} size={19} /></Pressable>;
}

function EmptySearch() { return <View style={styles.emptySearch}><Search color={colors.neutral[400]} size={24} /><Text style={styles.emptyTitle}>No destination found</Text><Text style={styles.emptyText}>Try a room number such as C404 or search for a lab.</Text></View>; }

function PreviewStep({ destination, route, onBack, onStart, onScan }: { destination: Location; route: Route; onBack: () => void; onStart: () => void; onScan: () => void }) {
  return <ScrollView style={styles.screenScroll} contentContainerStyle={styles.previewContent} showsVerticalScrollIndicator={false}><View style={styles.topBar}><IconButton onPress={onBack} icon={<ArrowLeft color={colors.textPrimary} size={21} />} /><Text style={styles.topBarTitle}>Route preview</Text><View style={{ width: 40 }} /></View><Card style={styles.destinationCard}><View style={styles.destinationPin}><MapPin color={colors.textInverse} size={22} /></View><View style={styles.destinationCardCopy}><Text style={styles.cardEyebrow}>DESTINATION</Text><Text style={styles.cardTitle}>{destination.name}</Text><Text style={styles.cardMeta}>{getLocationTypeLabel(destination.type)} · {formatLocationSubtitle(destination)}</Text></View></Card><RoutePreviewMap route={route} destination={destination} /><View style={styles.statsCard}><Stat icon={<RouteIcon color={colors.primary[500]} size={18} />} value={`${route.distance}m`} label="Distance" /><View style={styles.statDivider} /><Stat icon={<Clock3 color={colors.accent[600]} size={18} />} value={`~${route.estimatedTime}s`} label="Walking time" /><View style={styles.statDivider} /><Stat icon={<ShieldCheck color={colors.success[600]} size={18} />} value="Indoor" label="Route type" /></View><Text style={styles.sectionTitle}>Route waypoints</Text><WaypointList route={route} currentIndex={-1} /><View style={styles.previewActions}><Button label="Start navigation" onPress={onStart} fullWidth size="lg" icon={<Play color={colors.textInverse} size={18} />} /><Button label="Scan my location first" onPress={onScan} variant="outline" fullWidth size="md" icon={<ScanLine color={colors.primary[500]} size={18} />} /></View></ScrollView>;
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) { return <View style={styles.stat}><View>{icon}</View><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }

function RoutePreviewMap({ route, destination }: { route: Route; destination: Location }) {
  const toX = (value: number) => value * 8.8 + 50;
  const toY = (value: number) => value * 8.8 + 20;
  const points = route.waypoints.map((waypoint) => `${toX(waypoint.position.x)},${toY(waypoint.position.y)}`).join(' ');
  return (
    <View style={styles.previewMap}>
      <Svg width="100%" height={180} viewBox="0 0 900 560">
        <Rect width="900" height="560" fill="#F8FAFC" rx={12} />
        <Rect x="15" y="15" width="870" height="530" fill="none" stroke="#B91C1C" strokeWidth={3} rx={8} />

        {/* Central Yellow Open Space Courtyard */}
        <Polygon points="330,110 670,170 650,410 400,410 310,310" fill="#FACC15" stroke="#CA8A04" strokeWidth={3} />
        <SvgText x="470" y="260" fill="#854D0E" fontSize="16" fontWeight="700" textAnchor="middle">
          OPEN SPACE
        </SvgText>

        {/* Computer Science Dept Wings (Pink Areas) */}
        <Polygon points="210,270 340,90 400,50 440,80 320,290" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />
        <Polygon points="400,50 710,130 760,170 720,210 440,80" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />
        <Polygon points="710,130 840,170 840,460 770,460 770,200" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />
        <Polygon points="770,410 840,460 380,460 380,410 700,410" fill="#F43F5E" fillOpacity={0.4} stroke="#E11D48" strokeWidth={2} />

        {/* Wing E Circular Sector Complex */}
        <Circle cx="200" cy="390" r="110" fill="#EFEFEF" stroke="#94A3B8" strokeWidth={3} />
        <Path d="M 200 390 L 95 340 A 110 110 0 0 1 200 280 Z" fill="#DC2626" stroke="#FFFFFF" strokeWidth={2} />
        <Path d="M 200 390 L 200 280 A 110 110 0 0 1 310 380 Z" fill="#15803D" stroke="#FFFFFF" strokeWidth={2} />
        <Path d="M 200 390 L 310 380 A 110 110 0 0 1 230 498 Z" fill="#64748B" stroke="#FFFFFF" strokeWidth={2} />
        <Path d="M 200 390 L 230 498 A 110 110 0 0 1 95 340 Z" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth={2} />

        {/* Main Corridors */}
        <Polygon points="240,300 370,110 400,130 270,320" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />
        <Polygon points="370,110 680,175 670,200 380,135" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />
        <Polygon points="680,175 710,185 710,425 680,425" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />
        <Polygon points="710,400 710,425 330,425 330,400" fill="#FFFFFF" stroke="#334155" strokeWidth={2} />

        {/* Red Wing Letters */}
        <SvgText x="325" y="210" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">A</SvgText>
        <SvgText x="520" y="145" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">B</SvgText>
        <SvgText x="715" y="305" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">C</SvgText>
        <SvgText x="560" y="435" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">D</SvgText>
        <SvgText x="195" y="405" fill="#DC2626" fontSize="24" fontWeight="900" textAnchor="middle">E</SvgText>

        {/* Calculated Route Line */}
        <Polyline points={points} fill="none" stroke="#2563EB" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />

        {/* Start and Destination Waypoint Markers */}
        <Circle cx={toX(route.waypoints[0].position.x)} cy={toY(route.waypoints[0].position.y)} r="12" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
        <Circle cx={toX(destination.position.x)} cy={toY(destination.position.y)} r="14" fill="#DC2626" stroke="#FFFFFF" strokeWidth="3" />
        <SvgText x={toX(destination.position.x) + 18} y={toY(destination.position.y) + 5} fill="#0F172A" fontSize="14" fontWeight="800">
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

function LocalizeStep({ isScanning, onScan, onSkip }: { isScanning: boolean; onScan: () => void; onSkip: () => void }) {
  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.centerStepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton onPress={onSkip} icon={<ArrowLeft color={colors.textPrimary} size={21} />} />
        <Text style={styles.topBarTitle}>Find my location</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.centerIntro}>
        <View style={styles.scanIcon}><Camera color={colors.primary[500]} size={28} /></View>
        <Text style={styles.pageTitle}>Scan your surroundings</Text>
        <Text style={styles.pageSubtitle}>Point your camera at a room number, sign, or landmark.</Text>
      </View>
      <View style={[styles.cameraFrame, isScanning && styles.cameraFrameScanning]}>
        <View style={styles.cameraCornerTopLeft} />
        <View style={styles.cameraCornerTopRight} />
        <View style={styles.cameraCornerBottomLeft} />
        <View style={styles.cameraCornerBottomRight} />
        {isScanning ? (
          <>
            <ScanLine color={colors.accent[500]} size={54} />
            <Text style={styles.scanStatus}>Analyzing your surroundings...</Text>
            <Text style={styles.scanHint}>Keep the camera steady</Text>
          </>
        ) : (
          <>
            <Camera color={colors.neutral[400]} size={48} />
            <Text style={styles.cameraPlaceholderText}>Camera preview</Text>
            <Text style={styles.scanHint}>Your camera will open when you start</Text>
          </>
        )}
      </View>
      <View style={styles.bottomActions}>
        <Button label={isScanning ? 'Scanning...' : 'Start scan'} onPress={onScan} loading={isScanning} fullWidth size="lg" />
        <Button label="Skip and use demo location" onPress={onSkip} variant="ghost" fullWidth size="md" />
      </View>
    </ScrollView>
  );
}

function ConfirmStep({ result, onConfirm, onRescan }: { result: { floor: number; wing: string; landmark: string; confidence: number }; onConfirm: () => void; onRescan: () => void }) {
  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.centerStepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton onPress={onRescan} icon={<ArrowLeft color={colors.textPrimary} size={21} />} />
        <Text style={styles.topBarTitle}>Confirm location</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.confirmIntro}>
        <View style={styles.confirmCheck}><CheckCircle2 color={colors.success[600]} size={34} /></View>
        <Text style={styles.pageTitle}>We think you're here</Text>
        <Text style={styles.pageSubtitle}>Check the details before starting your route.</Text>
      </View>
      <Card style={styles.confirmCard}>
        <ConfirmRow label="Floor" value={`${result.floor}`} />
        <ConfirmRow label="Wing" value={result.wing} />
        <ConfirmRow label="Near" value={result.landmark} />
        <View style={styles.confirmDivider} />
        <View style={styles.confirmRow}>
          <Text style={styles.confirmLabel}>Confidence</Text>
          <Badge label={`${Math.round(result.confidence * 100)}% match`} variant="success" />
        </View>
      </Card>
      <View style={styles.bottomActions}>
        <Button label="This is correct" onPress={onConfirm} fullWidth size="lg" />
        <Button label="Scan again" onPress={onRescan} variant="outline" fullWidth size="md" />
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
}) {
  const instruction =
    trackingState === 'off-route'
      ? 'You are off route'
      : trackingState === 'tracking-lost'
      ? 'Location tracking lost'
      : currentWaypointIndex >= route.waypoints.length - 1
      ? `Arrive at ${destination.id}`
      : 'Continue straight';

  return (
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.activeScrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.activeHeader}>
        <View>
          <Text style={styles.cardEyebrow}>NAVIGATING TO</Text>
          <Text style={styles.activeDestination}>{destination.name}</Text>
          <Text style={styles.activeMeta}>Floor {destination.floor} · Wing {destination.wing}</Text>
        </View>
        <Pressable onPress={onCancel} style={styles.closeButton}>
          <X color={colors.textSecondary} size={19} />
        </Pressable>
      </View>

      <Pressable onPress={onOpenImmersive} style={styles.activePreview}>
        <ArPreview route={route} progress={progress} destination={destination} compact />
        <View style={styles.tapToOpen}>
          <MaximizeIcon />
          <Text style={styles.tapText}>Tap to open AR navigation</Text>
        </View>
      </Pressable>

      <View style={styles.instructionCard}>
        <View style={[styles.instructionIcon, trackingState !== 'normal' && styles.instructionWarning]}>
          {trackingState === 'normal' ? <ArrowRight color={colors.textInverse} size={24} /> : <ScanLine color={colors.textInverse} size={24} />}
        </View>
        <View style={styles.instructionCopy}>
          <Text style={styles.instructionTitle}>{instruction}</Text>
          <Text style={styles.instructionDistance}>
            {trackingState === 'normal' ? `${remainingDistance} m remaining` : 'Move your camera slowly to continue'}
          </Text>
        </View>
        <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.max(progress * 100, 5)}%` }]} />
      </View>

      <View style={styles.activeWaypoints}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Route progress</Text>
          <Text style={styles.remainingText}>{remainingDistance}m left</Text>
        </View>
        <WaypointList route={route} currentIndex={currentWaypointIndex} />
      </View>

      <View style={styles.activeActions}>
        <Button label="I've arrived" onPress={onArrive} variant="success" fullWidth size="lg" />
        <View style={styles.secondaryActions}>
          <Pressable onPress={() => onTrackingChange('normal')} style={styles.actionPill}>
            <LocateFixed color={colors.primary[500]} size={17} />
            <Text style={styles.actionPillText}>Recenter</Text>
          </Pressable>
          <Pressable onPress={() => onTrackingChange(trackingState === 'off-route' ? 'normal' : 'off-route')} style={styles.actionPill}>
            <RouteIcon color={colors.primary[500]} size={17} />
            <Text style={styles.actionPillText}>{trackingState === 'off-route' ? 'Continue' : 'Test off route'}</Text>
          </Pressable>
          <Pressable onPress={onCancel} style={styles.actionPill}>
            <X color={colors.textSecondary} size={17} />
            <Text style={styles.actionPillText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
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
  const instruction = trackingState === 'off-route' ? 'You are off route' : trackingState === 'tracking-lost' ? 'Tracking lost' : 'Continue straight';

  return (
    <View style={styles.immersive}>
      <View style={[styles.immersiveTop, { paddingTop: insets.top + spacing[8] }]}>
        <IconButton onPress={onClose} icon={<ArrowLeft color={colors.textInverse} size={21} />} />
        <View style={styles.immersiveTitle}>
          <Text style={styles.immersiveDestination}>{destination.id}</Text>
          <Text style={styles.immersiveMeta}>Floor {destination.floor} · Wing {destination.wing}</Text>
        </View>
        <View style={styles.distancePill}>
          <Text style={styles.distancePillValue}>{remainingDistance}m</Text>
          <Text style={styles.distancePillLabel}>left</Text>
        </View>
      </View>
      <View style={styles.arView}>
        <ArPreview route={route} progress={progress} destination={destination} />
        <View style={styles.arTopLabel}>
          <View style={styles.arLiveDot} />
          <Text style={styles.arLiveText}>AR PREVIEW</Text>
        </View>
        <View style={styles.arInstruction}>
          <View style={[styles.arInstructionIcon, trackingState !== 'normal' && styles.instructionWarning]}>
            {trackingState === 'normal' ? <ArrowRight color={colors.textInverse} size={25} /> : <ScanLine color={colors.textInverse} size={25} />}
          </View>
          <View>
            <Text style={styles.arInstructionTitle}>{instruction}</Text>
            <Text style={styles.arInstructionMeta}>{trackingState === 'normal' ? `${remainingDistance} m` : 'Scan your surroundings'}</Text>
          </View>
        </View>
      </View>
      <View style={[styles.miniMapPanel, { paddingBottom: Math.max(insets.bottom, spacing[16]) }]}>
        <View style={styles.miniMapHeader}>
          <Text style={styles.miniMapTitle}>2D FLOOR MAP</Text>
          <Text style={styles.miniMapMeta}>Floor 4 · Wing {destination.wing}</Text>
        </View>
        <RoutePreviewMap route={route} destination={destination} />
        <View style={styles.miniMapActions}>
          <Pressable onPress={onRecenter} style={styles.mapAction}>
            <LocateFixed color={colors.primary[500]} size={16} />
            <Text style={styles.mapActionText}>Recenter</Text>
          </Pressable>
          <Pressable onPress={() => onTrackingChange(trackingState === 'tracking-lost' ? 'normal' : 'tracking-lost')} style={styles.mapAction}>
            <ScanLine color={colors.primary[500]} size={16} />
            <Text style={styles.mapActionText}>{trackingState === 'tracking-lost' ? 'Resume tracking' : 'Tracking'}</Text>
          </Pressable>
          <Pressable onPress={onArrive} style={styles.mapAction}>
            <CheckCircle2 color={colors.success[600]} size={16} />
            <Text style={styles.mapActionText}>Arrived</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ArPreview({ route, progress, destination, compact = false }: { route: Route; progress: number; destination: Location; compact?: boolean }) {
  const current = route.waypoints[Math.min(route.waypoints.length - 1, Math.floor(progress * route.waypoints.length))];
  return (
    <View style={[styles.arCanvas, compact && styles.arCanvasCompact]}>
      <View style={styles.arGlow} />
      <View style={styles.arCorridorLine} />
      <View style={styles.arArrowLarge}>
        <Navigation color="#FFFFFF" size={compact ? 34 : 64} fill="#2F8BF3" />
      </View>
      <View style={styles.arMarker}>
        <MapPin color="#FFFFFF" size={compact ? 16 : 22} fill="#EF4444" />
        <Text style={styles.arMarkerText}>{destination.id} · {current?.label ?? 'Route'}</Text>
      </View>
      <View style={styles.arChevronOne}>
        <ChevronRight color="#8BC4FF" size={compact ? 30 : 48} />
      </View>
      <View style={styles.arChevronTwo}>
        <ChevronRight color="#4AA4FF" size={compact ? 24 : 40} />
      </View>
      <Text style={styles.arDistance}>{Math.max(0, Math.round(41 * (1 - progress)))}m</Text>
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
  searchContent: { paddingHorizontal: spacing[20], paddingTop: spacing[16], paddingBottom: spacing[32] },
  searchHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[24] },
  eyebrow: { ...typography.label, color: colors.primary[500], letterSpacing: 1.1 },
  pageTitle: { ...typography.heading1, color: colors.textPrimary, marginTop: spacing[4] },
  pageSubtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing[4] },
  headingMark: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: spacing[8], paddingHorizontal: spacing[16], paddingVertical: spacing[16], backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary[200], borderRadius: radius.lg },
  searchInput: { flex: 1, ...typography.body, color: colors.textPrimary },
  quickBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing[12], backgroundColor: colors.primary[50], borderRadius: radius.lg, padding: spacing[16], marginTop: spacing[20] },
  quickIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  quickCopy: { flex: 1 },
  quickTitle: { ...typography.bodyMedium, color: colors.primary[700] },
  quickText: { ...typography.caption, color: colors.primary[600], marginTop: spacing[4] },
  resultsSection: { marginTop: spacing[24] },
  sectionTitle: { ...typography.label, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing[8] },
  destinationRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing[12], marginBottom: spacing[8] },
  destinationIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  destinationCopy: { flex: 1 },
  destinationName: { ...typography.bodyMedium, color: colors.textPrimary },
  destinationMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  emptySearch: { alignItems: 'center', paddingVertical: spacing[40], paddingHorizontal: spacing[24] },
  emptyTitle: { ...typography.title, color: colors.textPrimary, marginTop: spacing[12] },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: spacing[4] },
  previewContent: { paddingHorizontal: spacing[20], paddingBottom: spacing[32] },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing[8], marginBottom: spacing[12] },
  topBarTitle: { ...typography.title, color: colors.textPrimary },
  destinationCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[16], marginBottom: spacing[16] },
  destinationPin: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary[500], alignItems: 'center', justifyContent: 'center', marginRight: spacing[12] },
  destinationCardCopy: { flex: 1 },
  cardEyebrow: { ...typography.label, color: colors.textSecondary, letterSpacing: 0.7 },
  cardTitle: { ...typography.title, color: colors.textPrimary, marginTop: spacing[4] },
  cardMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  previewMap: { height: 155, backgroundColor: '#F2F6F8', borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing[16] },
  mapOverlayLabel: { position: 'absolute', left: spacing[12], bottom: spacing[8], flexDirection: 'row', alignItems: 'center', gap: spacing[4], backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: spacing[8], paddingVertical: spacing[4], borderRadius: radius.full },
  mapOverlayText: { ...typography.caption, color: colors.primary[600], fontWeight: '600' },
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
  centerStepContent: { paddingHorizontal: spacing[20], paddingTop: spacing[8], paddingBottom: spacing[32] },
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
  activeScrollContent: { paddingHorizontal: spacing[20], paddingTop: spacing[8], paddingBottom: spacing[32] },
  activeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing[8] },
  activeDestination: { ...typography.title, color: colors.textPrimary, marginTop: spacing[4] },
  activeMeta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing[4] },
  closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.neutral[100], alignItems: 'center', justifyContent: 'center' },
  activePreview: { height: 190, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#0F2031', position: 'relative', marginTop: spacing[8] },
  tapToOpen: { position: 'absolute', bottom: spacing[12], alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: spacing[8], backgroundColor: 'rgba(0,0,0,0.48)', paddingHorizontal: spacing[12], paddingVertical: spacing[8], borderRadius: radius.full },
  tapText: { ...typography.caption, color: colors.textInverse, fontWeight: '600' },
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
  secondaryActions: { flexDirection: 'row', justifyContent: 'space-between' },
  actionPill: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], paddingVertical: spacing[8], paddingHorizontal: spacing[8] },
  actionPillText: { ...typography.caption, color: colors.textSecondary },
  immersive: { ...StyleSheet.absoluteFill, backgroundColor: '#07131F', zIndex: 10 },
  immersiveTop: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing[16], paddingBottom: spacing[12] },
  immersiveTitle: { flex: 1, marginLeft: spacing[8] },
  immersiveDestination: { ...typography.title, color: colors.textInverse },
  immersiveMeta: { ...typography.caption, color: colors.neutral[300], marginTop: spacing[2] },
  distancePill: { alignItems: 'flex-end' },
  distancePillValue: { ...typography.heading2, color: colors.textInverse },
  distancePillLabel: { ...typography.caption, color: colors.neutral[400] },
  arView: { flex: 1, position: 'relative', overflow: 'hidden' },
  arTopLabel: { position: 'absolute', top: spacing[12], left: spacing[16], flexDirection: 'row', alignItems: 'center', gap: spacing[4], backgroundColor: 'rgba(0,0,0,0.38)', paddingHorizontal: spacing[8], paddingVertical: spacing[4], borderRadius: radius.full },
  arLiveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success[400] },
  arLiveText: { ...typography.caption, color: colors.textInverse, fontWeight: '600' },
  arInstruction: { position: 'absolute', top: spacing[56], alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: spacing[8], backgroundColor: 'rgba(0,0,0,0.48)', paddingHorizontal: spacing[16], paddingVertical: spacing[8], borderRadius: radius.lg },
  arInstructionIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#2F8BF3', alignItems: 'center', justifyContent: 'center' },
  arInstructionTitle: { ...typography.bodyMedium, color: colors.textInverse },
  arInstructionMeta: { ...typography.caption, color: colors.neutral[300], marginTop: spacing[2] },
  miniMapPanel: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing[16], paddingTop: spacing[12] },
  miniMapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  miniMapTitle: { ...typography.label, color: colors.textPrimary, letterSpacing: 0.8 },
  miniMapMeta: { ...typography.caption, color: colors.textSecondary },
  miniMapActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing[8] },
  mapAction: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], paddingVertical: spacing[8] },
  mapActionText: { ...typography.caption, color: colors.textSecondary },
  arCanvas: { flex: 1, backgroundColor: '#13283A', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  arCanvasCompact: { height: 190 },
  arGlow: { position: 'absolute', width: '90%', height: '55%', bottom: '-5%', backgroundColor: '#1D5B8B', opacity: 0.46, transform: [{ perspective: 500 }, { rotateX: '58deg' }], borderRadius: radius.xl },
  arCorridorLine: { position: 'absolute', width: 3, height: '74%', backgroundColor: '#4AA4FF', opacity: 0.65, top: '12%' },
  arArrowLarge: { width: 86, height: 86, borderRadius: 43, backgroundColor: '#2F8BF3', alignItems: 'center', justifyContent: 'center', shadowColor: '#2F8BF3', shadowOpacity: 0.8, shadowRadius: 20, elevation: 8 },
  arMarker: { position: 'absolute', top: '25%', alignItems: 'center', gap: spacing[4] },
  arMarkerText: { ...typography.caption, color: colors.textInverse, backgroundColor: 'rgba(0,0,0,0.42)', paddingHorizontal: spacing[8], paddingVertical: spacing[4], borderRadius: radius.sm },
  arChevronOne: { position: 'absolute', bottom: '24%', transform: [{ rotate: '90deg' }] },
  arChevronTwo: { position: 'absolute', bottom: '12%', transform: [{ rotate: '90deg' }] },
  arDistance: { position: 'absolute', bottom: spacing[20], right: spacing[20], ...typography.heading2, color: colors.textInverse },
  arrivalContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing[32], paddingVertical: spacing[32] },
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
});

