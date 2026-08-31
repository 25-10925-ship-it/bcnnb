import React, { useRef, useEffect } from 'react';
import { SimulationMetrics } from '../types/chemistry';
import { TrendingUp } from 'lucide-react';

interface ConcentrationChartProps {
  metrics: SimulationMetrics;
  reactantLabel?: string;
  productLabel?: string;
}

interface DataPoint {
  time: number;
  reactantConc: number;
  productConc: number;
  rate: number;
}

export const ConcentrationChart: React.FC<ConcentrationChartProps> = ({
  metrics,
  reactantLabel = '반응물 [A]',
  productLabel = '생성물 [B]',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<DataPoint[]>([]);

  useEffect(() => {
    // Append current state to history
    const currentProg = metrics.reactionProgress;
    const initialC = metrics.concentration;
    const rConc = Math.max(0, initialC * (1 - currentProg));
    const pConc = initialC * currentProg;

    historyRef.current.push({
      time: metrics.timeElapsedSeconds,
      reactantConc: rConc,
      productConc: pConc,
      rate: metrics.reactionRate,
    });

    if (historyRef.current.length > 50) {
      historyRef.current.shift();
    }
  }, [metrics.reactionProgress, metrics.concentration, metrics.reactionRate, metrics.timeElapsedSeconds]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const history = historyRef.current;
    if (history.length < 2) return;

    const maxConc = Math.max(4.5, metrics.concentration * 1.2);
    const paddingLeft = 30;
    const paddingBottom = 20;
    const graphW = width - paddingLeft - 10;
    const graphH = height - paddingBottom - 10;

    // Grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = 10 + graphH * (1 - i / 3);
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(width - 10, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, 10);
    ctx.lineTo(paddingLeft, height - paddingBottom);
    ctx.lineTo(width - 10, height - paddingBottom);
    ctx.stroke();

    // Axis Labels
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.font = '9px monospace';
    ctx.fillText('농도(M)', 5, 12);
    ctx.fillText('시간(t)', width - 40, height - 5);
    ctx.restore();

    // Plot Reactant Line (Cyan/Amber)
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    history.forEach((pt, idx) => {
      const x = paddingLeft + (idx / (history.length - 1)) * graphW;
      const y = 10 + graphH * (1 - pt.reactantConc / maxConc);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Plot Product Line (Cyan/Emerald)
    ctx.save();
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    history.forEach((pt, idx) => {
      const x = paddingLeft + (idx / (history.length - 1)) * graphW;
      const y = 10 + graphH * (1 - pt.productConc / maxConc);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }, [metrics, reactantLabel, productLabel]);

  return (
    <div id="concentration-chart-card" className="bg-slate-900/90 rounded-2xl border border-slate-800/80 p-3.5 shadow-xl backdrop-blur-md flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-bold text-slate-100 text-xs">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          실시간 농도·반응 속도 추이 (t)
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 text-amber-400">
            <span className="w-2 h-0.5 bg-amber-500 inline-block"></span> {reactantLabel}
          </span>
          <span className="flex items-center gap-1 text-cyan-400">
            <span className="w-2 h-0.5 bg-cyan-400 inline-block"></span> {productLabel}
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
        <span>현재 반응 속도 (r): <strong className="text-cyan-300 font-mono">{(metrics.reactionRate * 10).toFixed(2)} mol/(L·s)</strong></span>
        <span>반응 완결도: <strong className="text-emerald-400 font-mono">{(metrics.reactionProgress * 100).toFixed(0)}%</strong></span>
      </div>
    </div>
  );
};
