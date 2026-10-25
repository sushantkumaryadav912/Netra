import buildingData from '@/src/data/building.json';
import floorsData from '@/src/data/floors.json';
import locationsData from '@/src/data/locations.json';
import landmarksData from '@/src/data/landmarks.json';
import graphData from '@/src/data/navigation-graph.json';
import type {
  Building,
  Floor,
  Location,
  Landmark,
  NavigationGraph,
} from '@/src/types';

export interface MapData {
  building: Building;
  floors: Floor[];
  locations: Location[];
  landmarks: Landmark[];
  graph: NavigationGraph;
}

export interface MapDataProvider {
  getMapData(): MapData;
  getBuilding(): Building;
  getFloors(): Floor[];
  getLocations(): Location[];
  getLandmarks(): Landmark[];
  getGraph(): NavigationGraph;
  getLocationsByFloor(floor: number): Location[];
  getLocationById(id: string): Location | undefined;
  getLocationsByType(type: string): Location[];
}

class LocalMapDataProvider implements MapDataProvider {
  private data: MapData;

  constructor() {
    this.data = {
      building: buildingData as Building,
      floors: floorsData as Floor[],
      locations: locationsData as Location[],
      landmarks: landmarksData as Landmark[],
      graph: graphData as NavigationGraph,
    };
  }

  getMapData(): MapData {
    return this.data;
  }

  getBuilding(): Building {
    return this.data.building;
  }

  getFloors(): Floor[] {
    return this.data.floors;
  }

  getLocations(): Location[] {
    return this.data.locations;
  }

  getLandmarks(): Landmark[] {
    return this.data.landmarks;
  }

  getGraph(): NavigationGraph {
    return this.data.graph;
  }

  getLocationsByFloor(floor: number): Location[] {
    return this.data.locations.filter((l) => l.floor === floor);
  }

  getLocationById(id: string): Location | undefined {
    return this.data.locations.find((l) => l.id === id);
  }

  getLocationsByType(type: string): Location[] {
    return this.data.locations.filter((l) => l.type === type);
  }
}

export class RemoteMapDataProvider implements MapDataProvider {
  private localFallback: MapDataProvider;
  private remoteData: MapData | null = null;
  private lastSyncedAt: number = 0;

  constructor() {
    this.localFallback = new LocalMapDataProvider();
  }

  private listeners: Set<() => void> = new Set();

  addListener(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(): void {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (e) {
        console.warn('[RemoteMapDataProvider] Listener error:', e);
      }
    });
  }

  async syncWithBackend(): Promise<boolean> {
    try {
      const { mapApi } = await import('@/src/services/api/mapApi');
      const snapshot = await mapApi.getMapSnapshot();
      if (snapshot && snapshot.locations && snapshot.locations.length > 0) {
        this.remoteData = {
          building: snapshot.building || this.localFallback.getBuilding(),
          floors: snapshot.floors || this.localFallback.getFloors(),
          locations: snapshot.locations,
          landmarks: snapshot.landmarks || [],
          graph: {
            nodes: snapshot.nodes || [],
            edges: snapshot.edges || [],
          },
        };
        this.lastSyncedAt = Date.now();
        this.notifyListeners();
        return true;
      }
    } catch (error) {
      console.warn('[RemoteMapDataProvider] Remote snapshot sync failed, trying floor 4 details:', error);
      try {
        const { mapApi } = await import('@/src/services/api/mapApi');
        const floor4 = await mapApi.getFloorDetails(4);
        if (floor4 && floor4.locations) {
          this.remoteData = {
            building: this.localFallback.getBuilding(),
            floors: this.localFallback.getFloors(),
            locations: floor4.locations,
            landmarks: floor4.landmarks || [],
            graph: {
              nodes: floor4.nodes || [],
              edges: floor4.edges || [],
            },
          };
          this.lastSyncedAt = Date.now();
          this.notifyListeners();
          return true;
        }
      } catch (err) {
        console.warn('[RemoteMapDataProvider] Remote sync failed, using local fallback cache:', err);
      }
    }
    return false;
  }

  getMapData(): MapData {
    return this.remoteData || this.localFallback.getMapData();
  }

  getBuilding(): Building {
    return this.remoteData?.building || this.localFallback.getBuilding();
  }

  getFloors(): Floor[] {
    return this.remoteData?.floors || this.localFallback.getFloors();
  }

  getLocations(): Location[] {
    return this.remoteData?.locations || this.localFallback.getLocations();
  }

  getLandmarks(): Landmark[] {
    return this.remoteData?.landmarks || this.localFallback.getLandmarks();
  }

  getGraph(): NavigationGraph {
    return this.remoteData?.graph || this.localFallback.getGraph();
  }

  getLocationsByFloor(floor: number): Location[] {
    const locs = this.getLocations();
    return locs.filter((l) => l.floor === floor);
  }

  getLocationById(id: string): Location | undefined {
    const locs = this.getLocations();
    return locs.find((l) => l.id.toLowerCase() === id.toLowerCase());
  }

  getLocationsByType(type: string): Location[] {
    const locs = this.getLocations();
    return locs.filter((l) => l.type === type);
  }
}

let provider: RemoteMapDataProvider | null = null;

export function getMapDataProvider(): RemoteMapDataProvider {
  if (!provider) {
    provider = new RemoteMapDataProvider();
  }
  return provider;
}

export async function syncRemoteMapData(): Promise<boolean> {
  const p = getMapDataProvider();
  return p.syncWithBackend();
}

