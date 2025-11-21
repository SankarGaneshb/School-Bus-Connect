export interface Location {
  lat: number;
  lng: number;
}

export type StudentStatus = 'planned' | 'absent' | 'boarded';

export interface BusStop {
  id: string;
  name: string;
  location: Location;
  driverId: string; // The driver assigned to this route/stop
}

export interface Student {
  id: string;
  name: string;
  address: string;
  location: Location;
  status: StudentStatus;
  parentId: string; // To link with the current user
  driverId: string; // Assigned Bus/Driver (derived from stop usually, but kept for direct queries)
  busStopId: string; // The official stop they must go to
}

export interface User {
  id: string;
  role: 'driver' | 'parent' | 'admin';
  linkedStudentId?: string; // If parent
  name: string;
}

export interface GroundingInfo {
  text: string;
  sources: {
    title: string;
    uri: string;
  }[];
}