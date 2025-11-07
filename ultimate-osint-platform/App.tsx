
import React, { useState, useCallback, useRef } from 'react';
import { ProbeType, Stats, SheetTarget } from './types';
import { runProbe } from './services/geminiService';
import { MobileIcon, AadhaarIcon, EmailIcon, VehicleIcon, TestIcon, ClearIcon } from './components/icons';
import { GoogleSheetImporter } from './components/GoogleSheetImporter';

// --- Reusable Child Components --- //

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
}
const StatCard: React.FC<StatCardProps> = ({ label, value, unit }) => (
  <div className="bg-gray-800/30 backdrop-blur-sm border border-cyan-500/30 rounded-lg p-3 sm:p-4 text-center flex flex-col justify-center items-center neon-cyan-box-lite transition-all duration-300">
    <p className="text-2xl sm:text-3xl font-bold text-cyan-400 neon-cyan-text">{value}{unit}</p>
    <p className="text-xs sm:text-sm text-gray-300 uppercase tracking-widest">{label}</p>
  </div>
);

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}
const ActionButton: React.FC<ActionButtonProps> = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="bg-gray-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg p-3 flex flex-col items-center justify-center space-y-2 text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-100 transition-all duration-300 hover:shadow-cyan-500/20 shadow-lg"
  >
    {icon}
    <span className="text-xs font-medium">{label}</span>
  </button>
);


// --- Main App Component --- //

