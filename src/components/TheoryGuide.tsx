import React from 'react';
import { BookOpen, Zap, Layers, Sparkles, Flame, CheckCircle, X } from 'lucide-react';

interface TheoryGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TheoryGuide: React.FC<TheoryGuideProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">
                화학 반응 체득 이론서 (Chemical Kinetics & Theory)
              </h2>
              <p className="text-xs text-slate-400">
                미시적 분자 충돌 메커니즘과 거시적 열역학 법칙의 실시간 상관관계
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

        {/* Core Concepts */}
        <div className="flex flex-col gap-4 text-xs text-slate-300">
          {/* Concept 1: Collision Theory */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-cyan-300">
              <Zap className="w-4 h-4 text-amber-400" />
              1. 충돌 이론과 유효 충돌 (Collision Theory)
            </div>
            <p className="leading-relaxed">
              화학 반응이 일어나기 위해서는 단순히 분자들이 만나는 것만으로는 부족하며, 다음 두 가지 조건을 동시에 만족하는{' '}
              <strong className="text-white">유효 충돌(Effective Collision)</strong>이 발생해야 합니다:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div className="font-semibold text-slate-200 flex items-center gap-1 mb-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> 충분한 운동 에너지
                </div>
                <p className="text-slate-400 text-[11px]">
                  충돌 시의 운동 에너지가 반응에 필요한 최소한의 에너지인 <span className="text-amber-300">활성화 에너지($E_a$)</span> 이상이어야 합니다.
                </p>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div className="font-semibold text-slate-200 flex items-center gap-1 mb-1">
                  <CheckCircle className="w-3.5 h-3.5 text-cyan-400" /> 적절한 충돌 배향
                </div>
                <p className="text-slate-400 text-[11px]">
                  결합이 끊어지고 새로 형성될 원자들 사이가 정확한 기하학적 각도로 충돌해야 전이 상태를 형성할 수 있습니다.
                </p>
              </div>
            </div>
          </div>

          {/* Concept 2: Arrhenius Equation */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-300">
              <Flame className="w-4 h-4 text-rose-400" />
              2. 아레니우스 반응 속도식 (Arrhenius Equation)
            </div>
            <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 font-mono text-center text-sm text-cyan-300">
              k = A · e^(-Ea / RT)
            </div>
            <p className="leading-relaxed">
              온도($T$)가 상승하면 분자들의 평균 운동 속도가 증가할 뿐만 아니라, 활성화 에너지($E_a$) 장벽을 넘을 수 있는{' '}
              <strong className="text-white">고에너지 분자의 분율이 지수 함수적으로 급증</strong>하여 반응 속도($k$)가 폭발적으로 빨라집니다.
            </p>
          </div>

          {/* Concept 3: Catalyst */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-300">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              3. 촉매의 역할 (Catalysis Mechanism)
            </div>
            <p className="leading-relaxed">
              정촉매는 반응 엔탈피($\Delta H$)나 반응 전후의 물질 상태를 변화시키지 않으면서, 활성화 에너지가 더 낮은{' '}
              <strong className="text-emerald-300">새로운 대체 반응 경로</strong>를 제공합니다.
            </p>
            <ul className="list-disc list-inside text-[11px] text-slate-400 flex flex-col gap-1 pl-1">
              <li>반응 속도 증가 (상온에서도 급격한 반응 발생)</li>
              <li>반응열($\Delta H$)은 변하지 않음</li>
              <li>화학 평형의 위치(평형 상수)는 변하지 않고 평형 도달 시간만 단축</li>
            </ul>
          </div>

          {/* Concept 4: Le Chatelier */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-indigo-300">
              <Layers className="w-4 h-4 text-indigo-400" />
              4. 르샤틀리에의 평형 이동 원리 (Le Chatelier's Principle)
            </div>
            <p className="leading-relaxed">
              평형 상태에 있는 화학계에 농도, 압력, 온도 등의 외부 변화를 주면, 계는{' '}
              <strong className="text-white">그 변화를 감소시키는 방향으로 스스로 평형을 이동</strong>시킵니다.
            </p>
            <div className="text-[11px] font-mono bg-slate-900 p-2 rounded text-slate-300 border border-slate-800">
              N₂(g) + 3H₂(g) ⇌ 2NH₃(g) + 92.4 kJ
              <br />
              <span className="text-indigo-300">압력 증가: 기체 몰수 감소 방향 (우역 4몰 ➔ 2몰)으로 이동하여 수율 증가</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-lg shadow-cyan-600/30 transition-all"
          >
            학습 완료 및 실습실 복귀
          </button>
        </div>
      </div>
    </div>
  );
};
