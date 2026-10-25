import { apiRequest } from './client';
import type { Position, Route, RoutePreference, RouteWaypoint } from '@/src/types';

export interface RouteRequestPayload {
  start: {
    location_id: string;
    position?: Position;
  };
  destination: {
    location_id: string;
  };
  options?: {
    mode?: RoutePreference;
  };
}

export interface BackendInstructionItem {
  instruction: string;
  distance_to_instruction_m?: number;
  direction?: 'straight' | 'left' | 'right' | 'u_turn' | 'staircase' | 'lift';
}

export interface BackendRouteResponse {
  route_id: string;
  navigation_session_id?: string;
  start: string;
  destination: string;
  distance_m: number;
  estimated_time_s: number;
  waypoints: Array<{
    nodeId?: string;
    node_id?: string;
    label?: string;
    position: Position;
  }>;
  geometry: Position[];
  instructions: Array<string | BackendInstructionItem>;
  rerouted?: boolean;
}

export const navigationApi = {
  async calculateRoute(
    startLocationId: string,
    destinationLocationId: string,
    mode: RoutePreference = 'shortest',
    startPosition?: Position
  ): Promise<{ rawResponse: BackendRouteResponse; formattedRoute: Route }> {
    const payload: RouteRequestPayload = {
      start: {
        location_id: startLocationId,
        ...(startPosition ? { position: startPosition } : {}),
      },
      destination: {
        location_id: destinationLocationId,
      },
      options: {
        mode,
      },
    };

    const data = await apiRequest<BackendRouteResponse>('/navigation/route', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const formattedRoute = formatBackendRoute(data);

    return {
      rawResponse: data,
      formattedRoute,
    };
  },
};

export function formatBackendRoute(data: BackendRouteResponse): Route {
  const formattedWaypoints: RouteWaypoint[] = (data.waypoints || []).map((wp, idx) => ({
    nodeId: wp.nodeId || wp.node_id || `wp-${idx}`,
    label: wp.label || `Waypoint ${idx + 1}`,
    position: wp.position,
  }));

  const formattedInstructions: string[] = (data.instructions || []).map((item) => {
    if (typeof item === 'string') return item;
    return item.instruction || 'Continue navigation';
  });

  return {
    distance: Math.round(data.distance_m || 0),
    estimatedTime: Math.round(data.estimated_time_s || Math.ceil((data.distance_m || 0) / 1.2)),
    waypoints: formattedWaypoints,
    instructions: formattedInstructions,
  };
}
