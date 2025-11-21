import React, { useState, useEffect, useCallback, useMemo } from 'react';
import MapCanvas, { BusInfo } from './components/MapCanvas';
import ControlPanel from './components/ControlPanel';
import { Student, User, Location, StudentStatus, BusStop } from './types';
import { Bus, UserCircle } from 'lucide-react';

// Mock Data with Driver Assignments
const MOCK_USERS: User[] = [
  { id: 'a1', role: 'admin', name: 'Admin User' },
  // Drivers
  { id: 'd1', role: 'driver', name: 'Mr. Anil (Route A)' },
  { id: 'd2', role: 'driver', name: 'Mr. Rajesh (Route B)' },
  // Parents Route A
  { id: 'p1', role: 'parent', linkedStudentId: 's1', name: 'Mrs. Anandan' },
  { id: 'p2', role: 'parent', linkedStudentId: 's2', name: 'Mr. Ram' },
  { id: 'p3', role: 'parent', linkedStudentId: 's3', name: 'Ms. Vasu' },
  { id: 'p4', role: 'parent', linkedStudentId: 's4', name: 'Mr. Karthik' },
  { id: 'p5', role: 'parent', linkedStudentId: 's5', name: 'Ms. Deepa' },
  // Parents Route B
  { id: 'p6', role: 'parent', linkedStudentId: 's6', name: 'Mr. Raghu' },
  { id: 'p7', role: 'parent', linkedStudentId: 's7', name: 'Ms. Sree' },
  { id: 'p8', role: 'parent', linkedStudentId: 's8', name: 'Mr. Amit' },
  { id: 'p9', role: 'parent', linkedStudentId: 's9', name: 'Mrs. Priya' },
  { id: 'p10', role: 'parent', linkedStudentId: 's10', name: 'Mr. Rohan' },
];

const SCHOOL_LOCATION = { lat: 12.982, lng: 77.765 }; // Whitefield area

// Defined Official Bus Stops
const MOCK_BUS_STOPS: BusStop[] = [
  // Route A Stops (South)
  { id: 'stopA1', name: 'Palm Meadows Gate', location: { lat: 12.9650, lng: 77.7500 }, driverId: 'd1' },
  { id: 'stopA2', name: 'Nagondanahalli Circle', location: { lat: 12.9715, lng: 77.7675 }, driverId: 'd1' },
  { id: 'stopA3', name: 'Immadisetti Block', location: { lat: 12.9770, lng: 77.7625 }, driverId: 'd1' },

  // Route B Stops (North/East)
  { id: 'stopB1', name: 'Kadugodi Metro', location: { lat: 12.9980, lng: 77.7750 }, driverId: 'd2' },
  { id: 'stopB2', name: 'Hope Farm Jct', location: { lat: 12.9850, lng: 77.7700 }, driverId: 'd2' },
  { id: 'stopB3', name: 'ITPL Main Gate', location: { lat: 12.9880, lng: 77.7500 }, driverId: 'd2' },
];

