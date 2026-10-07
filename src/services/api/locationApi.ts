import { apiRequest } from './client';
import type { Location } from '@/src/types';

export interface LocationSearchResult {
  location: Location;
  score: number;
}

export interface LocationSearchResponse {
  results: LocationSearchResult[];
  total: number;
  query: string;
}

export interface GetLocationsParams {
  floor?: number;
  wing?: string;
  type?: string;
}

export const locationApi = {
  async getLocations(params?: GetLocationsParams): Promise<Location[]> {
    const queryParts: string[] = [];
    if (params?.floor !== undefined) queryParts.push(`floor=${params.floor}`);
    if (params?.wing) queryParts.push(`wing=${encodeURIComponent(params.wing)}`);
    if (params?.type) queryParts.push(`type=${encodeURIComponent(params.type)}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return apiRequest<Location[]>(`/locations${queryString}`);
  },

  async getLocationById(id: string): Promise<Location> {
    return apiRequest<Location>(`/locations/${encodeURIComponent(id)}`);
  },

  async searchLocations(query: string): Promise<LocationSearchResponse> {
    return apiRequest<LocationSearchResponse>(`/locations/search?q=${encodeURIComponent(query)}`);
  },
};
