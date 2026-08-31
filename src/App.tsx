import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ExperimentId, SimulationMetrics } from './types/chemistry';
import { EXPERIMENT_DEFINITIONS, CHEMISTRY_QUESTS } from './services/chemistryEngine';
import { soundEngine } from './services/soundEngine';
import { Navbar } from './components/Navbar';
import { MacroView } from './components/MacroView';
import { MicroView } from './components/MicroView';
import { VariableControls } from './components/VariableControls';
import { EnergyDiagram } from './components/EnergyDiagram';
import { ConcentrationChart } from './components/ConcentrationChart';
import { PeriodicSandbox } from './components/PeriodicSandbox';
import { QuestModal } from './components/QuestModal';
import { ArLabViewer } from './components/ArLabViewer';
import { TheoryGuide } from './components/TheoryGuide';
import {
  Sparkles,
  Layers,
  Thermometer,
  Flame,
  Droplet,
  ChevronRight,
  Info,
} from 'lucide-react';

export default function App() {
  const [currentExpId, setCurrentExpId] = useState<ExperimentId>('neutralization');
  const [isMuted, setIsMuted] = useState(false);
  const [isQuestOpen, setIsQuestOpen] = useState(false);
  const [isArOpen, setIsArOpen] = useState(false);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [completedQuestIds, setCompletedQuestIds] = useState<string[]>([]);
  const [sandboxReagents, setSandboxReagents] = useState<string[]>(['H_plus', 'OH_minus']);

  const activeExp = EXPERIMENT_DEFINITIONS[currentExpId];

  // Primary Simulation State Metrics
  const [metrics, setMetrics] = useState<SimulationMetrics>({
    temperature: activeExp.initialTemperature,
    concentration: activeExp.initialConcentration,
    pressure: activeExp.initialPressure,
    catalystActive: false,
    stirrerSpeed: 0,
    reactionProgress: 0,
    reactionRate: 0,
    totalCollisions: 0,
    effectiveCollisions: 0,
    currentPh: 1.0, // Starting strong acid pH for neutralization
    volumeMl: 100,
    precipitateMassG: 0,
    gasVolumeMl: 0,
    dropsAdded: 0,
    maxDrops: 20,
    isCompleted: false,
    timeElapsedSeconds: 0,
  });

  // Reset experiment metrics when switching experiments
  const handleSelectExperiment = useCallback((expId: ExperimentId) => {
    setCurrentExpId(expId);
    const def = EXPERIMENT_DEFINITIONS[expId];
    setMetrics({
      temperature: def.initialTemperature,
      concentration: def.initialConcentration,
      pressure: def.initialPressure,
      catalystActive: false,
      stirrerSpeed: 0,
      reactionProgress: 0,
      reactionRate: 0,
      totalCollisions: 0,
      effectiveCollisions: 0,
      currentPh: expId === 'neutralization' ? 1.0 : 7.0,
      volumeMl: 100,
      precipitateMassG: 0,
      gasVolumeMl: 0,
      dropsAdded: 0,
      maxDrops: 20,
      isCompleted: false,
      timeElapsedSeconds: 0,
    });
  }, []);

  const handleResetCurrent = () => {
    handleSelectExperiment(currentExpId);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  // Dropper action for Acid-Base Titration
  const handleAddDrop = useCallback(() => {
    setMetrics((prev) => {
      const nextDrops = prev.dropsAdded + 1;
      // In 10 drops, we reach neutralization pH 7.00
      let newPh = 1.0 + (nextDrops / 10) * 6.0;
      if (nextDrops > 10) {
        newPh = 7.0 + ((nextDrops - 10) / 10) * 6.0;
      }
      newPh = Math.min(13.5, Math.max(1.0, newPh));

      // Neutralization peak temperature (exothermic ΔH)
      let tempDelta = (nextDrops <= 10 ? nextDrops : 20 - nextDrops) * 0.6;
      let newTemp = activeExp.initialTemperature + tempDelta;

      const progress = Math.min(1.0, nextDrops / 10);

      // Check neutralization milestone haptic
      if (nextDrops === 10) {
        soundEngine.playVictoryFanfare();
      }

      return {
        ...prev,
        dropsAdded: nextDrops,
        currentPh: newPh,
        temperature: newTemp,
        volumeMl: prev.volumeMl + 0.1,
        reactionProgress: progress,
      };
    });
  }, [activeExp.initialTemperature]);

  // Handle magnetic stirrer toggle
  const handleToggleStirrer = () => {
    setMetrics((prev) => ({
      ...prev,
      stirrerSpeed: prev.stirrerSpeed > 0 ? 0 : 75,
    }));
    soundEngine.triggerHaptic(30);
  };

  // Particle reaction callback from Micro View
  const handleParticleReacted = useCallback(() => {
    setMetrics((prev) => {
      const newProgress = Math.min(1.0, prev.reactionProgress + 0.04);
      const newGas = prev.gasVolumeMl + 2.5;
      const newPrecipitate = prev.precipitateMassG + 0.3;
      return {
        ...prev,
        reactionProgress: newProgress,
        gasVolumeMl: newGas,
        precipitateMassG: newPrecipitate,
        effectiveCollisions: prev.effectiveCollisions + 1,
      };
    });
  }, []);

  // Main Kinetics Simulation Loop
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMetrics((prev) => {
        if (currentExpId === 'neutralization') {
          // Neutralization progress is tied to dropper action
          return {
            ...prev,
            timeElapsedSeconds: prev.timeElapsedSeconds + 0.2,
          };
        }

        const ea = prev.catalystActive
          ? activeExp.activationEnergyCatalyst
          : activeExp.activationEnergyStandard;

        const tempK = prev.temperature + 273.15;
        // Arrhenius reaction rate: k = A * exp(-Ea / RT)
        const R = 8.314;
        const arrheniusFactor = Math.exp((-ea * 800) / (R * tempK));
        const stirFactor = 1 + (prev.stirrerSpeed / 100) * 0.5;
        const rate = arrheniusFactor * prev.concentration * stirFactor * (currentExpId === 'combustion' ? 2.5 : 1.2);

        // Progress advance
        let nextProg = Math.min(1.0, prev.reactionProgress + rate * 0.015);
        if (prev.reactionProgress >= 1.0) {
          nextProg = 1.0;
        }

        // Thermal effect: Exothermic reaction warms up solution
        let nextTemp = prev.temperature;
        if (nextProg > prev.reactionProgress && nextProg < 1.0) {
          if (activeExp.deltaH < 0) {
            nextTemp += Math.abs(activeExp.deltaH) * 0.0008 * (prev.catalystActive ? 2 : 1);
          }
        }

        // Gas volume produced
        let nextGas = prev.gasVolumeMl;
        if (activeExp.macroDescription.hasBubbles) {
          nextGas = Math.min(50, nextProg * 48);
        }

        return {
          ...prev,
          reactionProgress: nextProg,
          reactionRate: rate,
          temperature: nextTemp,
          gasVolumeMl: nextGas,
          timeElapsedSeconds: prev.timeElapsedSeconds + 0.2,
        };
      });
    }, 200);

    timerRef.current = interval;
    return () => clearInterval(interval);
  }, [activeExp, currentExpId]);

  // Check quests completion automatically
  useEffect(() => {
    CHEMISTRY_QUESTS.forEach((q) => {
      if (!completedQuestIds.includes(q.id) && q.checkCompletion(metrics, currentExpId)) {
        setCompletedQuestIds((prev) => [...prev, q.id]);
      }
    });
  }, [metrics, currentExpId, completedQuestIds]);

  // Sandbox Add/Clear handlers
  const handleAddSandboxReagent = (speciesId: string) => {
    setSandboxReagents((prev) => [...prev, speciesId]);
  };

  const handleClearSandbox = () => {
    setSandboxReagents([]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        currentExperimentId={currentExpId}
        onSelectExperiment={handleSelectExperiment}
        onOpenQuests={() => setIsQuestOpen(true)}
        onOpenAR={() => setIsArOpen(true)}
        onOpenTheory={() => setIsTheoryOpen(true)}
        completedQuestCount={completedQuestIds.length}
      />

      {/* Main Workspace Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        {/* Experiment Banner & Chemical Formula Display */}
        <section id="experiment-info-banner" className="bg-slate-900/90 rounded-3xl border border-slate-800/80 p-5 shadow-2xl backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                {activeExp.category}
              </span>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                {activeExp.name}
              </h2>
            </div>
            <div className="text-sm font-mono font-bold text-cyan-300 bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-800/90 inline-block">
              {activeExp.equation}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{activeExp.theorySummary.keyConcept}</p>
          </div>

          {/* Quick Real-Time Reaction Telemetry Stats */}
          <div className="flex items-center gap-3 bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">반응 온도</span>
              <span className="text-base font-bold text-amber-400 font-mono flex items-center gap-1">
                <Thermometer className="w-4 h-4" />
                {metrics.temperature.toFixed(1)}°C
              </span>
            </div>
            <div className="w-px h-8 bg-slate-800"></div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">몰농도</span>
              <span className="text-base font-bold text-cyan-400 font-mono">
                {metrics.concentration.toFixed(1)} M
              </span>
            </div>
            <div className="w-px h-8 bg-slate-800"></div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">반응 진행률</span>
              <span className="text-base font-bold text-emerald-400 font-mono">
                {(metrics.reactionProgress * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </section>

        {/* 1. Dual-View Core: Macro View (Left) & Micro View (Right) */}
        <section id="dual-view-grid" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Macro Beaker View */}
          <MacroView
            experiment={activeExp}
            metrics={metrics}
            onAddDrop={handleAddDrop}
            onToggleStirrer={handleToggleStirrer}
          />

          {/* Right: Micro Atomic/Molecular View */}
          <MicroView
            experiment={activeExp}
            metrics={metrics}
            onParticleReacted={handleParticleReacted}
          />
        </section>

        {/* 2. Real-Time Variable Controls Panel */}
        <section id="variable-controls-section">
          <VariableControls
            experiment={activeExp}
            metrics={metrics}
            onUpdateMetrics={(updater) => {
              if (typeof updater === 'function') {
                setMetrics(updater);
              } else {
                setMetrics((prev) => ({ ...prev, ...updater }));
              }
            }}
            onReset={handleResetCurrent}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
          />
        </section>

        {/* 3. Real-Time Analytics Graphs: Potential Energy Diagram & Concentration Kinetics */}
        <section id="analytics-graphs-section" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <EnergyDiagram experiment={activeExp} metrics={metrics} />
          <ConcentrationChart
            metrics={metrics}
            reactantLabel={activeExp.reactants[0]?.name || '반응물 [A]'}
            productLabel={activeExp.products[0]?.name || '생성물 [B]'}
          />
        </section>

        {/* 4. Chemical Sandbox Mode Panel (If in Sandbox mode) */}
        {currentExpId === 'custom_sandbox' && (
          <section id="periodic-sandbox-section">
            <PeriodicSandbox
              onAddReagentToReactor={handleAddSandboxReagent}
              beakerReagents={sandboxReagents}
              onClearBeaker={handleClearSandbox}
            />
          </section>
        )}

        {/* 5. Educational Theory Summary Card */}
        <section id="theory-summary-card" className="bg-slate-900/90 rounded-2xl border border-slate-800/80 p-5 shadow-xl backdrop-blur-md flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-400" />
              학습자 체득 가이드 (Micro-Macro Cross Insight)
            </h3>
            <button
              onClick={() => setIsTheoryOpen(true)}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              상세 이론서 열기 <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="font-bold text-cyan-300 block mb-1">🔬 미시적 원리 (Microscopic Mechanism)</span>
              <p className="text-slate-400 leading-relaxed">{activeExp.theorySummary.microExplanation}</p>
            </div>
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="font-bold text-amber-300 block mb-1">🧪 거시적 현상 (Macroscopic Phenomenon)</span>
              <p className="text-slate-400 leading-relaxed">{activeExp.theorySummary.macroExplanation}</p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-slate-950 border-t border-slate-900 py-6 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ChemLab DualView © 2026 — 차세대 인터랙티브 가상 화학 실습 교육 플랫폼</span>
          <span className="text-slate-600">Web Audio API · Haptic Feedback · Kinetic Particle Engine</span>
        </div>
      </footer>

      {/* Modals */}
      <QuestModal
        isOpen={isQuestOpen}
        onClose={() => setIsQuestOpen(false)}
        metrics={metrics}
        currentExperimentId={currentExpId}
        completedQuestIds={completedQuestIds}
        onSelectExperimentForQuest={handleSelectExperiment}
      />

      <ArLabViewer
        isOpen={isArOpen}
        onClose={() => setIsArOpen(false)}
        experiment={activeExp}
        metrics={metrics}
      />

      <TheoryGuide
        isOpen={isTheoryOpen}
        onClose={() => setIsTheoryOpen(false)}
      />
    </div>
  );
}
