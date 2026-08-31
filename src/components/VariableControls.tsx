import React from 'react';
import { SimulationMetrics, ReactionDefinition } from '../types/chemistry';
import { soundEngine } from '../services/soundEngine';
import {
  Thermometer,
  Gauge,
  Layers,
  Sparkles,
  Volume2,
  VolumeX,
  Vibrate,
  RotateCcw,
  Flame,
  Zap,
} from 'lucide-react';

interface VariableControlsProps {
  experiment: ReactionDefinition;
  metrics: SimulationMetrics;
  onUpdateMetrics: (updater: Partial<SimulationMetrics> | ((prev: SimulationMetrics) => SimulationMetrics)) => void;
  onReset: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const VariableControls: React.FC<VariableControlsProps> = ({
  experiment,
  metrics,
  onUpdateMetrics,
  onReset,
  isMuted,
  onToggleMute,
}) => {
  const handleTempChange = (newTemp: number) => {
    onUpdateMetrics({ temperature: newTemp });
    soundEngine.triggerHaptic(15);
  };

  const handleConcentrationChange = (newConc: number) => {
    onUpdateMetrics({ concentration: newConc });
    soundEngine.triggerHaptic(15);
  };

  const handlePressureChange = (newPress: number) => {
    onUpdateMetrics({ pressure: newPress });
    soundEngine.triggerHaptic(15);
  };

  const handleToggleCatalyst = () => {
    const nextState = !metrics.catalystActive;
    onUpdateMetrics({ catalystActive: nextState });
    if (nextState) {
      soundEngine.playCatalystActivation();
    } else {
      soundEngine.triggerHaptic(20);
    }
  };

  return (
    <div id="variable-controls-panel" className="bg-slate-900/90 rounded-2xl border border-slate-800/80 p-4 shadow-xl backdrop-blur-md flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Zap className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-slate-100 text-sm">실시간 변수 조절 인터랙션</h3>
        </div>

        {/* Global Controls: Reset, Sound, Haptic */}
        <div className="flex items-center gap-1.5">
          <button
            id="toggle-audio-btn"
            onClick={onToggleMute}
            className={`p-1.5 rounded-lg border transition-colors ${
              isMuted
                ? 'bg-slate-800 text-slate-400 border-slate-700'
                : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
            }`}
            title={isMuted ? '음소거 해제' : '음소거'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            id="test-haptic-btn"
            onClick={() => soundEngine.triggerHaptic([60, 40, 80])}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="햅틱 진동 테스트"
          >
            <Vibrate className="w-4 h-4 text-rose-400" />
          </button>
          <button
            id="reset-experiment-btn"
            onClick={onReset}
            className="px-2.5 py-1 text-xs rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-medium flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            초기화
          </button>
        </div>
      </div>

      {/* Sliders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Temperature Control */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-amber-400" />
              반응 온도 (T)
            </span>
            <span className="font-mono font-bold text-amber-400 text-sm">
              {metrics.temperature.toFixed(0)}°C
              <span className="text-[10px] text-slate-400 font-normal ml-1">
                ({(metrics.temperature + 273.15).toFixed(0)}K)
              </span>
            </span>
          </div>
          <input
            id="temperature-slider"
            type="range"
            min={10}
            max={experiment.id === 'combustion' ? 800 : experiment.id === 'haber_bosch' ? 600 : 100}
            step={1}
            value={metrics.temperature}
            onChange={(e) => handleTempChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>저온 (느린 분자)</span>
            <span className="flex items-center gap-0.5 text-amber-400/80">
              <Flame className="w-2.5 h-2.5" />
              고온 (격렬한 충돌)
            </span>
          </div>
        </div>

        {/* 2. Reactant Concentration Control */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-400" />
              반응물 몰농도 (M)
            </span>
            <span className="font-mono font-bold text-cyan-400 text-sm">
              {metrics.concentration.toFixed(1)} M
            </span>
          </div>
          <input
            id="concentration-slider"
            type="range"
            min={0.2}
            max={4.0}
            step={0.1}
            value={metrics.concentration}
            onChange={(e) => handleConcentrationChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>0.2 M (희박)</span>
            <span>4.0 M (조밀·충돌↑)</span>
          </div>
        </div>

        {/* 3. Pressure / Volume Control */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-indigo-400" />
              용기 압력 (P)
            </span>
            <span className="font-mono font-bold text-indigo-400 text-sm">
              {metrics.pressure.toFixed(1)} atm
            </span>
          </div>
          <input
            id="pressure-slider"
            type="range"
            min={0.5}
            max={5.0}
            step={0.1}
            value={metrics.pressure}
            onChange={(e) => handlePressureChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>0.5 atm (감압)</span>
            <span>5.0 atm (가압 평형)</span>
          </div>
        </div>

        {/* 4. Catalyst Activation Toggle */}
        <div
          id="catalyst-toggle-container"
          onClick={handleToggleCatalyst}
          className={`border rounded-xl p-3 flex flex-col justify-between cursor-pointer transition-all ${
            metrics.catalystActive
              ? 'bg-emerald-950/40 border-emerald-500/80 shadow-md shadow-emerald-900/30'
              : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Sparkles className={`w-4 h-4 ${metrics.catalystActive ? 'text-emerald-400' : 'text-slate-400'}`} />
              정촉매 투입 모드
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                metrics.catalystActive
                  ? 'bg-emerald-500/30 text-emerald-300'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {metrics.catalystActive ? '투입 완료 (ON)' : '미투입 (OFF)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {metrics.catalystActive
              ? `⚡ $E_a$ 장벽 ${experiment.activationEnergyStandard}kJ → ${experiment.activationEnergyCatalyst}kJ로 급락!`
              : '촉매 클릭 시 활성화 에너지를 대폭 감소시킵니다.'}
          </p>
        </div>
      </div>
    </div>
  );
};
