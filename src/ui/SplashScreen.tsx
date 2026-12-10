import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../store/useGameStore';
import { handleFirstUserInteraction } from '../utils/platform';
import { Button } from './components';

export const SplashScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const [progress, setProgress] = useState(0.2);

  useEffect(() => {
    const start = performance.now();
    const duration = 700;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(0.2 + p * 0.8);
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleEnter = () => {
    soundEngine.unlock();
    soundEngine.playUiTap();
    void handleFirstUserInteraction();
    navigate('menu');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex items-center justify-center safe-area-landscape overflow-hidden">
      <div className="w-full max-w-md flex flex-col items-center text-center gap-4 h-compact:gap-3 animate-card-enter">
        {/* Centered Dark Logo Emblem */}
        <div className="w-full bg-[#111111] text-white rounded-[24px] px-6 py-6 h-compact:py-4 flex flex-col items-center">
          <div className="w-16 h-16 h-compact:w-12 h-compact:h-12 rounded-full bg-[#1C1C1E] border border-white/10 flex items-center justify-center mb-3 h-compact:mb-2">
            <div className="w-10 h-10 h-compact:w-8 h-compact:h-8 rounded-full bg-white flex items-center justify-center text-[#111111] font-bold text-[18px] h-compact:text-[15px] font-num">
              8
            </div>
          </div>

          <h1 className="text-[clamp(22px,3.5dvw,26px)] font-bold tracking-[-0.02em] text-white">
            Royal Oak Pool
          </h1>
          <p className="text-[13px] text-[#9A9A9A] mt-1">
            8-ball & 9-ball · 120Hz pocket physics
          </p>

          {/* Progress Bar under logo */}
          <div className="w-full max-w-[260px] mt-4 h-compact:mt-3">
            <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F05A1A] transition-[width] duration-75"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <Button
          variant="primary"
          icon={<Play className="w-5 h-5" strokeWidth={1.75} />}
          onClick={handleEnter}
          className="w-full sm:w-auto min-w-[220px] min-h-[46px]"
        >
          Enter billiards hall
        </Button>
      </div>
    </div>
  );
};