// Students linked to Stops (5 per route)
const MOCK_STUDENTS: Student[] = [
  // Route A Students
  { id: 's1', name: 'Anandan', address: 'Villa 45, Palm Meadows', location: { lat: 12.9645, lng: 77.7495 }, status: 'planned', parentId: 'p1', driverId: 'd1', busStopId: 'stopA1' },
  { id: 's2', name: 'Ram', address: 'DSR Green Fields', location: { lat: 12.9711, lng: 77.7679 }, status: 'planned', parentId: 'p2', driverId: 'd1', busStopId: 'stopA2' },
  { id: 's3', name: 'Vasu', address: 'Prestige Ozone', location: { lat: 12.9720, lng: 77.7665 }, status: 'absent', parentId: 'p3', driverId: 'd1', busStopId: 'stopA2' },
  { id: 's4', name: 'Karthik', address: 'Sri Prasanna Apts', location: { lat: 12.9780, lng: 77.7619 }, status: 'planned', parentId: 'p4', driverId: 'd1', busStopId: 'stopA3' },
  { id: 's5', name: 'Deepa', address: 'Silver Oak Layout', location: { lat: 12.9765, lng: 77.7630 }, status: 'planned', parentId: 'p5', driverId: 'd1', busStopId: 'stopA3' },

  // Route B Students
  { id: 's6', name: 'Raghu', address: 'Bel Air Drive', location: { lat: 12.9975, lng: 77.7760 }, status: 'planned', parentId: 'p6', driverId: 'd2', busStopId: 'stopB1' },
  { id: 's7', name: 'Sree', address: 'Golden Blossom', location: { lat: 12.9990, lng: 77.7740 }, status: 'planned', parentId: 'p7', driverId: 'd2', busStopId: 'stopB1' },
  { id: 's8', name: 'Amit', address: 'Salarpuria Sattva', location: { lat: 12.9860, lng: 77.7710 }, status: 'boarded', parentId: 'p8', driverId: 'd2', busStopId: 'stopB2' },
  { id: 's9', name: 'Priya', address: 'Brigade Cosmopolis', location: { lat: 12.9840, lng: 77.7690 }, status: 'planned', parentId: 'p9', driverId: 'd2', busStopId: 'stopB2' },
  { id: 's10', name: 'Rohan', address: 'Ascendas Park Square', location: { lat: 12.9890, lng: 77.7510 }, status: 'planned', parentId: 'p10', driverId: 'd2', busStopId: 'stopB3' },
];

