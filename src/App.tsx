import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { Droplets, Activity, Thermometer, MapPin, Play, Square, FileText, LayoutDashboard } from 'lucide-react';
import Map from './components/Map';
import Chart from './components/Chart';
import Docs from './components/Docs';
import { SensorData } from './types';

// Connect to the same host for WebSockets
const socket = io(window.location.origin);

export default function App() {
  const [currentData, setCurrentData] = useState<SensorData | null>(null);
  const [history, setHistory] = useState<SensorData[]>([]);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'docs'>('dashboard');
  const demoIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    socket.on('sensor-data', (data: SensorData) => {
      setCurrentData(data);
      setHistory(prev => {
        const newHistory = [...prev, data];
        // Keep last 20 readings for the chart
        if (newHistory.length > 20) return newHistory.slice(newHistory.length - 20);
        return newHistory;
      });
    });

    return () => {
      socket.off('sensor-data');
    };
  }, []);

  const toggleDemoMode = () => {
    if (isDemoMode) {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      setIsDemoMode(false);
    } else {
      setIsDemoMode(true);
      demoIntervalRef.current = setInterval(() => {
        // Generate random realistic values
        const mockData = {
          ph: +(6.0 + Math.random() * 3.0).toFixed(2), // 6.0 to 9.0
          turbidity: +(Math.random() * 60).toFixed(1), // 0 to 60 NTU
          tds: +(200 + Math.random() * 200).toFixed(0), // 200 to 400 ppm
          temperature: +(20 + Math.random() * 15).toFixed(1), // 20 to 35 C
          lat: 23.8103 + (Math.random() - 0.5) * 0.001, // Slight movement around college
          lng: 90.4125 + (Math.random() - 0.5) * 0.001,
          timestamp: new Date().toISOString(),
        };

        fetch('/api/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(mockData),
        }).catch(console.error);
      }, 3000); // Send every 3 seconds
    }
  };

  const getStatusColor = (color: string) => {
    switch (color) {
      case 'blue': return 'bg-blue-500 text-white';
      case 'green': return 'bg-green-500 text-white';
      case 'yellow': return 'bg-yellow-500 text-white';
      case 'orange': return 'bg-orange-500 text-white';
      case 'red': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="text-blue-600 h-8 w-8" />
            <h1 className="text-xl font-bold tracking-tight">Water Quality Monitor</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </button>
            <button
              onClick={() => setActiveTab('docs')}
              className={`flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'docs' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <FileText className="w-4 h-4" /> Documentation
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' ? (
          <div className="space-y-6">
            {/* Top Bar: Status & Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-sm text-gray-500 font-medium uppercase tracking-wider">System Status</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="relative flex h-3 w-3">
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${currentData ? 'bg-green-400' : 'bg-gray-400'}`}></span>
                      <span className={`relative inline-flex rounded-full h-3 w-3 ${currentData ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                    </span>
                    <span className="font-semibold">{currentData ? 'Receiving Data' : 'Waiting for Data...'}</span>
                  </div>
                </div>
                {currentData && (
                  <div className="ml-4 pl-4 border-l border-gray-200">
                    <p className="text-sm text-gray-500 font-medium uppercase tracking-wider">Pollution Level</p>
                    <div className={`mt-1 px-3 py-1 rounded-full text-sm font-bold inline-block ${getStatusColor(currentData.color)}`}>
                      {currentData.level} (Score: {currentData.score})
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right mr-2 hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">Demo Mode</p>
                  <p className="text-xs text-gray-500">Simulate ESP32 data</p>
                </div>
                <button
                  onClick={toggleDemoMode}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
                    isDemoMode 
                      ? 'bg-red-100 text-red-700 hover:bg-red-200 border border-red-200' 
                      : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'
                  }`}
                >
                  {isDemoMode ? <><Square className="w-4 h-4" /> Stop Demo</> : <><Play className="w-4 h-4" /> Start Demo</>}
                </button>
              </div>
            </div>

            {/* Sensor Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center gap-2 text-gray-500 mb-2">
                  <Activity className="w-5 h-5 text-purple-500" />
                  <h3 className="font-medium">pH Level</h3>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {currentData ? currentData.ph.toFixed(2) : '--'}
                </div>
                <p className="text-xs text-gray-500 mt-auto">Ideal: 6.5 - 8.5</p>
              </div>

              <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center gap-2 text-gray-500 mb-2">
                  <Droplets className="w-5 h-5 text-blue-500" />
                  <h3 className="font-medium">Turbidity</h3>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {currentData ? currentData.turbidity.toFixed(1) : '--'} <span className="text-lg font-normal text-gray-500">NTU</span>
                </div>
                <p className="text-xs text-gray-500 mt-auto">Ideal: &lt; 5 NTU</p>
              </div>

              <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center gap-2 text-gray-500 mb-2">
                  <Droplets className="w-5 h-5 text-teal-500" />
                  <h3 className="font-medium">TDS</h3>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {currentData ? currentData.tds.toFixed(0) : '--'} <span className="text-lg font-normal text-gray-500">ppm</span>
                </div>
                <p className="text-xs text-gray-500 mt-auto">Ideal: &lt; 300 ppm</p>
              </div>

              <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center gap-2 text-gray-500 mb-2">
                  <Thermometer className="w-5 h-5 text-red-500" />
                  <h3 className="font-medium">Temperature</h3>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {currentData ? currentData.temperature.toFixed(1) : '--'} <span className="text-lg font-normal text-gray-500">°C</span>
                </div>
                <p className="text-xs text-gray-500 mt-auto">Ideal: 20 - 30 °C</p>
              </div>
            </div>

            {/* Map and Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-gray-700 font-semibold px-1">
                  <MapPin className="w-5 h-5" />
                  <h2>Live Location Map</h2>
                </div>
                <Map data={currentData} />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-gray-700 font-semibold px-1">
                  <Activity className="w-5 h-5" />
                  <h2>Historical Trends</h2>
                </div>
                <Chart history={history} />
              </div>
            </div>
          </div>
        ) : (
          <Docs />
        )}
      </main>
    </div>
  );
}

