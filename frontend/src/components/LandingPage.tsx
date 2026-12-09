import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Activity, Cpu, ShieldAlert, Zap, ArrowRight, Terminal, Layers, Users } from 'lucide-react';

interface LandingPageProps {
  onEnterConsole: () => void;
  darkMode: boolean;
  key?: string;
}

export default function LandingPage({ onEnterConsole, darkMode }: LandingPageProps) {
  // main card tilt
  const [rX1, setRX1] = useState(0); const [rY1, setRY1] = useState(0);
  const [rX2, setRX2] = useState(0); const [rY2, setRY2] = useState(0);
  const [rX3, setRX3] = useState(0); const [rY3, setRY3] = useState(0);
  const [rX4, setRX4] = useState(0); const [rY4, setRY4] = useState(0);

  // about card tilt
  const [hX1, setHX1] = useState(0); const [hY1, setHY1] = useState(0);
  const [hX2, setHX2] = useState(0); const [hY2, setHY2] = useState(0);
  const [hX3, setHX3] = useState(0); const [hY3, setHY3] = useState(0);
  const [hX4, setHX4] = useState(0); const [hY4, setHY4] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleTilt = (
    e: React.MouseEvent<HTMLDivElement>, 
    setX: React.Dispatch<React.SetStateAction<number>>, 
    setY: React.Dispatch<React.SetStateAction<number>>
  ) => {
    const card = e.currentTarget;
    const box = card.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5; 
    const y = (e.clientY - box.top) / box.height - 0.5;
    setX(-y * 45); 
    setY(x * 45);
  };

  const resetTilt = (
    setX: React.Dispatch<React.SetStateAction<number>>, 
    setY: React.Dispatch<React.SetStateAction<number>>
  ) => {
    setX(0);
    setY(0);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full min-h-screen py-6" 
      style={{ perspective: "1200px" }}
    >
      {/* background video */}
      <div className="fixed inset-0 w-full h-full z-0 pointer-events-none overflow-hidden opacity-30">
        <video
          ref={videoRef} 
          src="/background-video.mp4" 
          autoPlay 
          loop 
          muted 
          playsInline 
          className="w-full h-full object-cover" 
        />
        <div className={`absolute inset-0 ${darkMode ? 'bg-black/60' : 'bg-white/60'}`} />
      </div>

      <div className="relative z-10">
        {/* hero section */}
        <section className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 relative">
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider mb-6 ${darkMode ? 'border-[#a855f7]/30 bg-[#a855f7]/10 text-[#a855f7]' : 'border-red-200 bg-red-50 text-red-600'}`}
          >
            <Zap className="w-3.5 h-3.5" /> Predictive Maintenance Capsule
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className={`text-4xl md:text-6xl font-black tracking-tight max-w-4xl leading-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}
          >
            Diagnose Machine Failures Before They Happen
          </motion.h1>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-10">
            <button onClick={onEnterConsole} className="group px-8 py-4 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold rounded-xl text-sm transition-all flex items-center gap-2 shadow-md transform hover:-translate-y-0.5 cursor-pointer">
              Open Analysis Console <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        </section>

        {/* feature cards */}
        <section className="py-12 px-6 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* blue card */}
          <motion.div 
            initial={{ x: -150, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: "spring", stiffness: 50, damping: 12 }}
            onMouseMove={(e) => handleTilt(e, setRX1, setRY1)} onMouseLeave={() => resetTilt(setRX1, setRY1)}
            animate={{ rotateX: rX1, rotateY: rY1 }}
            style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
            className={`border p-8 rounded-3xl backdrop-blur-md shadow-md cursor-pointer min-h-[220px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 hover:border-[#6366f1]' : 'bg-white border-slate-200 hover:border-blue-400'}`}
          >
            <div style={{ transform: "translateZ(60px)" }}>
              <div className={`p-3 rounded-xl w-fit mb-4 ${darkMode ? 'bg-[#6366f1]/10 text-[#6366f1]' : 'bg-blue-50 text-[#6366f1]'}`}><Activity className="w-7 h-7" /></div>
              <h3 className="text-xl font-bold mb-3">01 / Real-Time Prediction</h3>
              <p className={`text-sm leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Process temperature, speed, and torque logs to calculate machine failure risk with high precision.</p>
            </div>
          </motion.div>

          {/* red card */}
          <motion.div 
            initial={{ x: 150, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: "spring", stiffness: 50, damping: 12 }}
            onMouseMove={(e) => handleTilt(e, setRX2, setRY2)} onMouseLeave={() => resetTilt(setRX2, setRY2)}
            animate={{ rotateX: rX2, rotateY: rY2 }}
            style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
            className={`border p-8 rounded-3xl backdrop-blur-md shadow-md cursor-pointer min-h-[220px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 hover:border-[#a855f7]' : 'bg-white border-slate-200 hover:border-red-400'}`}
          >
            <div style={{ transform: "translateZ(60px)" }}>
              <div className={`p-3 rounded-xl w-fit mb-4 ${darkMode ? 'bg-[#a855f7]/10 text-[#a855f7]' : 'bg-red-50 text-[#a855f7]'}`}><ShieldAlert className="w-7 h-7" /></div>
              <h3 className="text-xl font-bold mb-3">02 / Autonomous Agent Orchestra</h3>
              <p className={`text-sm leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Analyst and Maintenance Expert agents instantly generate actionable maintenance plans for detected faults.</p>
            </div>
          </motion.div>

          {/* yellow card */}
          <motion.div 
            initial={{ x: -150, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: "spring", stiffness: 50, damping: 12 }}
            onMouseMove={(e) => handleTilt(e, setRX3, setRY3)} onMouseLeave={() => resetTilt(setRX3, setRY3)}
            animate={{ rotateX: rX3, rotateY: rY3 }}
            style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
            className={`border p-8 rounded-3xl backdrop-blur-md shadow-md cursor-pointer min-h-[220px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 hover:border-[#818cf8]' : 'bg-white border-slate-200 hover:border-yellow-400'}`}
          >
            <div style={{ transform: "translateZ(60px)" }}>
              <div className={`p-3 rounded-xl w-fit mb-4 ${darkMode ? 'bg-[#818cf8]/10 text-[#818cf8]' : 'bg-yellow-50 text-[#818cf8]'}`}><Layers className="w-7 h-7" /></div>
              <h3 className="text-xl font-bold mb-3">03 / Root Cause Analysis</h3>
              <p className={`text-sm leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Isolate fault signal sources using SHAP explainability to prevent critical hardware breakdowns.</p>
            </div>
          </motion.div>

          {/* green card */}
          <motion.div 
            initial={{ x: 150, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: "spring", stiffness: 50, damping: 12 }}
            onMouseMove={(e) => handleTilt(e, setRX4, setRY4)} onMouseLeave={() => resetTilt(setRX4, setRY4)}
            animate={{ rotateX: rX4, rotateY: rY4 }}
            style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
            className={`border p-8 rounded-3xl backdrop-blur-md shadow-md cursor-pointer min-h-[220px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 hover:border-[#8b5cf6]' : 'bg-white border-slate-200 hover:border-green-400'}`}
          >
            <div style={{ transform: "translateZ(60px)" }}>
              <div className={`p-3 rounded-xl w-fit mb-4 ${darkMode ? 'bg-[#8b5cf6]/10 text-[#8b5cf6]' : 'bg-green-50 text-[#8b5cf6]'}`}><Cpu className="w-7 h-7" /></div>
              <h3 className="text-xl font-bold mb-3">04 / IIoT Telemetry Integration</h3>
              <p className={`text-sm leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Ingest industrial sensor streams and factory log datasets seamlessly into the diagnostic pipeline.</p>
            </div>
          </motion.div>
        </section>

        {/* project details */}
        <section id="about" className="py-16 px-6 max-w-5xl mx-auto space-y-8 overflow-hidden">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl font-bold tracking-wide">PROJECT DETAILS</h2>
            <div className="w-12 h-1 bg-[#6366f1] mx-auto mt-2 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* card 1 blue */}
            <motion.div 
              initial={{ x: -150, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", stiffness: 50, damping: 12 }}
              onMouseMove={(e) => handleTilt(e, setHX1, setHY1)} onMouseLeave={() => resetTilt(setHX1, setHY1)}
              animate={{ rotateX: hX1, rotateY: hY1 }} style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
              className={`p-8 rounded-3xl border shadow-sm cursor-pointer min-h-[160px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 text-slate-300 hover:border-[#6366f1]' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-400'}`}
            >
              <div className="font-bold flex items-center gap-2 mb-2 text-base text-[#6366f1]"><Terminal className="w-5 h-5" /> Industrial Need</div>
              <p className="text-sm leading-relaxed font-medium">Unplanned downtime in modern manufacturing facilities causes severe operational disruptions and financial losses.</p>
            </motion.div>

            {/* card 2 red */}
            <motion.div 
              initial={{ x: 150, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", stiffness: 50, damping: 12 }}
              onMouseMove={(e) => handleTilt(e, setHX2, setHY2)} onMouseLeave={() => resetTilt(setHX2, setHY2)}
              animate={{ rotateX: hX2, rotateY: hY2 }} style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
              className={`p-8 rounded-3xl border shadow-sm cursor-pointer min-h-[160px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 text-slate-300 hover:border-[#a855f7]' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-red-400'}`}
            >
              <div className="font-bold flex items-center gap-2 mb-2 text-base text-[#a855f7]"><Layers className="w-5 h-5" /> Strategic Vision</div>
              <p className="text-sm leading-relaxed font-medium">This platform continuously analyzes IIoT telemetry streams to detect anomaly risks before actual equipment failure occurs.</p>
            </motion.div>

            {/* card 3 yellow */}
            <motion.div 
              initial={{ x: -150, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", stiffness: 50, damping: 12 }}
              onMouseMove={(e) => handleTilt(e, setHX3, setHY3)} onMouseLeave={() => resetTilt(setHX3, setHY3)}
              animate={{ rotateX: hX3, rotateY: hY3 }} style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
              className={`p-8 rounded-3xl border shadow-sm cursor-pointer min-h-[160px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 text-slate-300 hover:border-[#818cf8]' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-yellow-400'}`}
            >
              <div className="font-bold flex items-center gap-2 mb-2 text-base text-[#818cf8]"><Cpu className="w-5 h-5" /> Hybrid AI Architecture</div>
              <p className="text-sm leading-relaxed font-medium">Our system combines gradient-boosted predictive models with SHAP explainability and autonomous multi-agent orchestration.</p>
            </motion.div>

            {/* card 4 green */}
            <motion.div 
              initial={{ x: 150, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", stiffness: 50, damping: 12 }}
              onMouseMove={(e) => handleTilt(e, setHX4, setHY4)} onMouseLeave={() => resetTilt(setHX4, setHY4)}
              animate={{ rotateX: hX4, rotateY: hY4 }} style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
              className={`p-8 rounded-3xl border shadow-sm cursor-pointer min-h-[160px] flex flex-col justify-center ${darkMode ? 'bg-[#28292e] border-slate-700 text-slate-300 hover:border-[#8b5cf6]' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-green-400'}`}
            >
              <div className="font-bold flex items-center gap-2 mb-2 text-base text-[#8b5cf6]"><Users className="w-5 h-5" /> Local LLM Privacy</div>
              <p className="text-sm leading-relaxed font-medium">Mathematical SHAP outputs are interpreted by locally hosted Ollama LLM agents into clear, actionable English directives.</p>
            </motion.div>
          </div>

          
        </section>
      </div>
    </motion.div>
  );
}