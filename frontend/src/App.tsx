import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Sun, Moon } from 'lucide-react';

import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import MouseParticles from './components/MouseParticles';

interface MockResultType {
  failureRisk: string;
  rootCause: string;
  status: string;
  analystReport: string;
  actionPlan: string[];
}

export default function App() {
  const [formData, setFormData] = useState({ airTemp: 300.0, processTemp: 310.0, rotSpeed: 1500, torque: 40.0, toolWear: 0 });
  const [mockResult, setMockResult] = useState<MockResultType | null>(null);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('single');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [currentView, setCurrentView] = useState<string>('landing');
  const [loading, setLoading] = useState<boolean>(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: parseFloat(e.target.value) || 0 });
  };

  const handlePredict = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
  
    const requestPayload = {
      type: "M", 
      air_temperature: formData.airTemp,
      process_temperature: formData.processTemp,
      rotational_speed: Math.round(formData.rotSpeed) || 0,
      torque: formData.torque,
      tool_wear: Math.round(formData.toolWear) || 0
    };

    try {
      const response = await fetch('http://127.0.0.1:8000/api/v1/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload)
      });

      if (!response.ok) {
        throw new Error('Backend API error occurred!');
      }

      const data = await response.json();

      const steps = data.recommendation 
        ? [
            data.recommendation,
            "Inspect load distribution across sensor lines.",
            "Log this event in the predictive maintenance registry."
          ]
        : [
            "Continue monitoring sensor log stability via the telemetry pipeline.",
            "Review device torque thresholds to ensure operational consistency."
          ];

      setMockResult({
        failureRisk: `${Math.round(data.failure_probability * 100)}%`,
        rootCause: data.failure_type,
        status: data.machine_failure ? "Critical" : "Stable",
        analystReport: data.agent_analysis_report || "System analysis completed. Machine operating within normal thresholds.",
        actionPlan: steps
      });

    } catch (error) {
      console.error("API Integration Error:", error);
      setMockResult({
        failureRisk: "85% (Local Mock)",
        rootCause: "Overstrain / Overload Failure (OSF)",
        status: "Critical",
        analystReport: "Device torque and rotational speed readings are exceeding critical thresholds. (Note: Verify backend connection or CORS configuration)",
        actionPlan: [
          "Check motor supply voltage and load balance.",
          "Engage torque-limiting valves to prevent mechanical overstrain."
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen font-sans p-6 relative overflow-hidden transition-colors duration-300 ${darkMode ? 'bg-[#1c1d21] text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* mouse particle trail */}
      <MouseParticles darkMode={darkMode} />

      {/* top header bar */}
      <header className={`relative p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 mb-8 shadow-md backdrop-blur-md border z-50 ${darkMode ? 'bg-[#28292e]/80 border-slate-700' : 'bg-white/80 border-slate-200'}`}>
        <div className="flex items-center gap-4 cursor-pointer" onClick={() => setCurrentView('landing')}>
          <div className={`p-2 border rounded-xl shadow-inner flex items-center justify-center ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
            <img src="/logo.png" alt="FaultSense Logo" className="w-10 h-10 object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1
                className={`text-2xl font-bold tracking-wide ${
                  darkMode ? "text-indigo-400" : "text-blue-600"
                }`}
              >
                FaultSense
              </h1>

              <span className="text-[10px] bg-indigo-500/10 border border-indigo-300 text-indigo-500 font-bold px-2 py-0.5 rounded uppercase tracking-widest">
                AI
              </span>
            </div>
            <p className={`text-xs font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Root Cause Analysis & Predictive Maintenance Platform</p>
          </div>
        </div>

        {/* navigation menu */}
        <nav className="flex items-center gap-6 text-xs font-bold uppercase tracking-wider">
          <button onClick={() => setCurrentView('landing')} className={`transition-all py-1 duration-300 cursor-pointer ${currentView === 'landing' ? 'text-[#6366f1] border-b-2 border-[#6366f1] scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>Home</button>
          <button onClick={() => setCurrentView('dashboard')} className={`transition-all py-1 duration-300 cursor-pointer ${currentView === 'dashboard' ? 'text-[#8b5cf6] border-b-2 border-[#8b5cf6] scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>Console / Dashboard</button>
          <button 
            onClick={() => {
              setCurrentView('landing');
              setTimeout(() => {
                document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }} 
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            About
          </button>
        </nav>

        {/* right controls */}
        <div className="flex items-center gap-4 relative z-50">
          <button onClick={() => setDarkMode(!darkMode)} className={`p-2.5 rounded-xl border transition-all cursor-pointer ${darkMode ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'}`}>
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider shadow-inner ${darkMode ? 'bg-slate-900 border-slate-700 text-[#8b5cf6]' : 'bg-slate-100 border-slate-200 text-green-600'}`}>
            <span className="w-2 h-2 rounded-full bg-[#8b5cf6] animate-ping" />
            <span>System Active</span>
          </div>
        </div>
      </header>

      {/* page transitions */}
      <AnimatePresence mode="wait">
        {currentView === 'landing' ? (
          <LandingPage key="landing" onEnterConsole={() => setCurrentView('dashboard')} darkMode={darkMode} />
        ) : (
          <Dashboard 
            darkMode={darkMode}
            formData={formData}
            setFormData={setFormData}
            handleChange={handleChange}
            handlePredict={handlePredict}
            mockResult={mockResult}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            uploadedFile={uploadedFile}
            setUploadedFile={setUploadedFile}
            loading={loading}
          />
        )}
      </AnimatePresence>
    </div>
  );
}