import React, { useMemo } from 'react';
import { Student, Location, BusStop } from '../types';
import { Bus, School } from 'lucide-react';

export interface BusInfo {
  id: string;
  name: string;
  location: Location;
  color: string;
}

interface MapCanvasProps {
  students: Student[];
  stops: BusStop[];
  buses: BusInfo[];
  schoolLocation: Location;
  userRole: 'driver' | 'parent' | 'admin';
  currentUserId: string;
  trafficData: Record<string, 'low' | 'medium' | 'heavy'>;
}

const MapCanvas: React.FC<MapCanvasProps> = ({ students, stops, buses, schoolLocation, userRole, currentUserId, trafficData }) => {
  
  const getFillColor = (student: Student) => {
    if (student.status === 'absent') return '#EF4444'; // Red-500
    if (student.status === 'boarded') return '#10B981'; // Emerald-500
    
    // If showing all drivers (admin view), color by driver
    if (buses.length > 1) {
        const bus = buses.find(b => b.id === student.driverId);
        return bus ? bus.color : '#6366F1';
    }

    // Parent view: Highlight my child
    if (userRole === 'parent' && student.parentId === currentUserId) return '#3B82F6';
    
    // Default driver view
    return '#6366F1'; // Indigo-500
  };

  const getOpacity = (student: Student) => {
     if (student.status === 'absent') return 0.4;
     return 1;
  };

  // --- Auto-Scaling Logic ---
  const { scale, translateX, translateY } = useMemo(() => {
    const padding = 100; 
    const width = 800;
    const height = 600;

    // Gather all points (students + stops + buses + school)
    const points = [
        ...students.map(s => s.location),
        ...stops.map(s => s.location),
        ...buses.map(b => b.location),
        schoolLocation
    ];

    if (points.length === 0) {
        return { 
            scale: 10000, 
            translateX: (width / 2) - (schoolLocation.lat * 10000), 
            translateY: (height / 2) - (schoolLocation.lng * 10000) 
        };
    }

    const lats = points.map(p => p.lat);
    const lngs = points.map(p => p.lng);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latRange = maxLat - minLat || 0.005; 
    const lngRange = maxLng - minLng || 0.005;

    const scaleX = (width - padding * 2) / latRange;
    const scaleY = (height - padding * 2) / lngRange;
    const finalScale = Math.min(scaleX, scaleY);

    const contentWidth = latRange * finalScale;
    const contentHeight = lngRange * finalScale;

    const offX = (width - contentWidth) / 2 - minLat * finalScale;
    const offY = (height - contentHeight) / 2 - minLng * finalScale;

    return { scale: finalScale, translateX: offX, translateY: offY };
  }, [students, stops, buses, schoolLocation]);

  const project = (loc: Location) => ({
    x: loc.lat * scale + translateX,
    y: loc.lng * scale + translateY
  });

  const viewBox = "0 0 800 600";
  const schoolPos = project(schoolLocation);

  const getTrafficColor = (level?: 'low' | 'medium' | 'heavy') => {
    switch (level) {
        case 'heavy': return '#EF4444'; // Red
        case 'medium': return '#F59E0B'; // Orange
        case 'low': 
        default: return '#10B981'; // Emerald
    }
  };

  return (
    <div className="w-full h-full bg-slate-100 rounded-xl border border-slate-200 relative overflow-hidden shadow-inner">
      <div 
        className="absolute inset-0 opacity-10 pointer-events-none" 
        style={{ 
          backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', 
          backgroundSize: '20px 20px' 
        }} 
      />

      <svg className="w-full h-full" viewBox={viewBox} preserveAspectRatio="xMidYMid meet">
        <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
            </marker>
        </defs>

        {/* 1. Routes (Connect Stops -> School) - Rendered as Segments for Traffic */}
        {buses.map((bus, busIdx) => {
            const busStops = stops.filter(s => s.driverId === bus.id);
            if (busStops.length === 0) return null;

            // Create an array of nodes: [Stop1, Stop2, ..., School]
            const routeNodes = [
                ...busStops.map(s => ({ id: s.id, pos: project(s.location) })),
                { id: 'school', pos: schoolPos }
            ];

            const isDashed = busIdx % 2 !== 0;

            return (
                <g key={`route-${bus.id}`}>
                    {routeNodes.map((node, i) => {
                        if (i === routeNodes.length - 1) return null; // Last node has no next node
                        const nextNode = routeNodes[i + 1];
                        
                        // Generate Segment Key
                        const segmentKey = `${node.id}|${nextNode.id}`;
                        const trafficLevel = trafficData[segmentKey] || 'low';
                        const segmentColor = getTrafficColor(trafficLevel);

                        return (
                            <g key={segmentKey}>
                                {/* Base highlighter */}
                                <line 
                                    x1={node.pos.x} y1={node.pos.y}
                                    x2={nextNode.pos.x} y2={nextNode.pos.y}
                                    stroke={segmentColor}
                                    strokeOpacity="0.2"
                                    strokeWidth="12"
                                    strokeLinecap="round"
                                />
                                {/* Core Line */}
                                <line 
                                    x1={node.pos.x} y1={node.pos.y}
                                    x2={nextNode.pos.x} y2={nextNode.pos.y}
                                    stroke={segmentColor}
                                    strokeOpacity="0.8"
                                    strokeWidth="3"
                                    strokeDasharray={isDashed ? "6, 4" : "none"}
                                    strokeLinecap="round"
                                />
                            </g>
                        );
                    })}
                </g>
            );
        })}

        {/* 2. Walking Paths (Student Home -> Bus Stop) */}
        {students.map(student => {
            if (student.status === 'absent') return null;
            const assignedStop = stops.find(s => s.id === student.busStopId);
            if (!assignedStop) return null;

            const start = project(student.location);
            const end = project(assignedStop.location);

            return (
                <line 
                    key={`walk-${student.id}`}
                    x1={start.x} y1={start.y}
                    x2={end.x} y2={end.y}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    markerEnd="url(#arrowhead)"
                    opacity="0.7"
                />
            );
        })}

        {/* 3. School */}
        <g transform={`translate(${schoolPos.x}, ${schoolPos.y})`}>
             <circle r="35" fill="#F59E0B" fillOpacity="0.2" />
             <circle r="10" fill="#F59E0B" stroke="white" strokeWidth="2" />
             <foreignObject x="-20" y="-20" width="40" height="40">
                <div className="flex items-center justify-center h-full w-full text-amber-700">
                   <School size={24} />
                </div>
             </foreignObject>
             <text y="45" textAnchor="middle" className="text-xs font-bold fill-amber-700 uppercase tracking-wide" style={{ textShadow: '0 1px 2px white' }}>School</text>
        </g>

        {/* 4. Bus Stops */}
        {stops.map((stop, idx) => {
            const pos = project(stop.location);
            const bus = buses.find(b => b.id === stop.driverId);
            const color = bus ? bus.color : '#64748b';

            return (
                <g key={`stop-${stop.id}`} transform={`translate(${pos.x}, ${pos.y})`}>
                    {/* Stop Pole */}
                    <line y1="0" y2="20" stroke="#475569" strokeWidth="3" />
                    
                    {/* Stop Sign */}
                    <circle r="10" fill="white" stroke={color} strokeWidth="3" />
                    <text y="3.5" textAnchor="middle" fontSize="10" fontWeight="900" fill={color} style={{ fontFamily: 'sans-serif' }}>{idx + 1}</text>
                    
                    {/* Stop Label */}
                    {(userRole === 'admin' || userRole === 'driver') && (
                         <text y="-15" textAnchor="middle" className="text-[9px] font-bold fill-slate-600" style={{ textShadow: '0 1px 2px white' }}>
                            {stop.name}
                        </text>
                    )}
                </g>
            )
        })}

        {/* 5. Students */}
        {students.map((student) => {
          const isMyChild = student.parentId === currentUserId;
          const opacity = getOpacity(student);
          const pos = project(student.location);
          const fillColor = getFillColor(student);
          
          return (
            <g 
              key={student.id} 
              transform={`translate(${pos.x}, ${pos.y})`}
              style={{ opacity, transition: 'all 0.5s ease-in-out' }}
            >
              {isMyChild && student.status !== 'absent' && (
                 <circle r="25" className="animate-ping origin-center" fill="#3B82F6" fillOpacity="0.3" />
              )}
              
              <circle r="6" fill={fillColor} stroke="white" strokeWidth="1.5" />
              
              <foreignObject x="-100" y="8" width="200" height="60" style={{ overflow: 'visible' }}>
                 <div className="flex flex-col items-center pointer-events-none">
                    <div className={`px-1.5 py-0.5 rounded shadow-sm border text-[9px] font-bold mb-0.5 whitespace-nowrap ${student.status === 'absent' ? 'bg-red-50 text-red-400 border-red-100' : 'bg-white text-slate-700 border-slate-200'}`}>
                        {student.name}
                    </div>
                 </div>
              </foreignObject>
            </g>
          );
        })}

        {/* 6. Buses */}
        {buses.map(bus => {
            const busPos = project(bus.location);
            return (
                <g 
                    key={bus.id}
                    transform={`translate(${busPos.x}, ${busPos.y})`}
                    style={{ transition: 'transform 1s linear' }}
                >
                    <circle r="22" fill={bus.color} fillOpacity="0.3" />
                    <circle r="16" fill="white" stroke={bus.color} strokeWidth="3" />
                    <foreignObject x="-10" y="-10" width="20" height="20">
                        <Bus size={20} color={bus.color} style={{ fill: 'none' }} />
                    </foreignObject>
                </g>
            );
        })}

      </svg>
      
      {/* Legend */}
      <div className="absolute top-4 right-4 bg-white/95 backdrop-blur p-3 rounded-lg shadow-md text-xs space-y-2 border border-slate-200 max-w-[150px]">
        <div className="font-bold text-slate-500 mb-1 uppercase text-[10px]">Legend</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-white border-2 border-indigo-500 flex items-center justify-center"><span className="text-[6px] text-indigo-500 font-bold">#</span></div> Stop Sequence</div>
        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-indigo-500"></div> Student Home</div>
        <div className="flex items-center gap-2"><div className="w-6 h-[1px] border-t border-slate-400 border-dashed"></div> Walking Path</div>
        
        <div className="h-[1px] bg-slate-200 my-2"></div>
        <div className="font-bold text-slate-500 mb-1 uppercase text-[10px]">Traffic</div>
        <div className="flex items-center gap-2"><div className="w-4 h-1 rounded bg-emerald-500"></div> Low</div>
        <div className="flex items-center gap-2"><div className="w-4 h-1 rounded bg-amber-500"></div> Medium</div>
        <div className="flex items-center gap-2"><div className="w-4 h-1 rounded bg-red-500"></div> Heavy</div>
      </div>
    </div>
  );
};

export default MapCanvas;