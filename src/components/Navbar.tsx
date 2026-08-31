import React from 'react';
import { ExperimentId } from '../types/chemistry';
import { EXPERIMENT_DEFINITIONS } from '../services/chemistryEngine';
import {
  FlaskConical,
  Trophy,
  Camera,
  BookOpen,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  currentExperimentId: ExperimentId;
  onSelectExperiment: (id: ExperimentId) => void;
  onOpenQuests: () => void;
  onOpenAR: () => void;
  onOpenTheory: () => void;
  completedQuestCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentExperimentId,
  onSelectExperiment,
  onOpenQuests,
  onOpenAR,
  onOpenTheory,
  completedQuestCount,
}) => {
  const experimentsList = Object.values(EXPERIMENT_DEFINITIONS);

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20 ring-1 ring-white/20">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5 font-sans">
                ChemLab <span className="text-cyan-400">DualView</span>
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                가상 화학 실습실
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              미시적 분자 세계 ↔ 거시적 비커 현상 실시간 다감각 시뮬레이션
            </p>
          </div>
        </div>

        {/* Experiment Selector Dropdown / Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {experimentsList.map((exp) => {
            const isActive = currentExperimentId === exp.id;
            return (
              <button
                key={exp.id}
                id={`exp-select-${exp.id}`}
                onClick={() => onSelectExperiment(exp.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-600/30'
                    : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-800 hover:border-slate-700'
                }`}
              >
                {exp.id === 'custom_sandbox' && <Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                {exp.name.split(' (')[0]}
              </button>
            );
          })}
        </div>

        {/* Action Modals Triggers: Quests, AR, Theory */}
        <div className="flex items-center gap-2">
          <button
            id="open-quests-btn"
            onClick={onOpenQuests}
            className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>퀘스트</span>
            {completedQuestCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] flex items-center justify-center">
                {completedQuestCount}
              </span>
            )}
          </button>

          <button
            id="open-ar-btn"
            onClick={onOpenAR}
            className="px-3 py-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Camera className="w-4 h-4 text-indigo-400" />
            <span>AR 모드</span>
          </button>

          <button
            id="open-theory-btn"
            onClick={onOpenTheory}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <BookOpen className="w-4 h-4 text-slate-300" />
            <span className="hidden sm:inline">이론서</span>
          </button>
        </div>
      </div>
    </header>
  );
};
