import { apiRequest } from './client';

export interface ARConfigResponse {
  building_id: string;
  floor: number;
  coordinate_system: {
    origin: string;
    scale: number;
  };
  alignment: {
    rotation: number;
    offset_x: number;
    offset_y: number;
  };
}

export const arApi = {
  async getARConfig(floor: number = 4): Promise<ARConfigResponse> {
    return apiRequest<ARConfigResponse>(`/ar/config?floor=${floor}`);
  },
};
