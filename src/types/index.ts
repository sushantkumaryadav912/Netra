export type LocationType =
  | 'classroom'
  | 'lab'
  | 'office'
  | 'faculty_room'
  | 'washroom'
  | 'staircase'
  | 'lift'
  | 'entrance'
  | 'exit'
  | 'corridor'
  | 'junction'
  | 'cafeteria'
  | 'library'
  | 'auditorium'
  | 'other';

export interface Building {
  id: string;
  name: string;
  city: string;
}

export interface Floor {
  id: string;
  number: number;
  name: string;
  wings: string[];
}

export interface Position {
  x: number;
  y: number;
}

export interface Location {
  id: string;
  name: string;
  type: LocationType;
  floor: number;
  wing: string;
  position: Position;
}

export interface Landmark {
  id: string;
  name: string;
  floor: number;
  wing: string;
  position: Position;
  referenceText?: string;
}

export interface GraphNode {
  id: string;
  position: Position;
  floor: number;
  type: LocationType;
  locationId?: string;
  label?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  distance: number;
}

export interface NavigationGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface RouteWaypoint {
  nodeId: string;
  label: string;
  position: Position;
}

export interface Route {
  distance: number;
  estimatedTime: number;
  waypoints: RouteWaypoint[];
  instructions: string[];
}

export interface SearchResult {
  location: Location;
  score: number;
}

export type RoutePreference = 'shortest' | 'fastest' | 'avoid_stairs' | 'prefer_lift' | 'accessible';

export interface User {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  prn?: string;
  batch?: string;
  division?: string;
  branch?: string;
  dob?: string;
  phone?: string;
  gender?: string;
  verificationStatus?: 'unverified' | 'pending' | 'verified';
  createdAt: string;
  lastLoginAt: string;
  preferences: {
    routePreference: RoutePreference;
  theme: 'light' | 'dark' | 'system';
  cameraAccess: boolean;
  notifications: boolean;
  analytics: boolean;
  crashReports: boolean;
  mapQuality: 'standard' | 'high' | 'satellite';
    offlineMaps: boolean;
  autoReroute: boolean;
    arMode: 'auto' | 'manual' | 'always' | 'never';
  };
}

export interface HistoryEntry {
  id: string;
  destinationId: string;
  destinationName: string;
  destinationType: LocationType;
  timestamp: string;
  distance?: number;
  duration?: number;
}
