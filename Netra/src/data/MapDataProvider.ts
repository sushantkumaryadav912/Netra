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

let provider: MapDataProvider | null = null;

export function getMapDataProvider(): MapDataProvider {
  if (!provider) {
    provider = new LocalMapDataProvider();
  }
  return provider;
}
