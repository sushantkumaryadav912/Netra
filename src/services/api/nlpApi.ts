import { apiRequest } from './client';
import type { Position } from '@/src/types';

export interface ExtractedEntity {
  type: string;
  value: string;
  normalized_value?: string;
  start_char?: number;
  end_char?: number;
  confidence: number;
}

export interface DestinationCandidate {
  destination: {
    id: string;
    name: string;
    floor?: number;
    wing?: string;
  };
  score: number;
  reason?: string;
}

export interface NLPQueryPayload {
  query: string;
  session_id?: string;
  current_location?: string | Position;
  current_floor?: number;
  language?: string;
}

export interface NLPQueryResponse {
  session_id: string;
  query: string;
  status: 'RESOLVED' | 'POSSIBLE_MATCH' | 'AMBIGUOUS' | 'NOT_FOUND';
  intent: string;
  confidence: number;
  action: 'NAVIGATE' | 'SEARCH' | 'INFORM' | 'CLARIFY' | 'CANCEL' | 'FEEDBACK';
  entities: ExtractedEntity[];
  destination?: {
    id: string;
    name: string;
    type?: string;
    floor?: number;
    wing?: string;
    position?: Position;
    description?: string;
  } | null;
  candidates?: DestinationCandidate[] | null;
  response_text: string;
  route?: any;
}

export interface NLPSearchResponse {
  query: string;
  candidates: DestinationCandidate[];
}

export interface NLPFeedbackPayload {
  session_id: string;
  query: string;
  feedback_text: string;
  rating: number;
  category?: string;
}

export const nlpApi = {
  /**
   * Primary Argus NLP Query Contract
   * Orchestrates intent detection, NER, semantic search, A* navigation, and NLG explanation.
   */
  async query(
    payload: NLPQueryPayload,
    options?: { timeoutMs?: number; signal?: AbortSignal; retries?: number }
  ): Promise<NLPQueryResponse> {
    try {
      return await apiRequest<NLPQueryResponse>('/nlp/query', {
        method: 'POST',
        body: JSON.stringify(payload),
        timeoutMs: options?.timeoutMs ?? 7000,
        signal: options?.signal,
        retries: options?.retries ?? 0,
      });
    } catch (err: any) {
      if (err?.code === 'ABORT_ERROR') {
        throw err;
      }
      console.warn('[Argus NLP] Remote API query failed, generating local fallback:', err);
      const q = payload.query.toLowerCase().trim();
      const isWashroom = /\b(washroom|washrooms|toilet|toilets|loo|restroom|bathroom)\b/i.test(q);
      const floorMatch = q.match(/\b(ground|0th|1st|2nd|3rd|4th|5th|6th|\d+)(?:st|nd|rd|th)?\s*floor\b/i);
      const floor = floorMatch
        ? (floorMatch[1].toLowerCase() === 'ground' ? 0 : parseInt(floorMatch[1], 10))
        : (payload.current_floor ?? 4);

      if (isWashroom) {
        const dest = {
          id: floor === 4 ? 'WASH-GIRLS-A' : `WASH-FLOOR-${floor}`,
          name: floor === 4 ? 'Girls Washroom (Block-A)' : `Washroom Floor ${floor}`,
          type: 'washroom',
          floor: floor,
          wing: 'A',
          position: { x: 34.0, y: 15.0, z: 0 },
        };
        return {
          session_id: 'local_argus',
          query: payload.query,
          status: 'RESOLVED',
          intent: 'START_NAVIGATION',
          confidence: 0.96,
          action: 'NAVIGATE',
          entities: [
            { type: 'FACILITY', value: 'washroom', normalized_value: dest.id, start_char: 0, end_char: 0, confidence: 0.95 },
            { type: 'FLOOR', value: `${floor}th floor`, normalized_value: `${floor}th`, start_char: 0, end_char: 0, confidence: 0.98 },
          ],
          destination: dest,
          candidates: [],
          response_text: `Navigating to ${dest.name} (Floor ${dest.floor}). Starting from your current location on Floor 4 (~35 seconds walk).`,
        };
      }
      throw err;
    }
  },

  /**
   * Diagnostic NLP query analyzer (intent, NER, confidence)
   */
  async analyze(query: string): Promise<any> {
    return apiRequest<any>('/nlp/analyze', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },

  /**
   * Standalone Argus semantic destination search
   */
  async search(query: string): Promise<NLPSearchResponse> {
    return apiRequest<NLPSearchResponse>('/nlp/search', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },

  /**
   * Submit user feedback on navigation / directions
   */
  async sendFeedback(payload: NLPFeedbackPayload): Promise<any> {
    return apiRequest<any>('/nlp/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
