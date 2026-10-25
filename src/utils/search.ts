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
  /^(?:i\s+)?(?:want\s+to\s+go\s+to|wanna\s+go\s+to|need\s+to\s+go\s+to|take\s+me\s+to|navigate\s+to|lead\s+me\s+to|guide\s+me\s+to|how\s+to\s+go\s+to|how\s+to\s+reach|how\s+to\s+get\s+to|where\s+is\s+the|where\s+are\s+the|where\s+is|where\s+are|show\s+me\s+the|show\s+me|find\s+the|find|looking\s+for|i\s+need\s+to\s+find|go\s+to)\s+/i,
  /\b(?:please|can\s+you|could\s+you|tell\s+me|directions?\s+to|way\s+to|nearest|nearby)\b/gi,
];

export function extractFloorFromQuery(query: string): number | null {
  const m = query.match(
    /\b(?:on|in|at)?\s*(?:the\s*)?(?:(ground|0th|1st|2nd|3rd|4th|5th|6th|first|second|third|fourth|fifth|sixth|\d+)(?:st|nd|rd|th)?\s*(?:floor|flr|fl|level)|floor\s*(\d+))\b/i
  );
  if (!m) return null;
  const val = (m[1] || m[2]).toLowerCase();
  const map: Record<string, number> = {
    ground: 0,
    first: 1,
    second: 2,
    third: 3,
    fourth: 4,
    fifth: 5,
    sixth: 6,
  };
  if (val in map) return map[val];
  const num = parseInt(val, 10);
  return isNaN(num) ? null : num;
}

export function cleanNaturalLanguageQuery(query: string): string {
  let cleaned = query.trim().toLowerCase();
  // Typo corrections for common voice / keyboard typos
  cleaned = cleaned.replace(/\bwan\s+to\b/g, 'want to');
  cleaned = cleaned.replace(/\bwnt\s+to\b/g, 'want to');
  cleaned = cleaned.replace(/\bwant\s+ot\b/g, 'want to');
  cleaned = cleaned.replace(/\bot\s+go\b/g, 'to go');
  cleaned = cleaned.replace(/\bteh\b/g, 'the');
  cleaned = cleaned.replace(/\bwanna\b/g, 'want to');
  cleaned = cleaned.replace(/\bgot\s+to\b/g, 'go to');

  for (const pattern of STOP_PATTERNS) {
    cleaned = cleaned.replace(pattern, '').trim();
  }
  return cleaned;
}

export function searchLocations(
  locations: Location[],
  query: string,
  limit = 10,
  currentFloor: number = 4
): SearchResult[] {
  if (!query.trim()) return [];

  const rawQ = query.toLowerCase().trim();
  const cleanedQ = cleanNaturalLanguageQuery(rawQ).toLowerCase().trim();
  const targetFloor = extractFloorFromQuery(rawQ) ?? extractFloorFromQuery(cleanedQ);
  
  // Strip floor specification from core search term (e.g. "washroom in 4th floor" -> "washroom")
  const strippedCore = cleanedQ
    .replace(/\b(?:on|in|at)?\s*(?:the\s*)?(?:(ground|0th|1st|2nd|3rd|4th|5th|6th|first|second|third|fourth|fifth|sixth|\d+)(?:st|nd|rd|th)?\s*(?:floor|flr|fl|level)|floor\s*(\d+))\b/gi, '')
    .trim();

  const qTerms = [rawQ];
  if (cleanedQ && cleanedQ !== rawQ) qTerms.unshift(cleanedQ);
  if (strippedCore && strippedCore !== cleanedQ) qTerms.unshift(strippedCore);

  const tokens = (strippedCore || cleanedQ).split(/\s+/).filter((t) => t.length > 2);
  const isWashroomIntent = /\b(washroom|washrooms|restroom|restrooms|toilet|toilets|loo|bathroom|bathrooms)\b/i.test(rawQ);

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

    // Check token overlap
    for (const token of tokens) {
      if (type === token || keywords.some((k) => k === token)) {
        maxScore = Math.max(maxScore, 70);
      } else if (name.includes(token)) {
        maxScore = Math.max(maxScore, 60);
      }
    }

    // Specific washroom intent boost
    if (isWashroomIntent && (type === 'washroom' || keywords.some((k) => k.includes('washroom') || k.includes('toilet')))) {
      maxScore = Math.max(maxScore, 85);
    }

    // Floor matching bonus & penalty
    if (maxScore > 0) {
      if (targetFloor !== null) {
        if (location.floor === targetFloor) {
          maxScore += 75; // Heavy priority to the specifically requested floor
        } else {
          maxScore = Math.max(10, maxScore - 40); // Penalize other floors
        }
      } else if (location.floor === currentFloor) {
        maxScore += 25; // Default preference to the user's current floor
      }

      results.push({ location, score: maxScore });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
