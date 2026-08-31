import React, { useEffect } from 'react';
import { Quest, SimulationMetrics, ExperimentId } from '../types/chemistry';
import { CHEMISTRY_QUESTS } from '../services/chemistryEngine';
import { soundEngine } from '../services/soundEngine';
import { triggerConfetti } from '../utils/confetti';
import { Trophy, CheckCircle2, Award, ArrowRight, X, Sparkles, HelpCircle } from 'lucide-react';

interface QuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: SimulationMetrics;
  currentExperimentId: ExperimentId;
  completedQuestIds: string[];
  onSelectExperimentForQuest: (expId: ExperimentId) => void;
}

export const QuestModal: React.FC<QuestModalProps> = ({
  isOpen,
  onClose,
  metrics,
  currentExperimentId,
  completedQuestIds,
  onSelectExperimentForQuest,
}) => {
  useEffect(() => {
    // Check if any quest was newly satisfied and trigger confetti
    CHEMISTRY_QUESTS.forEach((q) => {
      if (
        !completedQuestIds.includes(q.id) &&
        q.checkCompletion(metrics, currentExperimentId)
      ) {
        soundEngine.playVictoryFanfare();
        triggerConfetti();
      }
    });
  }, [metrics, currentExperimentId, completedQuestIds]);

  if (!isOpen) return null;

  const totalPoints = completedQuestIds.reduce((sum, id) => {
    const q = CHEMISTRY_QUESTS.find((item) => item.id === id);
    return sum + (q ? q.points : 0);
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                화학 연금술 퀘스트 (Chemical Alchemy Quests)
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                  {totalPoints} EXP
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                변수를 정밀하게 통제하고 최적의 반응 조건을 탐색하여 화학자 칭호를 획득하세요.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quests List */}
        <div className="flex flex-col gap-3">
          {CHEMISTRY_QUESTS.map((quest: Quest) => {
            const isCompleted = completedQuestIds.includes(quest.id);
            const isCurrentActiveExp = quest.experimentId === currentExperimentId;

            return (
              <div
                key={quest.id}
                className={`p-4 rounded-xl border transition-all ${
                  isCompleted
                    ? 'bg-emerald-950/30 border-emerald-500/50 shadow-sm'
                    : isCurrentActiveExp
                    ? 'bg-slate-800/80 border-cyan-500/50 ring-1 ring-cyan-500/30'
                    : 'bg-slate-950/60 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl mt-0.5">{quest.badge.split(' ')[0]}</div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-100 text-sm">{quest.title}</h4>
                        <span className="text-[11px] font-mono px-2 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                          +{quest.points} pt
                        </span>
                        {isCompleted && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.2 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 완료됨
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{quest.description}</p>
                      <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mt-1">
                        <Award className="w-3.5 h-3.5" />
                        목표: {quest.targetObjective}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 bg-slate-900/80 p-1.5 rounded-lg mt-1 border border-slate-800">
                        <HelpCircle className="w-3 h-3 text-amber-400 flex-shrink-0" />
                        <span>힌트: {quest.hint}</span>
                      </div>
                    </div>
                  </div>

                  {!isCompleted && !isCurrentActiveExp && (
                    <button
                      onClick={() => {
                        onSelectExperimentForQuest(quest.experimentId);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1 flex-shrink-0 shadow-md shadow-cyan-600/30 transition-all"
                    >
                      실험 바로가기
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            퀘스트 달성 시 즉시 햅틱 피드백과 축하 사운드가 재생됩니다.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};
