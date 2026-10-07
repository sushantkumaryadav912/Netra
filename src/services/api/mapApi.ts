import { apiRequest } from './client';
import type { Building, Floor, GraphEdge, GraphNode, Landmark, Location } from '@/src/types';

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface BuildingOverviewResponse {
  building_id: string;
  building_name: string;
  city: string;
  available_floors: number[];
  available_wings: string[];
  map_version: string;
}

export interface FloorDetailsResponse {
  building_id: string;
  floor: number;
  wings: string[];
  map_version: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  locations: Location[];
  landmarks: Landmark[];
}

export const mapApi = {
  async getHealth(): Promise<HealthResponse> {
    return apiRequest<HealthResponse>('/health', { skipAuth: true });
  },

  async getBuildingOverview(): Promise<BuildingOverviewResponse> {
    return apiRequest<BuildingOverviewResponse>('/map/building');
  },

  async getFloors(): Promise<Floor[]> {
    return apiRequest<Floor[]>('/map/floors');
  },

  async getFloorDetails(floorId: number | string): Promise<FloorDetailsResponse> {
    return apiRequest<FloorDetailsResponse>(`/map/floors/${floorId}`);
  },

  async getMapSnapshot(): Promise<any> {
    return apiRequest<any>('/map');
  },
};
