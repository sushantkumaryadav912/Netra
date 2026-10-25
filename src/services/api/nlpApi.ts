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
  async query(payload: NLPQueryPayload): Promise<NLPQueryResponse> {
    return apiRequest<NLPQueryResponse>('/nlp/query', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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
