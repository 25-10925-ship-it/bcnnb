import React, { useRef, useEffect, useState } from 'react';
import { ReactionDefinition, SimulationMetrics } from '../types/chemistry';
import { soundEngine } from '../services/soundEngine';
import { Droplet, Sparkles, Wind, Eye, RotateCw } from 'lucide-react';

interface MacroViewProps {
  experiment: ReactionDefinition;
  metrics: SimulationMetrics;
  onAddDrop?: () => void;
  onToggleStirrer?: () => void;
}

export const MacroView: React.FC<MacroViewProps> = ({
  experiment,
  metrics,
  onAddDrop,
  onToggleStirrer,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDropping, setIsDropping] = useState(false);
  const bubblesRef = useRef<{ x: number; y: number; size: number; speed: number; opacity: number }[]>([]);
  const dropsRef = useRef<{ x: number; y: number; vy: number; color: string }[]>([]);
  const ripplesRef = useRef<{ x: number; y: number; r: number; opacity: number }[]>([]);
  const precipitateCrystalsRef = useRef<{ x: number; y: number; size: number; rotation: number }[]>([]);

  // Initialize precipitate crystals once
  useEffect(() => {
    const crystals = [];
    for (let i = 0; i < 45; i++) {
      crystals.push({
        x: 60 + Math.random() * 160,
        y: 310 + Math.random() * 15,
        size: 3 + Math.random() * 5,
        rotation: Math.random() * Math.PI,
      });
    }
    precipitateCrystalsRef.current = crystals;
    bubblesRef.current = [];
  }, [experiment.id]);

  // Handle dropper animation
  const handleTriggerDrop = () => {
    if (isDropping) return;
    setIsDropping(true);
    soundEngine.playDropSound();

    dropsRef.current.push({
      x: 140,
      y: 40,
      vy: 4,
      color: experiment.dropperReagent?.color || '#3b82f6',
    });

    if (onAddDrop) {
      onAddDrop();
    }

    setTimeout(() => {
      setIsDropping(false);
    }, 400);
  };

  // Canvas render loop for realistic liquid, bubbles, precipitation, stirrer vortex
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;

    const render = () => {
      time += 0.04;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const beakerWidth = 180;
      const beakerHeight = 230;
      const beakerX = (canvas.width - beakerWidth) / 2;
      const beakerY = 100;
      const beakerBottom = beakerY + beakerHeight;

      // Draw Beaker Glass Outline & Measurement Markings
      ctx.save();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      // Lip of beaker
      ctx.moveTo(beakerX - 10, beakerY - 5);
      ctx.lineTo(beakerX, beakerY);
      ctx.lineTo(beakerX, beakerBottom - 10);
      ctx.arcTo(beakerX, beakerBottom, beakerX + 10, beakerBottom, 12);
      ctx.lineTo(beakerX + beakerWidth - 10, beakerBottom);
      ctx.arcTo(beakerX + beakerWidth, beakerBottom, beakerX + beakerWidth, beakerBottom - 10, 12);
      ctx.lineTo(beakerX + beakerWidth, beakerY);
      ctx.lineTo(beakerX + beakerWidth + 10, beakerY - 5);
      ctx.stroke();

      // Measurement tick marks
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.font = '10px monospace';
      for (let mark = 1; mark <= 4; mark++) {
        const markY = beakerBottom - mark * 45;
        ctx.fillRect(beakerX + 5, markY, 15, 1.5);
        ctx.fillText(`${mark * 50}mL`, beakerX + 24, markY + 3);
      }
      ctx.restore();

      // Determine Liquid Color based on pH or Reaction progress
      let liquidColor = experiment.macroDescription.colorStart;
      if (experiment.id === 'neutralization') {
        // BTB indicator: 0 -> red/yellow, 7 -> emerald green, 14 -> deep blue
        const ph = metrics.currentPh;
        if (ph < 6.5) {
          liquidColor = '#eab308'; // Acid Yellow
        } else if (ph >= 6.5 && ph <= 7.5) {
          liquidColor = '#10b981'; // Neutral Green
        } else {
          liquidColor = '#3b82f6'; // Base Blue
        }
      } else if (experiment.macroDescription.colorEnd) {
        // Gradient interpolation based on progress
        const prog = metrics.reactionProgress;
        liquidColor = prog > 0.5 ? experiment.macroDescription.colorEnd : experiment.macroDescription.colorStart;
      }

      // Draw Liquid with Meniscus and Stirrer Vortex
      const liquidLevel = beakerBottom - 160 - (metrics.dropsAdded * 1.5);
      const stirrerActive = metrics.stirrerSpeed > 0;
      const vortexDepth = stirrerActive ? (metrics.stirrerSpeed / 100) * 18 : 0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(beakerX + 2, beakerBottom - 5);
      ctx.lineTo(beakerX + beakerWidth - 2, beakerBottom - 5);
      ctx.lineTo(beakerX + beakerWidth - 2, liquidLevel);

      // Curved wavy top surface + vortex center dip
      const midX = beakerX + beakerWidth / 2;
      const wave = Math.sin(time * 3) * (stirrerActive ? 3 : 1);
      ctx.quadraticCurveTo(
        midX,
        liquidLevel + vortexDepth + wave,
        beakerX + 2,
        liquidLevel
      );
      ctx.closePath();

      // Liquid gradient
      const liquidGrad = ctx.createLinearGradient(0, liquidLevel, 0, beakerBottom);
      liquidGrad.addColorStop(0, liquidColor + 'cc');
      liquidGrad.addColorStop(1, liquidColor + 'ee');
      ctx.fillStyle = liquidGrad;
      ctx.fill();

      // Liquid glass reflection highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.rect(beakerX + 15, liquidLevel + 5, 12, beakerBottom - liquidLevel - 15);
      ctx.fill();
      ctx.restore();

      // Draw Magnetic Stirrer Bar at Bottom if stirring
      if (stirrerActive) {
        ctx.save();
        ctx.translate(midX, beakerBottom - 12);
        ctx.rotate(time * (metrics.stirrerSpeed / 10));
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-16, -4, 32, 8, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw Precipitate Crystals settling at bottom
      if (experiment.macroDescription.hasPrecipitate && metrics.reactionProgress > 0.05) {
        ctx.save();
        const settledCount = Math.floor(precipitateCrystalsRef.current.length * metrics.reactionProgress);
        ctx.fillStyle = experiment.macroDescription.precipitateColor || '#ffffff';
        for (let i = 0; i < settledCount; i++) {
          const crystal = precipitateCrystalsRef.current[i];
          ctx.save();
          ctx.translate(crystal.x, crystal.y);
          ctx.rotate(crystal.rotation + Math.sin(time + i) * 0.1);
          ctx.fillRect(-crystal.size / 2, -crystal.size / 2, crystal.size, crystal.size);
          ctx.restore();
        }
        ctx.restore();
      }

      // Generate & Render Bubbles if reaction produces gas
      const rate = metrics.reactionRate;
      if (experiment.macroDescription.hasBubbles && (rate > 0.05 || metrics.reactionProgress > 0)) {
        if (Math.random() < Math.min(0.7, 0.15 + rate * 0.5)) {
          bubblesRef.current.push({
            x: beakerX + 20 + Math.random() * (beakerWidth - 40),
            y: beakerBottom - 15,
            size: 2 + Math.random() * (4 + rate * 3),
            speed: 1.5 + Math.random() * 2 + (metrics.temperature / 100),
            opacity: 0.8,
          });
          if (Math.random() < 0.1) {
            soundEngine.playBubbleSound(rate);
          }
        }

        ctx.save();
        for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
          const b = bubblesRef.current[i];
          b.y -= b.speed;
          b.x += Math.sin(time * 4 + i) * 0.5;

          // Bubble burst at surface
          if (b.y <= liquidLevel) {
            ripplesRef.current.push({ x: b.x, y: liquidLevel, r: 2, opacity: 0.8 });
            bubblesRef.current.splice(i, 1);
            continue;
          }

          ctx.strokeStyle = 'rgba(255, 255, 255, ' + b.opacity + ')';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw Dropping Droplet
      for (let i = dropsRef.current.length - 1; i >= 0; i--) {
        const drop = dropsRef.current[i];
        drop.y += drop.vy;
        drop.vy += 0.4; // gravity

        if (drop.y >= liquidLevel) {
          // Splash ripple
          ripplesRef.current.push({ x: drop.x, y: liquidLevel, r: 4, opacity: 1 });
          ripplesRef.current.push({ x: drop.x, y: liquidLevel, r: 8, opacity: 0.7 });
          dropsRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.fillStyle = drop.color;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Render Ripples
      ctx.save();
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rip = ripplesRef.current[i];
        rip.r += 0.8;
        rip.opacity -= 0.04;
        if (rip.opacity <= 0) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(255, 255, 255, ${rip.opacity})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(rip.x, rip.y, rip.r * 1.5, rip.r * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Draw Glass reflections & Beaker Top Glare
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(beakerX + 2, beakerY + 10, 6, beakerHeight - 20);
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [experiment, metrics]);

  return (
    <div id="macro-view-container" className="relative flex flex-col h-full bg-slate-900/90 rounded-2xl border border-slate-800/80 p-4 shadow-2xl backdrop-blur-md overflow-hidden">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/70">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              거시적 뷰 (Macro View)
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-normal">
                비커 실시간 현상
              </span>
            </h3>
            <p className="text-xs text-slate-400">액체 색상, 기포 발생, 앙금 침전, 부피 변화</p>
          </div>
        </div>

        {/* Quick Action Badges */}
        <div className="flex items-center gap-2">
          <button
            id="stirrer-toggle-btn"
            onClick={onToggleStirrer}
            className={`px-2.5 py-1 text-xs rounded-lg font-medium flex items-center gap-1.5 transition-all ${
              metrics.stirrerSpeed > 0
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${metrics.stirrerSpeed > 0 ? 'animate-spin' : ''}`} />
            자석 교반기 {metrics.stirrerSpeed > 0 ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Main Beaker Stage Area */}
      <div className="relative flex-1 flex items-center justify-center min-h-[360px] my-2">
        {/* Burette / Dropper positioned at Top */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 flex flex-col items-center z-10">
          <div className="w-8 h-14 bg-gradient-to-b from-blue-600/40 to-blue-400/80 rounded-t-sm border border-blue-400/50 relative shadow-lg flex items-center justify-center">
            <span className="text-[9px] font-mono text-white font-bold rotate-90">
              {experiment.dropperReagent ? 'NaOH' : '시약'}
            </span>
          </div>
          <div className="w-2 h-4 bg-slate-300/80 rounded-b"></div>
          {/* Dropper Click Trigger Button */}
          <button
            id="macro-dropper-action-btn"
            onClick={handleTriggerDrop}
            className="mt-1 px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-full shadow-lg shadow-cyan-600/30 flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <Droplet className="w-3.5 h-3.5" />
            1방울 적하 (+0.1mL)
          </button>
        </div>

        {/* Real-time HTML5 Beaker Canvas */}
        <canvas
          ref={canvasRef}
          width={280}
          height={380}
          className="relative z-0"
        />

        {/* Digital Thermometer Probe (Left Overlay) */}
        <div className="absolute left-4 top-16 bg-slate-950/80 border border-slate-700/80 rounded-xl p-2.5 shadow-xl backdrop-blur-md flex flex-col items-center gap-1">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">디지털 온도계</span>
          <div className="text-lg font-mono font-bold text-amber-400 flex items-baseline">
            {metrics.temperature.toFixed(1)}
            <span className="text-xs text-amber-300 ml-0.5">°C</span>
          </div>
          <div className="w-2.5 h-24 bg-slate-800 rounded-full p-0.5 relative overflow-hidden border border-slate-700">
            <div
              className="w-full bg-gradient-to-t from-red-500 via-amber-400 to-yellow-300 rounded-full transition-all duration-300"
              style={{ height: `${Math.min(100, Math.max(10, (metrics.temperature / 100) * 100))}%` }}
            ></div>
          </div>
          <span className="text-[9px] text-slate-400">
            {metrics.temperature > 40 ? '발열 반응' : '상온'}
          </span>
        </div>

        {/* Digital pH Meter Probe (Right Overlay for Neutralization) */}
        {experiment.id === 'neutralization' && (
          <div className="absolute right-4 top-16 bg-slate-950/80 border border-slate-700/80 rounded-xl p-2.5 shadow-xl backdrop-blur-md flex flex-col items-center gap-1">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">pH 미터기</span>
            <div
              className={`text-lg font-mono font-bold flex items-baseline ${
                metrics.currentPh < 6.5
                  ? 'text-yellow-400'
                  : metrics.currentPh <= 7.5
                  ? 'text-emerald-400 font-extrabold scale-110'
                  : 'text-blue-400'
              }`}
            >
              {metrics.currentPh.toFixed(2)}
            </div>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                metrics.currentPh < 6.5
                  ? 'bg-yellow-500/20 text-yellow-300'
                  : metrics.currentPh <= 7.5
                  ? 'bg-emerald-500/20 text-emerald-300 animate-pulse'
                  : 'bg-blue-500/20 text-blue-300'
              }`}
            >
              {metrics.currentPh < 6.5 ? '산성 (Acid)' : metrics.currentPh <= 7.5 ? '중화점 (Neutral)' : '염기성 (Base)'}
            </span>
            <div className="text-[9px] text-slate-400 mt-1">
              적하수: <strong className="text-white">{metrics.dropsAdded}</strong> 방울
            </div>
          </div>
        )}

        {/* Gas Collection Syringe / Balloon Overlay */}
        {experiment.macroDescription.syringeType === 'gas_syringe' && (
          <div className="absolute right-4 bottom-12 bg-slate-950/85 border border-slate-700 rounded-xl p-2 shadow-xl flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-cyan-300 mb-1">
              <Wind className="w-3.5 h-3.5" />
              가스 주사기 포집기
            </div>
            <div className="w-32 h-6 bg-slate-800 rounded border border-slate-600 relative overflow-hidden flex items-center">
              <div
                className="h-full bg-gradient-to-r from-cyan-600 to-sky-400 transition-all duration-300"
                style={{ width: `${Math.min(100, (metrics.gasVolumeMl / 50) * 100)}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold text-white drop-shadow">
                {metrics.gasVolumeMl.toFixed(1)} mL 포집됨
              </span>
            </div>
          </div>
        )}

        {/* Balloon Inflation Indicator */}
        {experiment.macroDescription.syringeType === 'balloon' && (
          <div className="absolute right-4 bottom-12 bg-slate-950/85 border border-slate-700 rounded-xl p-2 shadow-xl flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-300 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              기체 팽창 풍선
            </div>
            <div
              className="w-12 h-14 bg-rose-500/80 rounded-full border-2 border-rose-300 flex items-center justify-center text-[10px] font-bold text-white shadow-lg transition-all duration-300"
              style={{
                transform: `scale(${1 + Math.min(1.2, metrics.reactionProgress * 1.2)})`,
              }}
            >
              {metrics.gasVolumeMl.toFixed(0)}mL
            </div>
          </div>
        )}
      </div>

      {/* Footer Status Indicators */}
      <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800 flex items-center justify-between text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
          <span>상태: <strong className="text-cyan-300">{experiment.macroDescription.indicatorName || '실시간 화학 반응 진행 중'}</strong></span>
        </div>
        <div>
          진행도: <strong className="text-white">{(metrics.reactionProgress * 100).toFixed(0)}%</strong>
        </div>
      </div>
    </div>
  );
};