const App: React.FC = () => {
  const [students, setStudents] = useState<Student[]>(MOCK_STUDENTS);
  const [busStops, setBusStops] = useState<BusStop[]>(MOCK_BUS_STOPS);
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USERS[0]); // Default to Admin
  const [trafficData, setTrafficData] = useState<Record<string, 'low'|'medium'|'heavy'>>({});
  
  // Driver starting positions (Start at their first stop roughly)
  const [busLocations, setBusLocations] = useState<Record<string, Location>>({
    d1: { lat: 12.9650, lng: 77.7500 }, // Stop A1
    d2: { lat: 12.9980, lng: 77.7750 }  // Stop B1
  });
  
  // Driver Colors for Map
  const driverColors: Record<string, string> = {
    d1: '#4F46E5', // Indigo
    d2: '#059669', // Emerald
  };
  
  // Admin View Selection (defaults to first driver instead of 'all')
  const [adminSelectedDriverId, setAdminSelectedDriverId] = useState<string>('d1');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  
  // Index tracks which STOP the bus is at (not which student)
  const [routeIndex, setRouteIndex] = useState<Record<string, number>>({ d1: 0, d2: 0 });

  // Generate random traffic data for segments
  const generateTraffic = useCallback(() => {
    const levels: ('low' | 'medium' | 'heavy')[] = ['low', 'medium', 'heavy'];
    const newTraffic: Record<string, 'low' | 'medium' | 'heavy'> = {};
    
    // Generate for all possible segments (stops -> stops, stops -> school)
    const allStops = [...busStops];
    
    // Connect every stop to every other stop + school (simplified graph)
    for (let i = 0; i < allStops.length; i++) {
        for (let j = 0; j < allStops.length; j++) {
            if (i !== j) {
                newTraffic[`${allStops[i].id}|${allStops[j].id}`] = levels[Math.floor(Math.random() * levels.length)];
            }
        }
        newTraffic[`${allStops[i].id}|school`] = levels[Math.floor(Math.random() * levels.length)];
    }
    
    setTrafficData(newTraffic);
  }, [busStops]);

  useEffect(() => {
    generateTraffic();
  }, [generateTraffic]);

  // Handle Status Update
  const updateStudentStatus = useCallback((studentId: string, newStatus: StudentStatus) => {
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return { ...s, status: newStatus };
      }
      return s;
    }));
  }, []);

  // Handle Driver/Stop Assignment (Admin)
  const updateStudentDriver = useCallback((studentId: string, newDriverId: string) => {
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        // When changing driver, we should conceptually change stop, 
        // but for this simplified UI we just update the driverId linkage
        return { ...s, driverId: newDriverId };
      }
      return s;
    }));
  }, []);

  // Helper to calculate distance
  const getDist = (l1: Location, l2: Location) => {
    return Math.sqrt(Math.pow(l1.lat - l2.lat, 2) + Math.pow(l1.lng - l2.lng, 2));
  };

  // Route Optimization Logic
  const optimizeRoute = useCallback((driverId: string) => {
    // Get stops assigned to this driver
    const driverStops = busStops.filter(s => s.driverId === driverId);
    if (driverStops.length < 2) return; // No need to optimize 0 or 1 stop

    const startLocation = busLocations[driverId] || driverStops[0].location;
    
    // Greedy Algorithm: Nearest Neighbor with Traffic Penalty
    const optimizedStops: BusStop[] = [];
    const remainingStops = [...driverStops];
    
    let currentLocation = startLocation;

    while (remainingStops.length > 0) {
        let bestStopIdx = -1;
        let minCost = Infinity;

        for (let i = 0; i < remainingStops.length; i++) {
            const stop = remainingStops[i];
            const dist = getDist(currentLocation, stop.location);
            
            // Check traffic penalty if we have a valid previous ID, otherwise assume low
            // We approximate segment ID using stop IDs. 
            // Note: In a real app, we'd need the ID of the 'currentLocation' if it's a stop.
            // For simplicity, we randomize cost slightly based on general traffic if exact segment unknown
            const penalty = 1 + Math.random(); // Simulated penalty factor
            
            const cost = dist * penalty;

            if (cost < minCost) {
                minCost = cost;
                bestStopIdx = i;
            }
        }

        if (bestStopIdx !== -1) {
            const nextStop = remainingStops[bestStopIdx];
            optimizedStops.push(nextStop);
            currentLocation = nextStop.location;
            remainingStops.splice(bestStopIdx, 1);
        }
    }

    // Update global stops state to reflect new order for this driver
    setBusStops(prev => {
        const otherStops = prev.filter(s => s.driverId !== driverId);
        // We put the optimized stops first or append, doesn't matter as long as we rebuild the full list correctly
        // Ideally we replace the chunk belonging to this driver
        return [...otherStops, ...optimizedStops];
    });

    // Reset route index to 0 (start of new route)
    setRouteIndex(prev => ({ ...prev, [driverId]: 0 }));
    
    // Move bus to first stop of new route to visualize start
    if (optimizedStops.length > 0) {
        setBusLocations(prev => ({ ...prev, [driverId]: optimizedStops[0].location }));
    }

  }, [busStops, busLocations]);

  // Determine active driver context
  const activeDriverId = useMemo(() => {
    if (currentUser.role === 'driver') return currentUser.id;
    if (currentUser.role === 'admin') return adminSelectedDriverId;
    if (currentUser.role === 'parent') {
        const child = students.find(s => s.parentId === currentUser.id);
        return child?.driverId || 'd1';
    }
    return 'd1';
  }, [currentUser, adminSelectedDriverId, students]);

  // Filter students for Display
  const displayedStudents = useMemo(() => {
    if (activeDriverId === 'all') return students;
    return students.filter(s => s.driverId === activeDriverId);
  }, [students, activeDriverId]);

  // Filter stops for Map Scaling (So map zooms to just this route)
  const displayedStops = useMemo(() => {
    if (activeDriverId === 'all') return busStops;
    return busStops.filter(s => s.driverId === activeDriverId);
  }, [busStops, activeDriverId]);

  // Prepare Bus Data for Map
  const mapBuses = useMemo<BusInfo[]>(() => {
    if (activeDriverId === 'all') {
        return MOCK_USERS.filter(u => u.role === 'driver').map(d => ({
            id: d.id,
            name: d.name,
            location: busLocations[d.id] || SCHOOL_LOCATION,
            color: driverColors[d.id] || '#64748b'
        }));
    }
    const driver = MOCK_USERS.find(u => u.id === activeDriverId);
    return driver ? [{
        id: driver.id,
        name: driver.name,
        location: busLocations[driver.id] || SCHOOL_LOCATION,
        color: driverColors[driver.id] || '#64748b'
    }] : [];
  }, [activeDriverId, busLocations]);

  // Simulate Bus Movement along OFFICIAL STOPS
  const moveBus = useCallback((targetDriverIds?: string[]) => {
    let driversToMove: string[] = [];

    if (targetDriverIds) {
        driversToMove = targetDriverIds;
    } else {
        driversToMove = activeDriverId === 'all' 
            ? MOCK_USERS.filter(u => u.role === 'driver').map(u => u.id)
            : [activeDriverId];
    }

    setBusLocations(prevLocations => {
        const newLocations = { ...prevLocations };
        const newIndices = { ...routeIndex };

        driversToMove.forEach(driverId => {
            // Get Route: Driver's Stops + School
            const driverStops = busStops.filter(s => s.driverId === driverId);
            
            if (driverStops.length === 0) return;

            const route = [
                ...driverStops.map(s => s.location),
                SCHOOL_LOCATION
            ];

            const currentIndex = newIndices[driverId] || 0;
            const nextIndex = (currentIndex + 1) % route.length;
            
            newLocations[driverId] = route[nextIndex];
            newIndices[driverId] = nextIndex;
        });

        setRouteIndex(newIndices);
        return newLocations;
    });
  }, [activeDriverId, busStops, routeIndex]);

  // Auto-Simulation: Update ALL bus locations every 60 seconds
  useEffect(() => {
    const intervalId = setInterval(() => {
      const allDriverIds = MOCK_USERS.filter(u => u.role === 'driver').map(u => u.id);
      moveBus(allDriverIds);
    }, 60000); // 60 seconds

    return () => clearInterval(intervalId);
  }, [moveBus]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Header */}
      <header className="bg-indigo-600 text-white p-4 shadow-lg sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
             <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm">
                <Bus size={24} />
             </div>
             <div>
               <h1 className="text-xl font-bold tracking-tight">School Bus Connect</h1>
               <p className="text-xs text-indigo-200">Official Route & Stop Manager</p>
             </div>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="hidden md:block text-right">
                <div className="text-sm font-medium">{currentUser.name}</div>
                <div className="text-xs text-indigo-200 uppercase">{currentUser.role}</div>
             </div>
             <div className="relative">
                <button 
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="p-2 bg-indigo-700 rounded-full hover:bg-indigo-800 transition-colors"
                >
                    <UserCircle size={24} />
                </button>
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl py-2 border border-slate-100 z-50 max-h-96 overflow-y-auto">
                      <div className="px-4 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">Switch User</div>
                      {MOCK_USERS.map(u => (
                          <button 
                              key={u.id}
                              onClick={() => {
                                setCurrentUser(u);
                                if (u.role === 'admin') setAdminSelectedDriverId('d1'); // Default to first driver
                                setIsUserMenuOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 border-b border-slate-50 last:border-0 ${currentUser.id === u.id ? 'text-indigo-600 font-bold' : 'text-slate-600'}`}
                          >
                              {u.name} <span className="text-[10px] bg-slate-100 px-1 rounded ml-2">{u.role}</span>
                          </button>
                      ))}
                  </div>
                )}
             </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Map */}
        <div className="lg:col-span-2 h-[500px] lg:h-auto min-h-[500px]">
            <MapCanvas 
                students={displayedStudents} 
                stops={displayedStops}
                buses={mapBuses}
                schoolLocation={SCHOOL_LOCATION}
                userRole={currentUser.role}
                currentUserId={currentUser.id}
                trafficData={trafficData}
            />
        </div>

        {/* Right Column: Controls */}
        <div className="h-[600px] lg:h-auto">
            <ControlPanel 
                user={currentUser}
                allUsers={MOCK_USERS}
                students={students}
                stops={busStops} // Pass all stops to control panel for management
                displayedStudents={displayedStudents}
                onUpdateStatus={updateStudentStatus}
                onUpdateDriver={updateStudentDriver}
                onSimulateMove={() => moveBus()}
                selectedDriverId={activeDriverId}
                onSelectDriver={setAdminSelectedDriverId}
                onOptimizeRoute={optimizeRoute}
                onRefreshTraffic={generateTraffic}
            />
        </div>

      </main>
    </div>
  );
};

export default App;