import * as Location from 'expo-location';

/**
 * Symbiosis Institute of Technology (SIT), Lavale Campus, Pune
 * Latitude: 18.5358° N, Longitude: 73.7297° E
 */
export const SIT_PUNE_COORDINATES = {
  latitude: 18.5358,
  longitude: 73.7297,
  name: 'Symbiosis Institute of Technology (SIT Pune)',
  campusRadiusKm: 0.35, // 350 meters considered inside campus building boundary
};

export interface GpsLocationInfo {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  distanceToSitKm: number;
  isOutsideCampus: boolean;
  travelTimeToSitMinutes: number;
}

/**
 * Calculates great-circle distance between two GPS coordinates using Haversine formula
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

/**
 * Fetch current device GPS location and compare with SIT Pune campus coordinates
 */
export async function getDeviceGpsLocation(): Promise<GpsLocationInfo | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude, accuracy } = loc.coords;
    const distanceToSitKm = calculateHaversineDistanceKm(
      latitude,
      longitude,
      SIT_PUNE_COORDINATES.latitude,
      SIT_PUNE_COORDINATES.longitude
    );

    const isOutsideCampus = distanceToSitKm > SIT_PUNE_COORDINATES.campusRadiusKm;

    // Average Pune city transit/driving speed ~ 25 km/h
    const travelTimeToSitMinutes = Math.max(
      1,
      Math.round((distanceToSitKm / 25) * 60)
    );

    return {
      latitude,
      longitude,
      accuracy,
      distanceToSitKm,
      isOutsideCampus,
      travelTimeToSitMinutes,
    };
  } catch (err) {
    console.warn('[LocationGps] Failed to retrieve device GPS:', err);
    return null;
  }
}

/**
 * Automatic walking time calculation for indoor navigation on the same floor
 * Average human indoor corridor walking speed: ~1.25 m/s (75 meters / minute)
 */
export function calculateSameFloorWalkingTime(distanceMeters: number): {
  seconds: number;
  formatted: string;
} {
  const dist = Math.max(0, distanceMeters);
  const seconds = Math.max(5, Math.round(dist / 1.25));

  if (seconds < 60) {
    return {
      seconds,
      formatted: `~${seconds}s`,
    };
  }

  const mins = Math.ceil(seconds / 60);
  return {
    seconds,
    formatted: `~${mins} min${mins > 1 ? 's' : ''}`,
  };
}

/**
 * Formats a user-friendly distance and dynamic ETA string based on user location:
 * - If far from SIT Pune -> selects GPS outdoor distance and travel ETA to campus
 * - If in the building on the same floor -> chooses walking time automatically
 */
export function formatDynamicNavigationEta({
  indoorDistanceMeters,
  gpsInfo,
  isSameFloor = true,
}: {
  indoorDistanceMeters: number;
  gpsInfo: GpsLocationInfo | null;
  isSameFloor?: boolean;
}): {
  distanceLabel: string;
  timeLabel: string;
  statusBadge: string;
  isOutside: boolean;
} {
  if (gpsInfo && gpsInfo.isOutsideCampus) {
    return {
      distanceLabel: `${gpsInfo.distanceToSitKm} km to SIT`,
      timeLabel: `~${gpsInfo.travelTimeToSitMinutes} mins travel`,
      statusBadge: 'Outside Campus (GPS)',
      isOutside: true,
    };
  }

  // Inside campus on the same floor: automatic indoor walking time calculation
  const walking = calculateSameFloorWalkingTime(indoorDistanceMeters);
  return {
    distanceLabel: `${indoorDistanceMeters}m`,
    timeLabel: `${walking.formatted} walk`,
    statusBadge: isSameFloor ? 'Same Floor · Auto ETA' : 'Multi-Floor Route',
    isOutside: false,
  };
}
