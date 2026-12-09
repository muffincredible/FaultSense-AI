import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import Papa from 'papaparse';
import { Activity, Upload, CheckCircle, FileText, ShieldAlert, AlertTriangle, Sparkles, Gauge } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import MachineSimulator from './MachineSimulator';

declare const Plotly: any;

const mockChartData = [
  { name: 'Log #102', temp: 300.1, torque: 42.5, speed: 1480 },
  { name: 'Log #103', temp: 301.5, torque: 44.0, speed: 1510 },
  { name: 'Log #104', temp: 302.2, torque: 41.2, speed: 1495 },
  { name: 'Log #105', temp: 304.8, torque: 56.6, speed: 1580 }, 
  { name: 'Log #106', temp: 305.0, torque: 58.1, speed: 1610 }, 
  { name: 'Log #107', temp: 301.2, torque: 40.5, speed: 1500 },
];

interface FormDataState {
  airTemp: number;
  processTemp: number;
  rotSpeed: number;
  torque: number;
  toolWear: number;
}

interface DashboardProps {
  darkMode: boolean;
  formData: FormDataState;
  setFormData: React.Dispatch<React.SetStateAction<FormDataState>>;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handlePredict: (e: React.FormEvent<HTMLFormElement>) => void;
  mockResult: {
    failureRisk: string;
    rootCause: string;
    status: string;
    analystReport: string;
    actionPlan: string[];
  } | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  uploadedFile: string | null;
  setUploadedFile: (file: string | null) => void;
  loading: boolean;
}

