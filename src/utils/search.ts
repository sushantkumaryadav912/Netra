import type { Location, SearchResult, LocationType } from '@/src/types';

const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  classroom: 'Classroom',
  lab: 'Lab',
  office: 'Office',
  faculty_room: 'Faculty Room',
  washroom: 'Washroom',
  staircase: 'Staircase',
  lift: 'Lift',
  entrance: 'Entrance',
  exit: 'Exit',
  corridor: 'Corridor',
  junction: 'Junction',
  cafeteria: 'Cafeteria',
  library: 'Library',
  auditorium: 'Auditorium',
  other: 'Other',
};

export function getLocationTypeLabel(type: LocationType): string {
  return LOCATION_TYPE_LABELS[type] || 'Other';
}

export function formatLocationSubtitle(location: Location): string {
  return `Floor ${location.floor} · Wing ${location.wing}`;
}

function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export function searchLocations(
  locations: Location[],
  query: string,
  limit = 10
): SearchResult[] {
  if (!query.trim()) return [];

  const q = query.toLowerCase().trim();
  const results: SearchResult[] = [];

  for (const location of locations) {
    const id = location.id.toLowerCase();
    const name = location.name.toLowerCase();
    const type = location.type.toLowerCase();

    let score = 0;

    if (id === q || name === q) {
      score = 100;
    } else if (id.startsWith(q) || name.startsWith(q)) {
      score = 80;
    } else if (id.includes(q) || name.includes(q)) {
      score = 60;
    } else if (type.includes(q)) {
      score = 40;
    } else {
      const dist = levenshtein(q, id.slice(0, q.length));
      if (dist <= 1) score = 50;
      else if (dist <= 2) score = 30;
    }

    if (score > 0) {
      results.push({ location, score });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
