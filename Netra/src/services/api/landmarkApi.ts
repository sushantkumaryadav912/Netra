import { apiRequest } from './client';
import type { Landmark } from '@/src/types';

export const landmarkApi = {
  async getLandmarks(): Promise<Landmark[]> {
    return apiRequest<Landmark[]>('/landmarks');
  },

  async getLandmarkById(id: string): Promise<Landmark> {
    return apiRequest<Landmark>(`/landmarks/${encodeURIComponent(id)}`);
  },

  async getLandmarksByFloor(floor: number): Promise<Landmark[]> {
    return apiRequest<Landmark[]>(`/landmarks/floor/${floor}`);
  },
};
