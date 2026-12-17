import React, { useEffect, useState } from 'react';
import { Play, Star, Trophy } from 'lucide-react';
import eightBallImg from '../assets/images/mode_eight_ball_1796914279724.jpg';
import nineBallImg from '../assets/images/mode_nine_ball_1796914280527.jpg';
import championshipsImg from '../assets/images/mode_championships_1796914280754.jpg';
import tournamentsImg from '../assets/images/mode_tournaments_1796914281814.jpg';
import eventsImg from '../assets/images/mode_events_1796914281671.jpg';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../store/useGameStore';
import { handleFirstUserInteraction } from '../utils/platform';
import { Button } from './components';

interface FanCard {
  img: string;
  border: string;
  glow: string;
  scrim: string;
  x: number;
  rot: number;
  scale: number;
  z: number;
  delay: number;
}

// Same border / scrim language as the home mode carousel.
const FAN: FanCard[] = [
  {
    img: eventsImg,
    border: 'border-[#C084FC]/50',
    glow: 'rgba(192,132,252,0.30)',
    scrim: 'from-[#1E0836]/95 via-black/30 to-[#581C87]/45',
    x: -148,
    rot: -14,
    scale: 0.8,
    z: 1,
    delay: 220,
  },
  {
    img: tournamentsImg,
    border: 'border-[#F05A1A]/50',
    glow: 'rgba(240,90,26,0.30)',
    scrim: 'from-[#230907]/95 via-black/30 to-[#7F1D1D]/40',
    x: 148,
    rot: 14,
    scale: 0.8,
    z: 1,
    delay: 280,
  },
  {
    img: championshipsImg,
    border: 'border-[#F59E0B]/60',
    glow: 'rgba(245,158,11,0.34)',
    scrim: 'from-[#1C1204]/95 via-black/30 to-[#451A03]/45',
    x: -78,
    rot: -7,
    scale: 0.9,
    z: 2,
    delay: 140,
  },
  {
    img: nineBallImg,
    border: 'border-[#3B82F6]/60',
    glow: 'rgba(59,130,246,0.34)',
    scrim: 'from-[#091534]/95 via-black/25 to-[#1E3A8A]/45',
    x: 78,
    rot: 7,
    scale: 0.9,
    z: 2,
    delay: 200,
  },
  {
    img: eightBallImg,
    border: 'border-[#10B981] ring-2 ring-[#10B981]/40',
    glow: 'rgba(16,185,129,0.40)',
    scrim: 'from-[#031F16]/95 via-black/20 to-[#064E3B]/45',
    x: 0,
    rot: 0,
    scale: 1,
    z: 3,
    delay: 60,
  },
];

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

  const pct = Math.round(progress * 100);
  const ready = pct >= 100;

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex items-center justify-center safe-area-landscape overflow-hidden">
      <style>{`
        @keyframes splash-fan-in {
          0% { opacity: 0; transform: translateX(0) rotate(0deg) scale(0.7); }
          100% { opacity: 1; transform: translateX(var(--fx)) rotate(var(--fr)) scale(var(--fs)); }
        }
        .splash-fan { opacity: 0; animation: splash-fan-in 620ms cubic-bezier(.2,.85,.3,1) forwards; }
        @keyframes splash-ready {
          0%, 100% { box-shadow: 0 0 0 0 rgba(240,90,26,0.4); }
          50% { box-shadow: 0 0 0 10px rgba(240,90,26,0); }
        }
        .splash-ready { animation: splash-ready 1.8s ease-out infinite; }
      `}</style>

      <div className="w-full max-w-md flex flex-col items-center text-center gap-3.5 h-compact:gap-2 h-xs:gap-1.5 px-3 animate-card-enter">
        {/* Title row */}
        <div>
          <h1 className="text-[clamp(18px,3.6dvw,28px)] font-semibold text-white leading-none tracking-[-0.02em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            Royal Oak Pool
          </h1>
          <p className="text-[11px] sm:text-[12px] text-white/75 mt-1 leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
            8-ball &amp; 9-ball · 120Hz pocket physics
          </p>
        </div>

        {/* Fanned mode cards */}
        <div className="relative w-full h-[200px] h-compact:h-[126px] h-xs:h-[104px] overflow-visible">
          {FAN.map((c, i) => (
            <div
              key={i}
              className="absolute left-1/2 top-0 -ml-[68px] h-compact:-ml-[45px] h-xs:-ml-[38px] w-[136px] h-compact:w-[90px] h-xs:w-[76px] h-[190px] h-compact:h-[118px] h-xs:h-[98px] splash-fan"
              style={
                {
                  zIndex: c.z,
                  animationDelay: `${c.delay}ms`,
                  '--fx': `calc(${c.x}px * min(1, (var(--app-w, 844px) - 80px) / 560px))`,
                  '--fr': `${c.rot}deg`,
                  '--fs': c.scale,
                } as React.CSSProperties
              }
            >
              <div
                className={`relative w-full h-full overflow-hidden rounded-[20px] h-compact:rounded-[14px] border-2 bg-[#111111] ${c.border}`}
                style={{ boxShadow: `0 16px 26px -10px rgba(0,0,0,0.48), 0 6px 16px -4px ${c.glow}` }}
              >
                <img
                  src={c.img}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover opacity-90 pointer-events-none select-none"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-t ${c.scrim} pointer-events-none`}
                />
                <div className="absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-12px_24px_rgba(0,0,0,0.48)] pointer-events-none" />
                {c.z === 3 && (
                  <>
                    <span className="absolute top-2.5 left-2.5 h-compact:hidden px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#065F46]/90 border border-[#34D399]/55 text-white">
                      8-Ball Tour
                    </span>
                    <span className="absolute bottom-3 left-3 h-compact:hidden text-[11px] font-semibold font-num text-white/95 inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-[#34D399]" strokeWidth={1.9} />
                      Tour
                    </span>
                    <Trophy
                      className="absolute bottom-3 right-3 h-compact:hidden w-4 h-4 text-[#FBBF24]"
                      strokeWidth={1.9}
                    />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Progress */}
        <div className="w-full max-w-[260px]">
          <div className="h-1.5 sm:h-2 w-full rounded-full bg-white/15 overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]">
            <div
              className="h-full rounded-full bg-[#F05A1A] transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-white/80 font-num drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            <span>{ready ? 'Ready' : 'Loading tables'}</span>
            <span>{pct}%</span>
          </div>
        </div>

        <Button
          variant="primary"
          icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
          onClick={handleEnter}
          className={`w-auto min-w-[200px] min-h-[44px] ${ready ? 'splash-ready' : ''}`}
        >
          Enter hall
        </Button>
      </div>
    </div>
  );
};