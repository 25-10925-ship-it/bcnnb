import React, { useRef, useEffect } from 'react';
import { ReactionDefinition, SimulationMetrics } from '../types/chemistry';
import { Activity } from 'lucide-react';

interface EnergyDiagramProps {
  experiment: ReactionDefinition;
  metrics: SimulationMetrics;
}

export const EnergyDiagram: React.FC<EnergyDiagramProps> = ({ experiment, metrics }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Energy levels
    const reactantY = height * 0.55;
    const deltaH = experiment.deltaH; // e.g. -57.3 kJ
    const productY = reactantY - (deltaH / 890) * (height * 0.35); // Exothermic: lower Y on screen means higher, so product is below reactant if deltaH < 0
    const standardPeakY = reactantY - (experiment.activationEnergyStandard / 120) * (height * 0.45);
    const catalyzedPeakY = reactantY - (experiment.activationEnergyCatalyst / 120) * (height * 0.45);

    // Draw Axes
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1.5;

    // Y Axis (Energy)
    ctx.beginPath();
    ctx.moveTo(35, 20);
    ctx.lineTo(35, height - 25);
    ctx.lineTo(width - 20, height - 25);
    ctx.stroke();

    // Axis Labels
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = '10px sans-serif';
    ctx.fillText('위치 에너지 (kJ/mol)', 10, 15);
    ctx.fillText('반응 경로 (Reaction Coordinate) ➔', width - 165, height - 10);
    ctx.restore();

    // Draw Standard Potential Energy Curve (Uncatalyzed)
    ctx.save();
    ctx.strokeStyle = metrics.catalystActive ? 'rgba(239, 68, 68, 0.35)' : '#ef4444';
    ctx.lineWidth = metrics.catalystActive ? 1.5 : 2.5;
    ctx.setLineDash(metrics.catalystActive ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(40, reactantY);
    ctx.lineTo(80, reactantY);
    // Peak curve
    ctx.bezierCurveTo(110, reactantY, 130, standardPeakY, 160, standardPeakY);
    ctx.bezierCurveTo(190, standardPeakY, 210, productY, 240, productY);
    ctx.lineTo(width - 30, productY);
    ctx.stroke();
    ctx.restore();

    // Draw Catalyzed Curve if experiment has catalyst or active
    if (metrics.catalystActive || experiment.activationEnergyCatalyst < experiment.activationEnergyStandard) {
      ctx.save();
      ctx.strokeStyle = metrics.catalystActive ? '#10b981' : 'rgba(16, 185, 129, 0.4)';
      ctx.lineWidth = metrics.catalystActive ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(40, reactantY);
      ctx.lineTo(80, reactantY);
      ctx.bezierCurveTo(110, reactantY, 130, catalyzedPeakY, 160, catalyzedPeakY);
      ctx.bezierCurveTo(190, catalyzedPeakY, 210, productY, 240, productY);
      ctx.lineTo(width - 30, productY);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Energy annotations: Reactant, Product, Ea, Delta H
    ctx.save();
    ctx.font = '10px monospace';

    // Reactants
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('반응물', 45, reactantY - 6);

    // Products
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('생성물', width - 65, productY - 6);

    // Activation Energy arrow (Ea)
    const activePeak = metrics.catalystActive ? catalyzedPeakY : standardPeakY;
    ctx.strokeStyle = metrics.catalystActive ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 2]);

    // Dashed line from reactant level to center
    ctx.beginPath();
    ctx.moveTo(80, reactantY);
    ctx.lineTo(160, reactantY);
    ctx.stroke();

    // Vertical arrow for Ea
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(160, reactantY);
    ctx.lineTo(160, activePeak);
    ctx.stroke();

    ctx.fillStyle = metrics.catalystActive ? '#10b981' : '#f59e0b';
    ctx.fillText(
      `Ea = ${metrics.catalystActive ? experiment.activationEnergyCatalyst : experiment.activationEnergyStandard} kJ`,
      165,
      (reactantY + activePeak) / 2 + 3
    );

    // ΔH arrow
    ctx.strokeStyle = deltaH < 0 ? '#ef4444' : '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(width - 45, reactantY);
    ctx.lineTo(width - 45, productY);
    ctx.stroke();

    ctx.fillStyle = deltaH < 0 ? '#ef4444' : '#3b82f6';
    ctx.fillText(`ΔH = ${deltaH} kJ`, width - 110, (reactantY + productY) / 2);
    ctx.restore();

    // Animated ball showing reaction coordinate progress
    const prog = metrics.reactionProgress;
    let ballX = 40 + prog * (width - 70);
    let ballY = reactantY;
    if (prog < 0.2) {
      ballY = reactantY;
    } else if (prog < 0.5) {
      const t = (prog - 0.2) / 0.3;
      ballY = reactantY + t * (activePeak - reactantY);
    } else if (prog < 0.8) {
      const t = (prog - 0.5) / 0.3;
      ballY = activePeak + t * (productY - activePeak);
    } else {
      ballY = productY;
    }

    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#0284c7';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [experiment, metrics]);

  return (
    <div id="energy-diagram-card" className="bg-slate-900/90 rounded-2xl border border-slate-800/80 p-3.5 shadow-xl backdrop-blur-md flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-bold text-slate-100 text-xs">
          <Activity className="w-4 h-4 text-rose-400" />
          반응 경로 위치 에너지 다이어그램
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 text-rose-400">
            <span className="w-2 h-0.5 bg-rose-500 inline-block"></span> 기준 경로
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-2 h-0.5 bg-emerald-500 inline-block"></span> 촉매 경로
          </span>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={340}
        height={170}
        className="w-full bg-slate-950/60 rounded-xl border border-slate-800/60"
      />
      <div className="text-[10px] text-slate-400 flex items-center justify-between">
        <span>반응 엔탈피: <strong className="text-rose-400 font-mono">{experiment.deltaH} kJ/mol ({experiment.deltaH < 0 ? '발열 반응' : '흡열 반응'})</strong></span>
        <span>활성화 에너지: <strong className="text-amber-400 font-mono">{metrics.catalystActive ? experiment.activationEnergyCatalyst : experiment.activationEnergyStandard} kJ/mol</strong></span>
      </div>
    </div>
  );
};