const App: React.FC = () => {
  const [stats, setStats] = useState<Stats>({ total: 0, success: 0, active: 0, responseTime: 0 });
  const [probeType, setProbeType] = useState<ProbeType>(ProbeType.NONE);
  const [targetData, setTargetData] = useState('');
  const [results, setResults] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  const [sheetTargets, setSheetTargets] = useState<SheetTarget[]>([]);
  const isBatchRunningRef = useRef(false);


  const handleLaunchProbe = useCallback(async (pType: ProbeType, tData: string) => {
    if (pType === ProbeType.NONE || !tData.trim()) {
      setError('Probe type and target data cannot be empty.');
      return;
    }
    setError('');
    setIsLoading(true);
    
    // Append results for batch mode
    if(!isBatchRunningRef.current) setResults('');
    
    setStats(prev => ({ ...prev, total: prev.total + 1, active: prev.active + 1 }));
    const startTime = Date.now();

    const response = await runProbe(pType, tData);
    
    const endTime = Date.now();
    const duration = endTime - startTime;

    try {
      const parsedResponse = JSON.parse(response);
      if (parsedResponse.error) {
         setStats(prev => ({ ...prev, responseTime: duration, active: prev.active - 1 }));
      } else {
         setStats(prev => ({ ...prev, success: prev.success + 1, responseTime: duration, active: prev.active - 1 }));
      }
    } catch(e) {
      setStats(prev => ({ ...prev, success: prev.success + 1, responseTime: duration, active: prev.active - 1 }));
    }
    
    const resultHeader = `//---- PROBE RESULT FOR: [${pType}] -> ${tData} ----//\n\n`;
    setResults(prev => `${prev}${resultHeader}${response}\n\n`);
    setIsLoading(false);
  }, []);

  const handleQuickAction = (type: ProbeType) => {
    if (type === ProbeType.NONE) { // Corresponds to Clear
      setProbeType(ProbeType.NONE);
      setTargetData('');
      setResults('');
      setError('');
      setSheetTargets([]);
    } else {
      setProbeType(type);
    }
  };
  
  const handleRunAllProbes = async () => {
    if (sheetTargets.length === 0) return;
    isBatchRunningRef.current = true;
    setResults('//---- INITIATING BATCH PROBE ----//\n\n');
    for (const item of sheetTargets) {
      // Set current target in UI for user feedback
      setProbeType(item.type);
      setTargetData(item.target);
      await handleLaunchProbe(item.type, item.target);
      // Add a small delay between probes
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    setResults(prev => `${prev}//---- BATCH PROBE COMPLETE ----//\n`);
    isBatchRunningRef.current = false;
  };

  const probeTypes = [
    { value: ProbeType.MOBILE, label: 'Mobile Number' },
    { value: ProbeType.AADHAAR, label: 'Aadhaar ID' },
    { value: ProbeType.EMAIL, label: 'Email Address' },
    { value: ProbeType.VEHICLE, label: 'Vehicle Plate' },
    { value: ProbeType.TEST, label: 'Test Connection' },
  ];

  return (
    <div className="min-h-screen bg-transparent text-gray-200 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <header className="bg-gray-900/50 backdrop-blur-sm border-2 neon-orange-box rounded-xl p-4 sm:p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-pink-500 neon-cyan-text">
                &gt;_ HACK MASTER
              </h1>
              <p className="text-cyan-400 text-sm sm:text-base">ULTIMATE OSINT PLATFORM - [SYSTEM ONLINE]</p>
            </div>
             <div className="flex items-center space-x-2 text-sm bg-green-500/80 border border-green-400 rounded-full px-3 py-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              <span>CONNECTED</span>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Total Requests" value={stats.total} />
            <StatCard label="Success" value={stats.success} />
            <StatCard label="Active Conns" value={stats.active} />
            <StatCard label="Response Time" value={stats.responseTime} unit="ms" />
          </div>
        </header>

        {/* Main Content */}
        <main className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Panel */}
          <div className="bg-gray-900/50 backdrop-blur-sm border-2 neon-orange-box rounded-xl p-4 sm:p-6 space-y-6 self-start">
            {/* Launch Probe */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-cyan-400 neon-cyan-text">LAUNCH PROBE</h2>
              <div>
                <label className="text-sm text-cyan-300 block mb-1">PROBE TYPE:</label>
                <select 
                  value={probeType}
                  onChange={(e) => setProbeType(e.target.value as ProbeType)}
                  className="w-full bg-gray-800/70 border border-cyan-500/50 rounded-md px-3 py-2 focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition"
                >
                  <option value={ProbeType.NONE} disabled>SELECT TYPE...</option>
                  {probeTypes.map(pt => <option key={pt.value} value={pt.value}>{pt.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-cyan-300 block mb-1">TARGET:</label>
                <input 
                  type="text" 
                  value={targetData}
                  onChange={(e) => setTargetData(e.target.value)}
                  placeholder="ENTER TARGET DATA..."
                  className="w-full bg-gray-800/70 border border-cyan-500/50 rounded-md px-3 py-2 focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition"
                />
              </div>
              {error && <p className="text-red-400 text-sm">{error}</p>}
              <button 
                onClick={() => handleLaunchProbe(probeType, targetData)}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-pink-500 to-orange-500 text-white font-bold py-3 px-4 rounded-lg neon-pink-box hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isLoading && !isBatchRunningRef.current ? (
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.428a1 1 0 00.475-.328l7.94-12.599a1 1 0 00-.282-1.415l-4.5-3.214zM9 8a1 1 0 112 0 1 1 0 01-2 0z" /></svg>
                )}
                <span>{isLoading ? 'PROBING...' : 'LAUNCH PROBE'}</span>
              </button>
            </div>
            
             <GoogleSheetImporter onTargetsLoaded={setSheetTargets} />

            {/* Quick Actions */}
            <div className="space-y-4">
               <h2 className="text-xl font-bold text-cyan-400 neon-cyan-text">QUICK ACTIONS:</h2>
               <div className="grid grid-cols-2 gap-4">
                 <ActionButton icon={<MobileIcon />} label="MOBILE" onClick={() => handleQuickAction(ProbeType.MOBILE)} />
                 <ActionButton icon={<AadhaarIcon />} label="AADHAAR" onClick={() => handleQuickAction(ProbeType.AADHAAR)} />
                 <ActionButton icon={<EmailIcon />} label="EMAIL" onClick={() => handleQuickAction(ProbeType.EMAIL)} />
                 <ActionButton icon={<VehicleIcon />} label="VEHICLE" onClick={() => handleQuickAction(ProbeType.VEHICLE)} />
                 <ActionButton icon={<TestIcon />} label="TEST" onClick={() => handleQuickAction(ProbeType.TEST)} />
                 <ActionButton icon={<ClearIcon />} label="CLEAR" onClick={() => handleQuickAction(ProbeType.NONE)} />
               </div>
            </div>
            
            {sheetTargets.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-cyan-400 neon-cyan-text">LOADED TARGETS: ({sheetTargets.length})</h2>
                    <div className="max-h-48 overflow-y-auto bg-black/30 p-2 rounded-md border border-cyan-500/30">
                        <ul className="space-y-1">
                            {sheetTargets.map((item, index) => (
                                <li key={index} 
                                    onClick={() => { setTargetData(item.target); setProbeType(item.type); }}
                                    className="text-sm p-2 rounded cursor-pointer bg-gray-800/50 hover:bg-cyan-500/20 transition-colors flex justify-between">
                                    <span className="truncate">{item.target}</span>
                                    <span className="text-cyan-400 uppercase text-xs ml-2 flex-shrink-0">{item.type}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <button 
                        onClick={handleRunAllProbes}
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-bold py-3 px-4 rounded-lg neon-cyan-box-lite hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                    >
                         {isLoading && isBatchRunningRef.current ? (
                           <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                         ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                          </svg>
                         )}
                        <span>{isLoading && isBatchRunningRef.current ? 'BATCH RUNNING...' : 'RUN ALL PROBES'}</span>
                    </button>
                </div>
            )}
          </div>

          {/* Right Panel */}
          <div className="bg-gray-900/50 backdrop-blur-sm border-2 neon-orange-box rounded-xl p-4 sm:p-6 flex items-center justify-center min-h-[400px] lg:min-h-0">
            {isLoading && (
              <div className="text-center text-cyan-400">
                <svg className="animate-spin h-10 w-10 text-cyan-400 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <p className="mt-4 text-lg">ANALYZING TARGET: {targetData}</p>
                <p className="text-sm text-gray-400">Please wait while the system gathers intelligence.</p>
              </div>
            )}
            {!isLoading && !results && (
              <div className="text-center text-cyan-300">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <h3 className="mt-4 text-xl font-bold text-cyan-400 neon-cyan-text">READY FOR INVESTIGATION</h3>
                <p className="mt-2 text-sm max-w-xs mx-auto">Select probe type and enter target data to initiate scan.</p>
              </div>
            )}
            {!isLoading && results && (
              <div className="w-full h-full flex flex-col">
                <h2 className="text-xl font-bold text-cyan-400 neon-cyan-text mb-2 flex-shrink-0">RESULTS</h2>
                <pre className="w-full flex-grow bg-black/50 p-4 rounded-md overflow-auto text-sm text-green-300 border border-green-500/30 whitespace-pre-wrap break-words min-h-0">
                  <code>{results}</code>
                </pre>
              </div>
            )}
          </div>
        </main>

      </div>
    </div>
  );
};

export default App;
