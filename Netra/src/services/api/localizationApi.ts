import { apiRequest } from './client';
import type { Position } from '@/src/types';

export interface LocalizationScanRequest {
  floor_hint?: number;
  ocr?: string[];
  frame?: string;
  image_mime?: string;
}

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unknown';

export interface LocalizationScanResponse {
  floor: number;
  wing: string;
  location: string;
  landmark_id?: string;
  confidence: number;
  confidence_level?: ConfidenceLevel;
  position: Position;
  message?: string;
}

export const localizationApi = {
  async scanLocation(payload: LocalizationScanRequest): Promise<LocalizationScanResponse> {
    const response = await apiRequest<LocalizationScanResponse>('/localization/scan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    let confidence_level: ConfidenceLevel = 'unknown';
    if (response.confidence >= 0.85) {
      confidence_level = 'high';
    } else if (response.confidence >= 0.6) {
      confidence_level = 'medium';
    } else if (response.confidence >= 0.3) {
      confidence_level = 'low';
    }

    return {
      ...response,
      confidence_level: response.confidence_level || confidence_level,
    };
  },
};
