import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ReactionDefinition, SimulationMetrics, MoleculeSpecies } from '../types/chemistry';
import { MOLECULE_CATALOG } from '../services/chemistryEngine';
import { soundEngine } from '../services/soundEngine';
import { Atom, Zap, ShieldAlert, Sparkles, Play, Pause } from 'lucide-react';

interface MicroViewProps {
  experiment: ReactionDefinition;
  metrics: SimulationMetrics;
  onParticleReacted?: (productSpeciesId: string) => void;
}

interface SimParticle {
  id: string;
  speciesId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  bonds: { ox: number; oy: number; color: string; size: number }[];
  isProduct: boolean;
  flashLife: number; // For reaction spark
}

export const MicroView: React.FC<MicroViewProps> = ({
  experiment,
  metrics,
  onParticleReacted,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<SimParticle[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedParticle, setSelectedParticle] = useState<MoleculeSpecies | null>(null);
  const [effectiveCollisionCount, setEffectiveCollisionCount] = useState(0);

  // Initialize particles based on experiment reactants
  const resetParticles = useCallback(() => {
    const list: SimParticle[] = [];
    let idCounter = 0;

    experiment.reactants.forEach((r) => {
      const species = MOLECULE_CATALOG[r.speciesId];
      if (!species) return;

      const count = Math.floor(r.count * (metrics.concentration || 1));
      for (let i = 0; i < count; i++) {
        // Temperature scales velocity
        const speedBase = Math.sqrt((metrics.temperature + 273.15) / 298.15) * 1.8;
        const angle = Math.random() * Math.PI * 2;
        const speed = speedBase * (0.6 + Math.random() * 0.8);

        const subAtoms = species.atoms.map((a) => ({
          ox: a.offset[0] * 22,
          oy: a.offset[1] * 22,
          color: a.color,
          size: a.size * 18,
        }));

        list.push({
          id: `p-${idCounter++}`,
          speciesId: species.id,
          x: 40 + Math.random() * 320,
          y: 40 + Math.random() * 260,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: species.radius * 20,
          color: species.color,
          bonds: subAtoms,
          isProduct: false,
          flashLife: 0,
        });
      }
    });

    particlesRef.current = list;
  }, [experiment, metrics.concentration, metrics.temperature]);

  useEffect(() => {
    resetParticles();
    setEffectiveCollisionCount(0);
  }, [experiment.id, resetParticles]);

  // Main Canvas Simulation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const simulate = () => {
      if (!isPaused) {
        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        // Draw Catalyst Active Nanoparticle Mesh at bottom if active
        if (metrics.catalystActive) {
          ctx.save();
          ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.rect(0, height - 35, width, 35);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(16, 185, 129, 0.8)';
          ctx.font = '11px sans-serif';
          ctx.fillText('⚡ MnO₂ / Pt 고체 촉매 흡착 표면 (낮은 활성화 에너지 경로 제공)', 16, height - 14);
          ctx.restore();
        }

        const particles = particlesRef.current;
        const currentEa = metrics.catalystActive
          ? experiment.activationEnergyCatalyst
          : experiment.activationEnergyStandard;

        // Update positions & boundary collisions
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];

          // Temperature speed factor scaling
          const tempSpeedFactor = Math.sqrt((metrics.temperature + 273.15) / 298.15);
          p.x += p.vx * tempSpeedFactor;
          p.y += p.vy * tempSpeedFactor;

          // Wall bounces
          if (p.x - p.radius < 0) {
            p.x = p.radius;
            p.vx = -p.vx;
          } else if (p.x + p.radius > width) {
            p.x = width - p.radius;
            p.vx = -p.vx;
          }

          const maxY = metrics.catalystActive ? height - 35 : height;
          if (p.y - p.radius < 0) {
            p.y = p.radius;
            p.vy = -p.vy;
          } else if (p.y + p.radius > maxY) {
            p.y = maxY - p.radius;
            p.vy = -p.vy;
          }

          // Decrease flash life
          if (p.flashLife > 0) {
            p.flashLife -= 0.05;
          }
        }

        // Particle-to-particle collision detection and chemical reaction checking
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const p1 = particles[i];
            const p2 = particles[j];

            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const minDist = p1.radius + p2.radius;

            if (dist < minDist && dist > 0) {
              // Elastic collision normal
              const nx = dx / dist;
              const ny = dy / dist;

              // Relative velocity
              const kx = p1.vx - p2.vx;
              const ky = p1.vy - p2.vy;
              const p = 2 * (nx * kx + ny * ky) / 2; // Equal masses assumption

              p1.vx -= p * nx;
              p1.vy -= p * ny;
              p2.vx += p * nx;
              p2.vy += p * ny;

              // Kinetic energy in relative coordinate
              const relSpeedSq = kx * kx + ky * ky;
              const collisionKineticEnergy = relSpeedSq * 12; // Arbitrary energy scaling

              // Chemical Reaction Threshold Check:
              // Condition 1: Compatible reactant species
              // Condition 2: Kinetic Energy >= Activation Energy (Ea)
              const isNeutralizationPair =
                (p1.speciesId === 'H_plus' && p2.speciesId === 'OH_minus') ||
                (p1.speciesId === 'OH_minus' && p2.speciesId === 'H_plus');

              const isPrecipitationPair =
                (p1.speciesId === 'Ag_plus' && p2.speciesId === 'Cl_minus') ||
                (p1.speciesId === 'Cl_minus' && p2.speciesId === 'Ag_plus');

              const isCombustionPair =
                (p1.speciesId === 'CH4' && p2.speciesId === 'O2') ||
                (p1.speciesId === 'O2' && p2.speciesId === 'CH4');

              const isH2O2Pair = p1.speciesId === 'H2O2' && p2.speciesId === 'H2O2';

              const canReact =
                isNeutralizationPair ||
                isPrecipitationPair ||
                isCombustionPair ||
                (isH2O2Pair && (metrics.catalystActive || collisionKineticEnergy >= currentEa));

              if (canReact && (collisionKineticEnergy >= currentEa || metrics.catalystActive)) {
                // Reaction occurred!
                setEffectiveCollisionCount((prev) => prev + 1);
                soundEngine.playBondClick();

                if (isCombustionPair) {
                  soundEngine.playReactionPop(1.2);
                }

                // Transform into Product Species
                if (isNeutralizationPair) {
                  p1.speciesId = 'H2O';
                  p1.color = MOLECULE_CATALOG.H2O.color;
                  p1.radius = MOLECULE_CATALOG.H2O.radius * 20;
                  p1.flashLife = 1;
                  p1.isProduct = true;
                  p1.bonds = MOLECULE_CATALOG.H2O.atoms.map((a) => ({
                    ox: a.offset[0] * 22,
                    oy: a.offset[1] * 22,
                    color: a.color,
                    size: a.size * 18,
                  }));

                  // Remove the other reactant
                  particles.splice(j, 1);
                  if (onParticleReacted) onParticleReacted('H2O');
                  break;
                } else if (isPrecipitationPair) {
                  p1.speciesId = 'AgCl_solid';
                  p1.color = '#ffffff';
                  p1.radius = MOLECULE_CATALOG.AgCl_solid.radius * 20;
                  p1.flashLife = 1;
                  p1.isProduct = true;
                  // Precipitates sink slowly
                  p1.vy = 0.5;
                  p1.vx *= 0.2;
                  particles.splice(j, 1);
                  if (onParticleReacted) onParticleReacted('AgCl_solid');
                  break;
                } else if (isH2O2Pair && metrics.catalystActive) {
                  p1.speciesId = 'O2';
                  p1.color = MOLECULE_CATALOG.O2.color;
                  p1.flashLife = 1;
                  p2.speciesId = 'H2O';
                  p2.color = MOLECULE_CATALOG.H2O.color;
                  p2.flashLife = 1;
                  if (onParticleReacted) onParticleReacted('O2');
                }
              }
            }
          }
        }

        // Render all molecules / atoms
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];

          ctx.save();
          ctx.translate(p.x, p.y);

          // Reaction Flash Halo
          if (p.flashLife > 0) {
            ctx.fillStyle = `rgba(245, 158, 11, ${p.flashLife * 0.6})`;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * (1 + p.flashLife * 1.5), 0, Math.PI * 2);
            ctx.fill();

            // Sparkle rays
            ctx.strokeStyle = `rgba(255, 255, 255, ${p.flashLife})`;
            ctx.lineWidth = 1.5;
            for (let k = 0; k < 6; k++) {
              const rayAngle = (k * Math.PI) / 3;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(rayAngle) * p.radius * 2, Math.sin(rayAngle) * p.radius * 2);
              ctx.stroke();
            }
          }

          // Draw Bonds and Atoms
          if (p.bonds && p.bonds.length > 0) {
            // Draw bond lines
            for (let b = 0; b < p.bonds.length; b++) {
              ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(p.bonds[b].ox, p.bonds[b].oy);
              ctx.stroke();
            }

            // Draw center atom
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 0.7, 0, Math.PI * 2);
            ctx.fill();

            // Draw attached atoms
            for (let b = 0; b < p.bonds.length; b++) {
              const atom = p.bonds[b];
              ctx.fillStyle = atom.color;
              ctx.beginPath();
              ctx.arc(atom.ox, atom.oy, atom.size * 0.4, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            // Single ion or simple sphere with gradient
            const grad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, 1, 0, 0, p.radius);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.3, p.color);
            grad.addColorStop(1, '#0f172a');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }

          // Draw Chemical Formula Label
          const species = MOLECULE_CATALOG[p.speciesId];
          if (species) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(species.formula, 0, 0);
          }

          ctx.restore();
        }
      }

      animId = requestAnimationFrame(simulate);
    };

    animId = requestAnimationFrame(simulate);
    return () => cancelAnimationFrame(animId);
  }, [experiment, isPaused, metrics, onParticleReacted]);

  // Click canvas to inspect molecular details
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;

    for (const p of particlesRef.current) {
      const dist = Math.hypot(p.x - clickX, p.y - clickY);
      if (dist < p.radius + 10) {
        setSelectedParticle(MOLECULE_CATALOG[p.speciesId] || null);
        soundEngine.playBondClick();
        return;
      }
    }
  };

  return (
    <div id="micro-view-container" className="relative flex flex-col h-full bg-slate-900/90 rounded-2xl border border-slate-800/80 p-4 shadow-2xl backdrop-blur-md overflow-hidden">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/70">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Atom className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              미시적 뷰 (Micro View)
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-normal">
                원자·분자 충돌 역학
              </span>
            </h3>
            <p className="text-xs text-slate-400">맥스웰-볼츠만 속도 분포, 유효 충돌 & 화학 결합 재배열</p>
          </div>
        </div>

        {/* Simulation Controls */}
        <div className="flex items-center gap-2">
          <button
            id="micro-pause-resume-btn"
            onClick={() => setIsPaused(!isPaused)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title={isPaused ? '재생' : '일시정지'}
          >
            {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4 text-amber-400" />}
          </button>
          <button
            id="micro-reset-particles-btn"
            onClick={resetParticles}
            className="px-2.5 py-1 text-xs rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 transition-colors"
          >
            분자 리셋
          </button>
        </div>
      </div>

      {/* Main Micro Simulation Stage */}
      <div className="relative flex-1 flex items-center justify-center min-h-[360px] my-2 bg-slate-950/60 rounded-xl border border-slate-800/60 overflow-hidden">
        {/* Kinetic Energy Threshold HUD */}
        <div className="absolute top-3 left-3 bg-slate-900/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs backdrop-blur-md z-10 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-200">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            활성화 에너지 ($E_a$):
            <span className="font-mono text-amber-300">
              {metrics.catalystActive
                ? `${experiment.activationEnergyCatalyst} kJ/mol (촉매 감소됨)`
                : `${experiment.activationEnergyStandard} kJ/mol`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            누적 유효 충돌: <strong className="text-white font-mono">{effectiveCollisionCount}</strong> 회
          </div>
        </div>

        {/* Catalyst Status Badge */}
        {metrics.catalystActive && (
          <div className="absolute top-3 right-3 bg-emerald-950/80 border border-emerald-500/60 rounded-xl px-3 py-1.5 text-xs text-emerald-300 font-medium backdrop-blur-md z-10 flex items-center gap-1.5 animate-pulse">
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            촉매 활성화: $E_a$ 장벽 {experiment.activationEnergyStandard - experiment.activationEnergyCatalyst}kJ 감소
          </div>
        )}

        {/* HTML5 Particle Physics Canvas */}
        <canvas
          ref={canvasRef}
          width={420}
          height={360}
          onClick={handleCanvasClick}
          className="w-full h-full cursor-crosshair"
        />

        {/* Molecule Inspector Popover if clicked */}
        {selectedParticle && (
          <div className="absolute bottom-4 left-4 right-4 bg-slate-900/95 border border-indigo-500/60 rounded-xl p-3 shadow-2xl backdrop-blur-lg z-20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-md border"
                style={{ backgroundColor: selectedParticle.color, borderColor: 'rgba(255,255,255,0.3)' }}
              >
                {selectedParticle.formula}
              </div>
              <div>
                <h4 className="font-bold text-slate-100 text-sm">{selectedParticle.name}</h4>
                <p className="text-xs text-slate-400 font-mono">
                  화학식: {selectedParticle.formula} | 분자량: {selectedParticle.mass} g/mol
                  {selectedParticle.charge ? ` | 전하: ${selectedParticle.charge > 0 ? '+' : ''}${selectedParticle.charge}` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedParticle(null)}
              className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              닫기
            </button>
          </div>
        )}
      </div>

      {/* Footer Legend */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-950/70 rounded-xl p-2.5 border border-slate-800 text-xs text-slate-300">
        <span className="font-semibold text-slate-400">분자 범례:</span>
        {experiment.reactants.map((r) => {
          const s = MOLECULE_CATALOG[r.speciesId];
          return (
            <div key={r.speciesId} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s?.color || '#fff' }}></span>
              <span>{s?.formula || r.name}</span>
            </div>
          );
        })}
        {experiment.products.map((p) => {
          const s = MOLECULE_CATALOG[p.speciesId];
          return (
            <div key={p.speciesId} className="flex items-center gap-1.5 text-cyan-300">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s?.color || '#06b6d4' }}></span>
              <span>{s?.formula || p.name} (생성물)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
