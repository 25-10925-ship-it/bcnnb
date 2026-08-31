import React, { useRef, useState, useEffect } from 'react';
import { ReactionDefinition, SimulationMetrics } from '../types/chemistry';
import { Camera, CameraOff, Sparkles, X, RefreshCw, Layers } from 'lucide-react';

interface ArLabViewerProps {
  isOpen: boolean;
  onClose: () => void;
  experiment: ReactionDefinition;
  metrics: SimulationMetrics;
}

export const ArLabViewer: React.FC<ArLabViewerProps> = ({
  isOpen,
  onClose,
  experiment,
  metrics,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  useEffect(() => {
    if (!isOpen) {
      // Stop media tracks when modal is closed
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
      setCameraActive(false);
      return;
    }

    let currentStream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        setCameraError(null);
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: facingMode },
            audio: false,
          });
          currentStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
            setCameraActive(true);
          }
        } else {
          setCameraError('현재 환경에서 카메라 API를 지원하지 않습니다. 가상 교탁 모드로 동작합니다.');
        }
      } catch (err) {
        console.warn('Camera access denied or unavailable:', err);
        setCameraError('카메라 접근 권한이 없거나 지원되지 않는 환경입니다. 가상 실험실 교탁 배경으로 3D 증강을 진행합니다.');
      }
    };

    startCamera();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isOpen, facingMode]);

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-lg animate-in fade-in">
      <div className="relative w-full max-w-4xl h-[85vh] bg-slate-900 border border-slate-700/80 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        {/* Top Header Controls */}
        <div className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-700/80 px-3.5 py-2 rounded-2xl backdrop-blur-md">
            <Camera className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span className="text-xs font-bold text-slate-100">
              AR 증강현실 모드 (Textbook / Desk AR Mode)
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono">
              {experiment.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleFacingMode}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-700 text-slate-300 backdrop-blur-md transition-colors"
              title="카메라 전면/후면 전환"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-700 text-slate-300 backdrop-blur-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Video / Virtual Desk Background */}
        <div className="relative flex-1 w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover ${!cameraActive ? 'hidden' : ''}`}
          />

          {/* Virtual Desk Backdrop if camera is unavailable */}
          {!cameraActive && (
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-20 h-20 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-3">
                <CameraOff className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-200">가상 화학 교탁 3D 투사 모드</h3>
              <p className="text-xs text-slate-400 max-w-md mt-1 leading-relaxed">
                {cameraError || '책상 위에 3D 비커 및 분자 구름이 투사됩니다.'}
              </p>
            </div>
          )}

          {/* AR Target Reticle Overlay */}
          <div className="relative z-10 flex flex-col items-center justify-center p-4 pointer-events-none">
            {/* AR Hologram Cylinder */}
            <div className="w-64 h-80 rounded-3xl border-2 border-dashed border-cyan-400/70 bg-gradient-to-t from-cyan-500/20 via-indigo-500/10 to-transparent backdrop-blur-[2px] relative flex flex-col items-center justify-between p-4 shadow-[0_0_50px_rgba(6,182,212,0.3)] animate-pulse">
              <div className="flex items-center gap-1.5 text-cyan-300 font-mono text-[11px] bg-slate-950/80 px-3 py-1 rounded-full border border-cyan-500/40">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                AR 공간 고정 화학 반응기
              </div>

              {/* Central Floating Micro Molecules Ring */}
              <div className="flex flex-col items-center gap-1 my-auto">
                <div className="text-xl font-bold font-mono text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                  {experiment.equation.split('→')[0]}
                </div>
                <div className="text-xs font-mono text-cyan-300 bg-slate-950/80 px-2 py-0.5 rounded border border-cyan-500/30">
                  온도: {metrics.temperature.toFixed(1)}°C | 진행도: {(metrics.reactionProgress * 100).toFixed(0)}%
                </div>
              </div>

              {/* AR Bottom Plane Grid */}
              <div className="w-full text-center text-[10px] text-cyan-200 font-mono bg-cyan-950/70 py-1 rounded-lg border border-cyan-500/30">
                [책상/교과서 반응식 인식 완료]
              </div>
            </div>
          </div>
        </div>

        {/* Bottom AR HUD Data Bar */}
        <div className="p-4 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between text-xs z-30">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-300">
              교과서 반응식 AR 투사: <strong className="text-white">{experiment.name}</strong>
            </span>
          </div>
          <div className="text-slate-400 font-mono">
            Ea: {metrics.catalystActive ? experiment.activationEnergyCatalyst : experiment.activationEnergyStandard} kJ/mol | ΔH: {experiment.deltaH} kJ/mol
          </div>
        </div>
      </div>
    </div>
  );
};