export default function Dashboard({ 
  darkMode, 
  formData, 
  setFormData,
  handleChange, 
  handlePredict, 
  mockResult, 
  activeTab, 
  setActiveTab, 
  uploadedFile, 
  setUploadedFile,
  loading
}: DashboardProps) {
  // Başlangıç verisiyle başlatıyoruz ki yeni noktalar geldiğinde grafik kayarak devam etsin
  const [timeArray, setTimeArray] = useState<string[]>(() => mockChartData.map((d) => d.name));
  const [tempArray, setTempArray] = useState<number[]>(() => mockChartData.map((d) => d.temp));
  const [torqueArray, setTorqueArray] = useState<number[]>(() => mockChartData.map((d) => d.torque));

  const chartRef = useRef<HTMLDivElement>(null);
  const isChartInitializedRef = useRef<boolean>(false);

  const handleStreamTick = useCallback((sample: { label: string; temp: number; torque: number }) => {
    setTimeArray((prev) => [...prev.slice(-13), sample.label]);
    setTempArray((prev) => [...prev.slice(-13), sample.temp]);
    setTorqueArray((prev) => [...prev.slice(-13), sample.torque]);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file.name);
      
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const rows = results.data as any[];
          const times = rows.map((_, index) => `Log #${index + 1}`);
          const temps = rows.map(row => parseFloat(row.air_temperature || row.airTemp || row['Air temperature [K]'] || row.sicaklik || row.AirTemp || 0));
          const torques = rows.map(row => parseFloat(row.torque || row['Torque [Nm]'] || row.tork || row.Torque || 0));

          setTimeArray(times);
          setTempArray(temps);
          setTorqueArray(torques);
        }
      });
    }
  };

  // 1. Grafiği ilk kez veya tema (darkMode) değiştiğinde oluştur
  useEffect(() => {
    if (!chartRef.current || typeof Plotly === 'undefined') return;

    const initialData = [
      {
        x: timeArray,
        y: tempArray,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Temperature (K)',
        line: { color: '#a855f7', width: 2.5, shape: 'spline', smoothing: 0.85 },
        marker: { color: '#a855f7', size: 6 },
      },
      {
        x: timeArray,
        y: torqueArray,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Torque (Nm)',
        line: { color: '#818cf8', width: 2.5, shape: 'spline', smoothing: 0.85 },
        marker: { color: '#818cf8', size: 5 },
        yaxis: 'y2',
      },
    ];

    const layout = {
      autosize: true,
      paper_bgcolor: 'transparent',
      plot_bgcolor: 'transparent',
      margin: { t: 20, r: 45, l: 45, b: 40 },
      showlegend: true,
      legend: { orientation: 'h', y: -0.25 },
      font: { color: darkMode ? '#94a3b8' : '#334155', size: 10 },
      xaxis: {
        gridcolor: darkMode ? '#334155' : '#e2e8f0',
        zeroline: false,
        autorange: true,
      },
      yaxis: {
        title: 'Temperature (K)',
        gridcolor: darkMode ? '#334155' : '#e2e8f0',
        zeroline: false,
        autorange: true,
      },
      yaxis2: {
        title: 'Torque (Nm)',
        overlaying: 'y',
        side: 'right',
        gridcolor: 'transparent',
        zeroline: false,
        autorange: true,
      },
    };

    const config = { responsive: true, displayModeBar: false };

    Plotly.newPlot(chartRef.current, initialData, layout, config).then(() => {
      isChartInitializedRef.current = true;
    });

    return () => {
      isChartInitializedRef.current = false;
      if (chartRef.current && typeof Plotly !== 'undefined') {
        try {
          Plotly.purge(chartRef.current);
        } catch (e) {
          console.error(e);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [darkMode]);

  // 2. Yeni veri geldiğinde grafiği silmeden AKICI (motion) animasyonla güncelle
  useEffect(() => {
    if (!chartRef.current || typeof Plotly === 'undefined' || !isChartInitializedRef.current) return;

    const minTemp = Math.min(...tempArray);
    const maxTemp = Math.max(...tempArray);
    const tempPad = Math.max((maxTemp - minTemp) * 0.25, 0.8);

    const minTorque = Math.min(...torqueArray);
    const maxTorque = Math.max(...torqueArray);
    const torquePad = Math.max((maxTorque - minTorque) * 0.25, 3.0);

    Plotly.animate(
      chartRef.current,
      {
        data: [
          { x: timeArray, y: tempArray },
          { x: timeArray, y: torqueArray },
        ],
        layout: {
          'xaxis.range': [-0.3, Math.max(timeArray.length - 0.7, 1)],
          'yaxis.range': [minTemp - tempPad, maxTemp + tempPad],
          'yaxis2.range': [Math.max(0, minTorque - torquePad), maxTorque + torquePad],
        },
      },
      {
        transition: {
          duration: 650,
          easing: 'cubic-in-out',
        },
        frame: {
          duration: 650,
          redraw: false,
        },
      }
    );
  }, [timeArray, tempArray, torqueArray]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10 w-full"
    >
      {/* sol panel */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        <div className={`border p-1.5 rounded-xl flex gap-2 shadow-sm ${darkMode ? 'bg-[#28292e] border-slate-700' : 'bg-slate-200/60 border-slate-300'}`}>
          <button onClick={() => setActiveTab('single')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold uppercase transition-all duration-300 cursor-pointer ${activeTab === 'single' ? 'bg-[#6366f1] text-white shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'}`}>Single Telemetry</button>
          <button onClick={() => setActiveTab('bulk')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold uppercase transition-all duration-300 cursor-pointer ${activeTab === 'bulk' ? 'bg-[#8b5cf6] text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>Batch CSV Analysis</button>
        </div>

        {/* Canlı Hardware / Digital Twin Simülatörü */}
        {activeTab === 'single' && (
          <MachineSimulator
            darkMode={darkMode}
            formData={formData}
            onApplyPreset={(newData) => setFormData(newData)}
            onStreamTick={handleStreamTick}
          />
        )}

        {activeTab === 'single' ? (
          <div className={`border rounded-2xl p-6 shadow-sm transition-all duration-500 ${darkMode ? 'bg-[#28292e] border-slate-700 focus-within:border-[#6366f1]/50' : 'bg-white border-slate-200 focus-within:border-indigo-400'}`}>
            <h2 className="text-md font-bold mb-5 flex items-center gap-2.5 text-[#6366f1] pb-3 border-b border-slate-200 dark:border-slate-800"><Activity className="w-5 h-5" /> Real-Time Parameter Input</h2>
            <form onSubmit={handlePredict} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Air Temperature (K)</label>
                  <input type="number" step="0.1" name="airTemp" value={formData.airTemp} onChange={handleChange} className={`w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all font-mono ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-[#6366f1]' : 'bg-slate-100 border-slate-300 text-slate-900 focus:border-indigo-500'}`} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Process Temperature (K)</label>
                  <input type="number" step="0.1" name="processTemp" value={formData.processTemp} onChange={handleChange} className={`w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all font-mono ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-[#6366f1]' : 'bg-slate-100 border-slate-300 text-slate-900 focus:border-indigo-500'}`} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Speed (RPM)</label>
                  <input type="number" name="rotSpeed" value={formData.rotSpeed} onChange={handleChange} className={`w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all font-mono ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-[#6366f1]' : 'bg-slate-100 border-slate-300 text-slate-900 focus:border-indigo-500'}`} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Torque (Nm)</label>
                  <input type="number" step="0.1" name="torque" value={formData.torque} onChange={handleChange} className={`w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all font-mono ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-[#6366f1]' : 'bg-slate-100 border-slate-300 text-slate-900 focus:border-indigo-500'}`} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Wear (min)</label>
                  <input type="number" name="toolWear" value={formData.toolWear} onChange={handleChange} className={`w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all font-mono ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-[#6366f1]' : 'bg-slate-100 border-slate-300 text-slate-900 focus:border-indigo-500'}`} />
                </div>
              </div>
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-[#6366f1] hover:bg-[#4f46e5] disabled:bg-indigo-400 disabled:cursor-not-allowed text-white text-sm font-bold py-3.5 rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Agents Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> 
                    <span>Calculate Failure Risk</span>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className={`border rounded-2xl p-6 shadow-sm transition-all duration-500 ${darkMode ? 'bg-[#28292e] border-slate-700 hover:border-violet-500/30' : 'bg-white border-slate-200 hover:border-violet-300'}`}>
            <h2 className="text-md font-bold mb-5 flex items-center gap-2.5 text-[#8b5cf6] pb-3 border-b border-slate-200 dark:border-slate-800"><Upload className="w-5 h-5" /> Industrial Batch Analysis</h2>
            <div className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 relative group/upload ${darkMode ? 'border-slate-700 bg-slate-900/30 hover:border-[#8b5cf6]/40' : 'border-slate-300 bg-slate-50 hover:border-violet-400'}`}>
              <input type="file" accept=".csv" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <Upload className="w-10 h-10 text-slate-400 group-hover/upload:text-[#8b5cf6] mx-auto mb-3 transition-transform" />
              <p className="text-sm font-semibold">Drag & drop or select factory log file (.csv)</p>
            </div>
            {uploadedFile && (
              <div className="mt-4 flex items-center gap-3 bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-xl text-xs text-indigo-400"><CheckCircle className="w-5 h-5 flex-shrink-0" /> <span className="font-medium truncate">Uploaded File Schema Loaded: {uploadedFile}</span></div>
            )}
          </div>
        )}
      </div>

      {/* sağ panel */}
      <div className="lg:col-span-7 w-full block">
        <div className={`border rounded-2xl p-6 shadow-md w-full block transition-all duration-500 ${darkMode ? 'bg-[#28292e] border-slate-700' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3 mb-5">
            <h2 className="text-md font-bold flex items-center gap-2.5 text-[#8b5cf6] tracking-wide"><FileText className="w-5 h-5" /> Diagnostics & AI Output</h2>
          </div>

          <div className="w-full block space-y-6">
            {mockResult && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`border p-5 rounded-2xl flex items-center gap-4 ${darkMode ? 'bg-slate-900 border-rose-500/30' : 'bg-slate-50 border-slate-200'}`}>
                  <ShieldAlert className="w-10 h-10 text-rose-500" />
                  <div>
                    <div className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">Failure Risk Probability</div>
                    <div className="text-3xl font-bold text-rose-500 font-mono">{mockResult.failureRisk}</div>
                  </div>
                </div>
                <div className={`border p-5 rounded-2xl flex items-center gap-4 ${darkMode ? 'bg-slate-900 border-[#818cf8]/30' : 'bg-slate-50 border-slate-200'}`}>
                  <AlertTriangle className="w-10 h-10 text-[#818cf8]" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] text-[#818cf8] font-bold uppercase tracking-wider">Detected Root Cause</div>
                    <div className="text-sm font-bold text-[#818cf8] truncate mt-1">{mockResult.rootCause}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Grafik Alanı */}
            <div className={`border rounded-xl p-4 w-full block ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center gap-2 mb-4 text-xs font-bold tracking-widest uppercase text-[#6366f1]"><Gauge className="w-4 h-4" /> Live Sensor Trend Logs (Telemetry Analysis)</div>
              <div className="w-full min-h-[300px] block" ref={chartRef}></div>
            </div>

            {mockResult && (
              <div className={`space-y-4 border rounded-2xl p-5 block shadow-inner ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <div>
                  <h3 className="text-xs font-bold text-[#6366f1] uppercase tracking-widest mb-2 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#6366f1]"></span> Analyst Agent Report</h3>
                  <div className={`text-sm leading-relaxed border p-4 rounded-xl font-medium prose dark:prose-invert max-w-none ${darkMode ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                    <ReactMarkdown>{mockResult.analystReport}</ReactMarkdown>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[#8b5cf6] uppercase tracking-widest mb-2 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#8b5cf6]"></span> Maintenance Expert Action Plan</h3>
                  <div className={`border p-3 rounded-xl space-y-2 ${darkMode ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                    {mockResult.actionPlan.map((step, idx) => (
                      <div key={idx} className="text-sm flex gap-2 items-start font-medium">
                        <span className="text-[#8b5cf6] font-bold font-mono">{idx + 1}.</span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="text-center p-4 border border-dashed rounded-xl border-slate-300 dark:border-slate-700 text-slate-400 select-none">
              <p className="text-sm font-bold tracking-wide">Telemetry Analysis Pipeline Ready</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 font-medium">Adjust the Edge Digital Twin simulator or enter live parameters on the left panel to trigger risk assessment.</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}