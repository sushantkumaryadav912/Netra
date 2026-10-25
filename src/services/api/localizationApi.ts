import { apiRequest } from './client';
import type { Position } from '@/src/types';

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unknown';

export interface EvidenceRequestPayload {
  ocr_text: string[];
  floor_hint?: number;
  wing_hint?: string;
  landmark_id?: string;
}

export interface LocalizationScanRequest {
  floor_hint?: number;
  wing_hint?: string;
  landmark_id?: string;
  ocr?: string[];
  ocr_text?: string[];
  evidence?: string;
}

export interface LocalizationScanResponse {
  floor: number | null;
  wing: string | null;
  location: string | null;
  location_id?: string | null;
  landmark_id?: string | null;
  confidence: number;
  confidence_level?: ConfidenceLevel;
  position: Position | null;
  message?: string;
}

export interface LocalizationFeedbackRequest {
  predicted_landmark?: string;
  predicted_floor?: number;
  predicted_wing?: string;
  is_correct: boolean;
  user_correction?: string;
  notes?: string;
}

export interface LocalizationFeedbackResponse {
  status: string;
  samples_collected: number;
  message: string;
}

export const localizationApi = {
  /**
   * Submit structured OCR and landmark evidence to backend localization engine
   */
  async localizeEvidence(payload: EvidenceRequestPayload): Promise<LocalizationScanResponse> {
    return apiRequest<LocalizationScanResponse>('/localization/evidence', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Scan camera evidence or frame hints
   */
  async scanLocation(payload: LocalizationScanRequest): Promise<LocalizationScanResponse> {
    // If OCR text is provided without a binary file, route directly to /localization/evidence
    const ocrList = payload.ocr_text || payload.ocr || [];
    if (ocrList.length > 0) {
      return this.localizeEvidence({
        ocr_text: ocrList,
        floor_hint: payload.floor_hint,
        wing_hint: payload.wing_hint,
        landmark_id: payload.landmark_id,
      });
    }

    // Default call to /localization/scan
    return apiRequest<LocalizationScanResponse>('/localization/scan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Active Learning Feedback: Submit user confirmation or correction
   * to automatically train CV & YOLO models from incorrect scans.
   */
  async submitFeedback(payload: LocalizationFeedbackRequest): Promise<LocalizationFeedbackResponse> {
    return apiRequest<LocalizationFeedbackResponse>('/localization/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

