import React, { useState } from 'react';
import { PERIODIC_ELEMENTS, MOLECULE_CATALOG } from '../services/chemistryEngine';
import { MoleculeSpecies } from '../types/chemistry';
import { soundEngine } from '../services/soundEngine';
import { Plus, Beaker, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

interface PeriodicSandboxProps {
  onAddReagentToReactor: (speciesId: string) => void;
  beakerReagents: string[];
  onClearBeaker: () => void;
}

export const PeriodicSandbox: React.FC<PeriodicSandboxProps> = ({
  onAddReagentToReactor,
  beakerReagents,
  onClearBeaker,
}) => {
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [reactionLog, setReactionLog] = useState<string[]>([]);

  const handleAdd = (speciesId: string) => {
    onAddReagentToReactor(speciesId);
    soundEngine.playBondClick();

    const species = MOLECULE_CATALOG[speciesId];
    if (species) {
      setReactionLog((prev) => [
        `[투입] ${species.name} (${species.formula}) 반응기에 추가됨`,
        ...prev.slice(0, 5),
      ]);
    }
  };

  // Inspect combinations in the beaker
  const checkBeakerReactivity = () => {
    const hasH = beakerReagents.includes('H_plus');
    const hasOH = beakerReagents.includes('OH_minus');
    const hasAg = beakerReagents.includes('Ag_plus');
    const hasCl = beakerReagents.includes('Cl_minus');
    const hasMg = beakerReagents.includes('Mg_solid');
    const hasH2O2 = beakerReagents.includes('H2O2');
    const hasMnO2 = beakerReagents.includes('MnO2_catalyst');

    if (hasH && hasOH) {
      return {
        matched: true,
        type: '중화 반응',
        desc: 'H⁺와 OH⁻가 만나 중화되어 H₂O 물 분자를 생성하고 중화열을 방출합니다!',
      };
    }
    if (hasAg && hasCl) {
      return {
        matched: true,
        type: '침전 반응',
        desc: 'Ag⁺와 Cl⁻가 결합하여 흰색 AgCl(s) 앙금을 형성하고 침강합니다!',
      };
    }
    if (hasMg && hasH) {
      return {
        matched: true,
        type: '산화·환원 기체 발생',
        desc: 'Mg 금속이 산화되며 H⁺를 환원시켜 수소 기체(H₂↑) 기포를 격렬하게 발생시킵니다!',
      };
    }
    if (hasH2O2 && hasMnO2) {
      return {
        matched: true,
        type: '촉매 산소 분해',
        desc: 'MnO₂ 촉매가 H₂O₂의 활성화 에너지를 낮춰 폭발적인 O₂ 기포를 분출시킵니다!',
      };
    }
    return {
      matched: false,
      type: '안정 혼합물 / 대기 상태',
      desc: '반응물 간 유효 충돌 및 반응성 조건을 충족하는 시약을 추가해 보세요.',
    };
  };

  const status = checkBeakerReactivity();

  return (
    <div id="periodic-sandbox-container" className="bg-slate-900/90 rounded-2xl border border-slate-800/80 p-5 shadow-2xl backdrop-blur-md flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h3 className="font-bold text-slate-100 text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            화학 반응 가상 조향실 (Periodic Sandbox)
          </h3>
          <p className="text-xs text-slate-400">
            주기율표 원소와 시약 분자를 드래그 & 클릭하여 반응기에 투입하고 실시간 결합을 실험하세요.
          </p>
        </div>

        <button
          id="clear-sandbox-reactor-btn"
          onClick={onClearBeaker}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
        >
          반응기 비우기
        </button>
      </div>

      {/* Grid: Left Periodic Elements, Right Reagent Rack & Reaction Chamber Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Periodic Elements & Molecule Reagent Rack */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <span>주요 원소 선택 (Periodic Elements)</span>
          </div>

          {/* Periodic Elements Cards */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {PERIODIC_ELEMENTS.map((el) => (
              <button
                key={el.symbol}
                id={`periodic-element-${el.symbol}`}
                onClick={() => setSelectedElement(el.symbol)}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition-all ${
                  selectedElement === el.symbol
                    ? 'bg-cyan-500/20 border-cyan-400 shadow-md scale-105'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-800/60'
                }`}
              >
                <span className="text-[10px] text-slate-400 font-mono">{el.atomicNumber}</span>
                <span className="text-lg font-extrabold text-white" style={{ color: el.color }}>
                  {el.symbol}
                </span>
                <span className="text-[11px] text-slate-300 font-medium">{el.name}</span>
                <span className="text-[9px] text-slate-400 font-mono mt-0.5">{el.commonIon || '원자'}</span>
              </button>
            ))}
          </div>

          {/* Quick Dispense Reagent Rack */}
          <div className="mt-2">
            <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <span>조향용 시약 랙 (클릭 시 반응기 즉시 투입)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.values(MOLECULE_CATALOG).map((spec: MoleculeSpecies) => (
                <button
                  key={spec.id}
                  id={`dispense-${spec.id}`}
                  onClick={() => handleAdd(spec.id)}
                  className="p-2 bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 rounded-xl flex items-center justify-between text-left group transition-all"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-sm"
                      style={{ backgroundColor: spec.color }}
                    >
                      {spec.formula}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300">
                        {spec.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{spec.formula}</div>
                    </div>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Current Reactor State & Reactivity Diagnostics */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <Beaker className="w-4 h-4 text-cyan-400" />
            <h4 className="font-bold text-slate-200 text-xs">반응기 투입 시약 현황</h4>
          </div>

          {/* Current In-Beaker Tokens */}
          <div className="flex flex-wrap gap-1.5 min-h-[60px] p-2 bg-slate-900/60 rounded-lg border border-slate-800">
            {beakerReagents.length === 0 ? (
              <span className="text-xs text-slate-500 flex items-center justify-center w-full">
                현재 반응기가 비어 있습니다.
              </span>
            ) : (
              beakerReagents.map((id, idx) => {
                const spec = MOLECULE_CATALOG[id];
                return (
                  <span
                    key={`${id}-${idx}`}
                    className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-200"
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: spec?.color || '#fff' }}></span>
                    {spec?.formula || id}
                  </span>
                );
              })
            )}
          </div>

          {/* Reactivity Diagnostic Card */}
          <div
            className={`p-3 rounded-xl border flex flex-col gap-1.5 ${
              status.matched
                ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold text-xs">
              {status.matched ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-slate-500" />
              )}
              {status.type}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{status.desc}</p>
          </div>

          {/* Reaction Activity Logs */}
          <div className="flex-1 flex flex-col gap-1">
            <span className="text-[10px] font-semibold text-slate-400">실시간 조향 로그</span>
            <div className="flex-1 bg-slate-900/90 rounded-lg p-2 font-mono text-[10px] text-slate-400 flex flex-col gap-1 overflow-y-auto max-h-[140px] border border-slate-800">
              {reactionLog.length === 0 ? (
                <span className="text-slate-600">시약을 투입하면 로그가 기록됩니다.</span>
              ) : (
                reactionLog.map((log, i) => <div key={i}>{log}</div>)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
