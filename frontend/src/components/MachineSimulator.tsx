import React, { useEffect, useRef, useState } from 'react';
import { Cpu, Radio, Flame, Gauge, Wrench, Zap } from 'lucide-react';

interface FormDataState {
  airTemp: number;
  processTemp: number;
  rotSpeed: number;
  torque: number;
  toolWear: number;
}

interface MachineSimulatorProps {
  darkMode: boolean;
  formData: FormDataState;
  onApplyPreset: (newData: FormDataState) => void;
  onStreamTick: (sample: { label: string; temp: number; torque: number }) => void;
}

export default function MachineSimulator({
  darkMode,
  formData,
  onApplyPreset,
  onStreamTick,
}: MachineSimulatorProps) {
  // Varsayılan olarak kapalı (false) gelir, kullanıcı açınca senaryo değişse bile açık kalır
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const tickCountRef = useRef<number>(108);
  const latestFormRef = useRef<FormDataState>(formData);

  // Her render'da en güncel form/senaryo değerlerini ref içinde tut
  useEffect(() => {
    latestFormRef.current = formData;
  }, [formData]);

  // Fiziksel durum hesaplamaları
  const tempDelta = formData.processTemp - formData.airTemp;
  const mechanicalPower = formData.torque * formData.rotSpeed * (Math.PI / 30);

  const isHeatWarning = tempDelta < 8.6 && formData.rotSpeed < 1380;
  const isWearWarning = formData.toolWear >= 200;
  const isPowerWarning = mechanicalPower < 3500 || mechanicalPower > 9000;
  const isCritical = isHeatWarning || isWearWarning || isPowerWarning || formData.torque > 58;

  // Rotor dönüş hızı
  const spinDuration =
    formData.rotSpeed <= 0
      ? '0s'
      : `${Math.max(0.18, Math.min(4, 2400 / Math.max(formData.rotSpeed, 300))).toFixed(2)}s`;

  // Termal çekirdek rengi
  const coreColor = isHeatWarning
    ? '#f43f5e'
    : formData.processTemp > 311.5
    ? '#f59e0b'
    : '#6366f1';

  // Takım aşınma oranı (0 - 250 dk arası)
  const wearRatio = Math.min(Math.max(formData.toolWear / 250, 0), 1);

  // Kesintisiz Canlı Edge Node sensör akışı
  useEffect(() => {
    if (!isStreaming) return;

    const interval = setInterval(() => {
      const curr = latestFormRef.current;
      const nextAir = Number((curr.airTemp + (Math.random() - 0.5) * 0.25).toFixed(1));
      const nextProc = Number((curr.processTemp + (Math.random() - 0.48) * 0.3).toFixed(1));
      const nextRpm = Math.max(800, Math.round(curr.rotSpeed + (Math.random() - 0.5) * 24));
      const nextTorque = Number(Math.max(10, curr.torque + (Math.random() - 0.48) * 1.4).toFixed(1));
      const nextWear = Math.min(250, curr.toolWear + 1);

      const updated: FormDataState = {
        airTemp: nextAir,
        processTemp: nextProc,
        rotSpeed: nextRpm,
        torque: nextTorque,
        toolWear: nextWear,
      };

      onApplyPreset(updated);
      tickCountRef.current += 1;
      onStreamTick({
        label: `Edge #${tickCountRef.current}`,
        temp: nextAir,
        torque: nextTorque,
      });
    }, 1200);

    return () => clearInterval(interval);
  }, [isStreaming, onApplyPreset, onStreamTick]);

  const presets: { label: string; badgeColor: string; data: FormDataState }[] = [
    {
      label: 'Nominal',
      badgeColor: 'hover:border-indigo-400 hover:text-indigo-400',
      data: { airTemp: 300.0, processTemp: 310.0, rotSpeed: 1500, torque: 40.0, toolWear: 25 },
    },
    {
      label: 'Heat Fault',
      badgeColor: 'hover:border-rose-400 hover:text-rose-400',
      data: { airTemp: 302.5, processTemp: 309.0, rotSpeed: 1300, torque: 62.0, toolWear: 210 },
    },
    {
      label: 'Tool Wear',
      badgeColor: 'hover:border-violet-400 hover:text-violet-400',
      data: { airTemp: 300.0, processTemp: 310.0, rotSpeed: 1420, torque: 58.0, toolWear: 235 },
    },
    {
      label: 'Power Surge',
      badgeColor: 'hover:border-amber-400 hover:text-amber-400',
      data: { airTemp: 300.5, processTemp: 310.5, rotSpeed: 1650, torque: 68.0, toolWear: 180 },
    },
  ];

  return (
    <div
      className={`border rounded-2xl p-5 shadow-sm transition-all duration-300 ${
        darkMode
          ? 'bg-[#28292e] border-slate-700'
          : 'bg-white border-slate-200'
      }`}
    >
      {/* Üst Başlık ve Edge Stream Anahtarı */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#818cf8]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#818cf8]">
            Edge Digital Twin // CNC-04
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsStreaming((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
            isStreaming
              ? 'bg-[#6366f1]/20 border-[#6366f1] text-[#818cf8] shadow-sm'
              : darkMode
              ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              : 'bg-slate-100 border-slate-300 text-slate-600 hover:text-slate-900'
          }`}
        >
          <Radio className={`w-3 h-3 ${isStreaming ? 'animate-pulse text-[#818cf8]' : ''}`} />
          <span>{isStreaming ? 'Live Stream ON' : 'Simulate Stream'}</span>
        </button>
      </div>

      {/* Canlı Makine Şeması + Telemetri Özeti */}
      <div
        className={`relative rounded-xl border p-4 mb-4 overflow-hidden flex items-center justify-between gap-4 transition-colors duration-500 ${
          isCritical
            ? darkMode
              ? 'bg-slate-950/90 border-rose-500/40'
              : 'bg-rose-50/40 border-rose-300'
            : darkMode
            ? 'bg-slate-900/90 border-slate-800'
            : 'bg-slate-50 border-slate-200'
        }`}
      >
        {/* Sol: Animasyonlu Endüstriyel Motor SVG */}
        <div className={`relative flex-shrink-0 ${isCritical ? 'animate-[bounce_0.25s_infinite]' : ''}`}>
          <svg width="132" height="96" viewBox="0 0 132 96" className="overflow-visible">
            {[16, 26, 36, 46, 56, 66].map((yPos, idx) => (
              <rect
                key={idx}
                x="10"
                y={yPos}
                width="16"
                height="4"
                rx="1.5"
                fill={isHeatWarning ? '#f43f5e' : '#475569'}
                opacity={isHeatWarning ? 0.9 : 0.65}
              />
            ))}

            <rect
              x="24"
              y="12"
              width="62"
              height="68"
              rx="10"
              fill={darkMode ? '#1e293b' : '#e2e8f0'}
              stroke={isCritical ? '#f43f5e' : '#6366f1'}
              strokeWidth="1.8"
            />

            <circle
              cx="55"
              cy="46"
              r="22"
              fill={coreColor}
              fillOpacity={darkMode ? 0.2 : 0.15}
              stroke={coreColor}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />

            <g
              style={{
                transformOrigin: '55px 46px',
                animation: formData.rotSpeed > 0 ? `spin ${spinDuration} linear infinite` : 'none',
              }}
            >
              <circle cx="55" cy="46" r="14" fill="none" stroke="#818cf8" strokeWidth="1.5" />
              <line x1="55" y1="30" x2="55" y2="62" stroke="#a5b4fc" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="39" y1="46" x2="71" y2="46" stroke="#a5b4fc" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="55" cy="46" r="4.5" fill="#6366f1" />
            </g>

            <rect x="86" y="39" width="20" height="14" rx="2" fill="#64748b" />

            <polygon
              points={`106,37 ${126 - wearRatio * 8},46 106,55`}
              fill={isWearWarning ? '#f43f5e' : wearRatio > 0.5 ? '#f59e0b' : '#8b5cf6'}
            />

            <rect x="30" y="80" width="50" height="6" rx="2" fill="#475569" />
          </svg>
        </div>

        {/* Sağ: Anlık Fiziksel Metrikler */}
        <div className="flex-1 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#818cf8]" /> Thermal ΔT
            </span>
            <span className={`font-mono font-bold ${isHeatWarning ? 'text-rose-400' : 'text-slate-200'}`}>
              {tempDelta.toFixed(1)} K
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#8b5cf6]" /> Mech. Power
            </span>
            <span className={`font-mono font-bold ${isPowerWarning ? 'text-rose-400' : 'text-slate-200'}`}>
              {Math.round(mechanicalPower)} W
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5 text-slate-400" /> Tool Health
            </span>
            <span className={`font-mono font-bold ${isWearWarning ? 'text-rose-400' : 'text-emerald-400'}`}>
              {Math.max(0, Math.round(100 - wearRatio * 100))}%
            </span>
          </div>

          <div className="pt-1 border-t border-slate-700/60 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Edge State</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                isCritical
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
              }`}
            >
              {isCritical ? 'Anomaly Threshold' : 'Nominal'}
            </span>
          </div>
        </div>
      </div>

      {/* Tek Tıkla Senaryo Butonları (Artık isStreaming durumunu bozmaz) */}
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
          <Gauge className="w-3 h-3 text-[#6366f1]" /> Quick Hardware Fault Scenarios
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                onApplyPreset(preset.data);
                tickCountRef.current += 1;
                onStreamTick({
                  label: `Preset #${tickCountRef.current}`,
                  temp: preset.data.airTemp,
                  torque: preset.data.torque,
                });
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer truncate ${
                darkMode
                  ? `bg-slate-900 border-slate-700 text-slate-300 ${preset.badgeColor}`
                  : `bg-slate-50 border-slate-300 text-slate-700 ${preset.badgeColor}`
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}