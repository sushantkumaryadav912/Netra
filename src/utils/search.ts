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

const STOP_PATTERNS = [
  /^(i want to go to|take me to|navigate to|how to go to|how to reach|where is the|where are the|where is|where are|show me the|show me|find the|find|looking for|i need to go to|i need to find|go to)\s+/i,
  /\b(please|can you|tell me|directions to|way to|nearest|nearby)\b/gi,
];

export function cleanNaturalLanguageQuery(query: string): string {
  let cleaned = query.trim();
  for (const pattern of STOP_PATTERNS) {
    cleaned = cleaned.replace(pattern, '').trim();
  }
  return cleaned;
}

export function searchLocations(
  locations: Location[],
  query: string,
  limit = 10
): SearchResult[] {
  if (!query.trim()) return [];

  const rawQ = query.toLowerCase().trim();
  const cleanedQ = cleanNaturalLanguageQuery(rawQ).toLowerCase().trim();
  const qTerms = [rawQ];
  if (cleanedQ && cleanedQ !== rawQ) {
    qTerms.unshift(cleanedQ);
  }
  const tokens = rawQ.split(/\s+/).filter((t) => t.length > 2);

  const results: SearchResult[] = [];

  for (const location of locations) {
    const id = location.id.toLowerCase();
    const name = location.name.toLowerCase();
    const type = location.type.toLowerCase();
    const rawKeywords = (location as any).keywords;
    const keywords: string[] = Array.isArray(rawKeywords)
      ? rawKeywords.map((k: string) => String(k).toLowerCase())
      : [];

    let maxScore = 0;

    for (const q of qTerms) {
      if (id === q || name === q) {
        maxScore = Math.max(maxScore, 100);
      } else if (id.startsWith(q) || name.startsWith(q)) {
        maxScore = Math.max(maxScore, 85);
      } else if (name.includes(q) || id.includes(q)) {
        maxScore = Math.max(maxScore, 75);
      } else if (type === q) {
        maxScore = Math.max(maxScore, 80);
      } else if (type.includes(q)) {
        maxScore = Math.max(maxScore, 65);
      } else if (keywords.some((k) => k === q || k.includes(q))) {
        maxScore = Math.max(maxScore, 75);
      } else {
        const dist = levenshtein(q, id.slice(0, q.length));
        if (dist <= 1) maxScore = Math.max(maxScore, 50);
        else if (dist <= 2) maxScore = Math.max(maxScore, 30);
      }
    }

    // Check token overlap (e.g. user typed "i want washroom", token "washroom" matches type or keyword)
    for (const token of tokens) {
      if (type === token || keywords.some((k) => k === token)) {
        maxScore = Math.max(maxScore, 70);
      } else if (name.includes(token)) {
        maxScore = Math.max(maxScore, 60);
      }
    }

    if (maxScore > 0) {
      results.push({ location, score: maxScore });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
