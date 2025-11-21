import React, { useState } from 'react';
import { Student, User, GroundingInfo, StudentStatus, BusStop } from '../types';
import { CheckCircle, MapPin, Info, Loader2, Bus, Shield, Settings, Map, Navigation, Sparkles, RefreshCw } from 'lucide-react';
import { getLocationInsights } from '../services/geminiService';

interface ControlPanelProps {
  user: User;
  allUsers: User[];
  students: Student[];
  stops: BusStop[];
  displayedStudents: Student[]; 
  onUpdateStatus: (studentId: string, status: StudentStatus) => void;
  onUpdateDriver: (studentId: string, driverId: string) => void;
  onSimulateMove: () => void;
  selectedDriverId: string;
  onSelectDriver: (id: string) => void;
  onOptimizeRoute: (driverId: string) => void;
  onRefreshTraffic: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
    user, 
    allUsers, 
    students, 
    stops,
    displayedStudents, 
    onUpdateStatus, 
    onUpdateDriver,
    onSimulateMove,
    selectedDriverId,
    onSelectDriver,
    onOptimizeRoute,
    onRefreshTraffic
}) => {
  const [insights, setInsights] = useState<GroundingInfo | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [adminTab, setAdminTab] = useState<'routes' | 'stops'>('routes');

  const myStudent = students.find(s => s.parentId === user.id);
  const drivers = allUsers.filter(u => u.role === 'driver');
  
  const handleGetInsights = async (stopName: string, address: string) => {
    setLoadingInsights(true);
    setInsights(null);
    const info = await getLocationInsights(`Tell me about the safety and surroundings of the bus stop named "${stopName}" near ${address}. Is it a safe waiting area for kids?`);
    setInsights(info);
    setLoadingInsights(false);
  };

  const getStatusBadge = (status: StudentStatus) => {
    switch (status) {
        case 'planned': return <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold uppercase">Planned</span>;
        case 'boarded': return <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded text-xs font-bold uppercase">On Board</span>;
        case 'absent': return <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-bold uppercase">Absent</span>;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            {user.role === 'driver' && '🚌 Driver Manifest'}
            {user.role === 'parent' && '🏠 Parent Dashboard'}
            {user.role === 'admin' && <><Shield className="text-indigo-600" size={20} /> Admin Console</>}
        </h2>
        {(user.role === 'admin' || user.role === 'driver') && (
             <button 
                onClick={onRefreshTraffic} 
                className="p-1.5 bg-white border rounded-md text-slate-500 hover:text-indigo-600 shadow-sm"
                title="Refresh Traffic Data"
            >
                <RefreshCw size={16} />
             </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* ADMIN VIEW */}
        {user.role === 'admin' && (
            <div className="space-y-6">
                {/* Admin Tabs */}
                <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button 
                        onClick={() => setAdminTab('routes')}
                        className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all ${adminTab === 'routes' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Fleet & Students
                    </button>
                    <button 
                        onClick={() => setAdminTab('stops')}
                        className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all ${adminTab === 'stops' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Bus Stops
                    </button>
                </div>

                {adminTab === 'routes' && (
                    <>
                        {/* Driver Monitor */}
                        <div>
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Fleet Monitor</h3>
                            <div className="grid grid-cols-1 gap-2">
                                {drivers.map(d => {
                                    const count = students.filter(s => s.driverId === d.id).length;
                                    return (
                                        <button
                                            key={d.id}
                                            onClick={() => onSelectDriver(d.id)}
                                            className={`p-3 rounded-lg border flex justify-between items-center text-left transition-colors ${selectedDriverId === d.id ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                                        >
                                            <div>
                                                <div className="font-bold text-slate-800 text-sm">{d.name}</div>
                                                <div className="text-xs text-slate-500">ID: {d.id}</div>
                                            </div>
                                            <div className="text-xs font-medium bg-slate-100 px-2 py-1 rounded text-slate-600">{count} Students</div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        <hr className="border-slate-100" />

                        {/* Student Management */}
                        <div>
                            <h3 className="flex items-center gap-2 font-bold text-slate-700 mb-3">
                                <Settings size={16} /> Student Assignments
                            </h3>
                            <div className="space-y-3">
                                {students.map(student => (
                                    <div key={student.id} className="p-3 border rounded-lg bg-white">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <div className="font-bold text-sm text-slate-800">{student.name}</div>
                                                <div className="text-xs text-slate-500 flex items-center gap-1">
                                                    <MapPin size={10} /> 
                                                    {stops.find(s => s.id === student.busStopId)?.name || 'Unassigned Stop'}
                                                </div>
                                            </div>
                                            {getStatusBadge(student.status)}
                                        </div>
                                        
                                        <div className="mt-2 pt-2 border-t border-slate-50 flex items-center gap-2">
                                            <label className="text-xs font-semibold text-slate-400">Assign Route:</label>
                                            <select 
                                                value={student.driverId}
                                                onChange={(e) => onUpdateDriver(student.id, e.target.value)}
                                                className="w-full text-xs border-slate-200 bg-slate-50 rounded p-1.5 outline-none"
                                            >
                                                {drivers.map(d => (
                                                    <option key={d.id} value={d.id}>{d.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {adminTab === 'stops' && (
                    <div className="space-y-4">
                        <h3 className="font-bold text-slate-700">Official Bus Stops</h3>
                        {stops.map(stop => {
                            const assignedDriver = drivers.find(d => d.id === stop.driverId);
                            const studentCount = students.filter(s => s.busStopId === stop.id).length;
                            return (
                                <div key={stop.id} className="p-3 border rounded-lg bg-white relative overflow-hidden">
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"></div>
                                    <div className="flex justify-between items-start pl-2">
                                        <div>
                                            <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                                                <Navigation size={14} className="text-indigo-500" />
                                                {stop.name}
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1">Lat: {stop.location.lat.toFixed(4)}, Lng: {stop.location.lng.toFixed(4)}</div>
                                        </div>
                                        <div className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-bold">
                                            {studentCount} Students
                                        </div>
                                    </div>
                                    <div className="mt-2 pl-2 pt-2 border-t border-slate-50 text-xs text-slate-500">
                                        Route: <span className="font-medium text-slate-700">{assignedDriver?.name}</span>
                                    </div>
                                </div>
                            )
                        })}
                        <button className="w-full py-2 border-2 border-dashed border-slate-200 rounded-lg text-slate-400 text-sm font-medium hover:border-indigo-300 hover:text-indigo-500 transition-colors">
                            + Add New Stop
                        </button>
                    </div>
                )}
            </div>
        )}

        {/* PARENT VIEW */}
        {user.role === 'parent' && myStudent && (
          <div className="space-y-4">
            <div className={`p-5 rounded-xl border-2 text-center transition-all shadow-sm
                ${myStudent.status === 'absent' ? 'border-red-100 bg-red-50' : 'border-blue-100 bg-blue-50'}`}>
               <div className="mb-4">
                    <div className="text-sm text-slate-500 uppercase tracking-widest font-semibold mb-1">Today's Status</div>
                    <div className={`text-2xl font-bold ${myStudent.status === 'absent' ? 'text-red-600' : 'text-blue-600'}`}>
                        {myStudent.status === 'absent' ? 'Absent' : 'Planned (Going)'}
                    </div>
               </div>
               <div className="flex justify-center gap-4">
                   <button onClick={() => onUpdateStatus(myStudent.id, 'planned')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${myStudent.status !== 'absent' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'}`}>Going</button>
                   <button onClick={() => onUpdateStatus(myStudent.id, 'absent')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${myStudent.status === 'absent' ? 'bg-red-600 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'}`}>Not Going</button>
               </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                <div className="text-xs font-bold text-slate-400 uppercase mb-2">Assigned Stop</div>
                <div className="flex items-start gap-3">
                    <div className="mt-1 text-indigo-600"><MapPin size={20} /></div>
                    <div>
                         {(() => {
                             const stop = stops.find(s => s.id === myStudent.busStopId);
                             return (
                                 <>
                                     <div className="font-bold text-slate-800 text-sm">{stop?.name || 'Unknown Stop'}</div>
                                     <div className="text-xs text-slate-500 mt-1">Use the map to see the walking path from your home.</div>
                                     
                                     <button 
                                        onClick={() => stop && handleGetInsights(stop.name, myStudent.address)}
                                        disabled={loadingInsights}
                                        className="mt-3 text-xs font-medium text-indigo-600 flex items-center gap-1 hover:underline"
                                    >
                                        {loadingInsights ? <Loader2 className="animate-spin" size={12} /> : <Info size={12} />}
                                        Verify Stop Safety
                                    </button>
                                 </>
                             )
                         })()}
                    </div>
                </div>
                {insights && (
                    <div className="mt-3 p-3 bg-indigo-50 rounded border border-indigo-100 text-xs text-slate-600 leading-relaxed">
                        <div className="font-medium mb-1 text-indigo-800">Gemini Insights:</div>
                        {insights.text}
                    </div>
                )}
            </div>
          </div>
        )}

        {/* DRIVER & ADMIN (Movement & Optimization) */}
        {(user.role === 'driver' || user.role === 'admin') && (
           <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button 
                    onClick={onSimulateMove}
                    className="py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md transition-transform active:scale-95 flex items-center justify-center gap-2 text-sm"
                >
                    <Bus size={18} />
                    {user.role === 'admin' ? 'Simulate' : 'Next Stop'}
                </button>

                {selectedDriverId !== 'all' && (
                    <button 
                        onClick={() => onOptimizeRoute(selectedDriverId)}
                        className="py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold shadow-md transition-transform active:scale-95 flex items-center justify-center gap-2 text-sm"
                    >
                        <Sparkles size={18} />
                        Optimize
                    </button>
                )}
              </div>
              
              {/* Traffic Legend Hint */}
              <div className="text-[10px] text-center text-slate-400 italic">
                Optimization considers current traffic conditions (Green/Orange/Red)
              </div>

              {/* Route Manifest Grouped by STOP */}
              {selectedDriverId !== 'all' && (
                <div className="space-y-2">
                    <h3 className="font-semibold text-slate-700 text-sm border-b pb-2">Route Manifest</h3>
                    
                    {stops.filter(s => s.driverId === selectedDriverId).map((stop, stopIdx) => {
                        const stopStudents = displayedStudents.filter(s => s.busStopId === stop.id);
                        if (stopStudents.length === 0) return null;

                        return (
                            <div key={stop.id} className="border rounded-lg bg-slate-50 overflow-hidden">
                                <div className="bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 flex justify-between border-b border-slate-200">
                                    <span>STOP {stopIdx + 1}: {stop.name}</span>
                                    <span>{stopStudents.filter(s => s.status !== 'absent').length} Pickup(s)</span>
                                </div>
                                <div className="divide-y divide-slate-100 bg-white">
                                    {stopStudents.map(student => (
                                        <div key={student.id} className="flex items-center justify-between p-3">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-2 h-2 rounded-full ${student.status === 'absent' ? 'bg-red-500' : student.status === 'boarded' ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
                                                <span className={`text-sm ${student.status === 'absent' ? 'text-slate-400 line-through' : 'text-slate-800 font-medium'}`}>{student.name}</span>
                                            </div>
                                            {student.status !== 'absent' && (
                                                <button 
                                                    onClick={() => onUpdateStatus(student.id, student.status === 'boarded' ? 'planned' : 'boarded')}
                                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${student.status === 'boarded' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-300 hover:bg-slate-200'}`}
                                                >
                                                    <CheckCircle size={18} />
                                                </button>
                                            )}
                                            {student.status === 'absent' && <span className="text-[10px] font-bold text-red-400 border border-red-100 px-1 rounded">ABSENT</span>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
              )}
           </div>
        )}
      </div>
    </div>
  );
};

export default ControlPanel;