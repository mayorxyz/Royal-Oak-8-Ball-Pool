import React, { useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { getTableSkin } from '../data/skins';
import { getGameMode, getPoolMode } from '../modes';
import { generateChallenge } from '../modes/challenges';
import { getChampionshipById } from '../modes/championships';
import { getLiveEventById } from '../modes/events';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';

const LOAD_MS = 1800; // Slightly longer for dramatic, premium impact
const IMPACT = 0.35;

const PALETTE = ['#e0a916', '#1d4ed8', '#c8232c', '#5b21b6', '#d95b16', '#15803d', '#7f1d1d', '#16171a'];

const TRIANGLE_ROWS = [[1], [9, 2], [10, 8, 3], [4, 11, 12, 5], [13, 6, 14, 7, 15]];
const DIAMOND_ROWS = [[1], [2, 3], [4, 9, 5], [6, 7], [8]];

const RACK_X = 214;
const ROW_STEP = 13.6;
const BALL_R = 7.5;
const CUE_START = 46;
const CUE_TRAVEL = RACK_X - BALL_R * 2 - CUE_START;

interface RackBall {
  n: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  delay: number;
}

function buildRack(rows: number[][]): RackBall[] {
  const out: RackBall[] = [];
  let k = 0;
  rows.forEach((row, i) => {
    row.forEach((n, j) => {
      const x = RACK_X + i * ROW_STEP;
      const y = 90 + (j - (row.length - 1) / 2) * (BALL_R * 2 + 0.6);
      const ang = (k * 2.399 + 0.6) % (Math.PI * 2);
      const rad = 26 + ((k * 17) % 62);
      const tx = Math.max(30, Math.min(292, x + Math.cos(ang) * rad * 0.9 + 20));
      const ty = Math.max(30, Math.min(150, y + Math.sin(ang) * rad));
      out.push({ n, x, y, dx: tx - x, dy: ty - y, delay: i * 18 });
      k++;
    });
  });
  return out;
}

const Ball: React.FC<{ n: number }> = ({ n }) => {
  const base = PALETTE[(n > 8 ? n - 8 : n) - 1];
  const stripe = n >= 9;
  return (
    <g>
      {/* Soft contact shadow on the felt */}
      <ellipse cx="1.2" cy="2.2" rx={BALL_R * 0.85} ry={BALL_R * 0.45} fill="rgba(0,0,0,0.35)" />
      
      {/* Base sphere color */}
      <circle r={BALL_R} fill={stripe ? '#f0ece2' : base} />
      
      {/* Stripe band */}
      {stripe && (
        <g clipPath="url(#stripe-clip)">
          <circle r={BALL_R} fill={base} />
        </g>
      )}
      
      {/* 3D Shading overlay (gives it volume) */}
      <circle r={BALL_R} fill="url(#ball-shade)" />
      
      {/* Number badge */}
      <circle r={3.4} fill="#ffffff" />
      <circle r={3.4} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="0.5" />
      <text
        y="1.2"
        dy="0.35em"
        textAnchor="middle"
        fontSize="3.8"
        fontWeight="800"
        fill="#111111"
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
      >
        {n}
      </text>
      
      {/* Specular highlights (the "shine") */}
      <circle cx={-2.5} cy={-2.5} r={2.5} fill="url(#specular-highlight)" />
      <circle cx={-1.2} cy={-1.2} r={0.9} fill="rgba(255,255,255,0.95)" />
    </g>
  );
};

export const MatchLoadingScreen: React.FC = () => {
  const {
    playKind,
    poolVariant,
    tourId,
    activeStageId,
    activeChampionshipId,
    activeChallengeLevel,
    activeEventId,
    playerNames,
    navigate,
  } = useGameStore();
  const [progress, setProgress] = useState(0.1);

  const mode = playKind === 'tour' ? getGameMode(tourId) : getPoolMode(poolVariant);
  const stage = playKind === 'tour' && activeStageId ? mode.getStage(activeStageId) : undefined;
  const tourTable = stage ? getTableSkin(stage.tableSkinId) : null;
  const championship = playKind === 'championship' && activeChampionshipId ? getChampionshipById(activeChampionshipId) : undefined;
  const challenge = playKind === 'challenge' ? generateChallenge(activeChallengeLevel) : undefined;
  const liveEvent = playKind === 'event' && activeEventId ? getLiveEventById(activeEventId) : undefined;
  const activeClub = playKind === 'club' ? useProgressionStore.getState().getActiveClub() : null;

  const matchLabel = stage
    ? `${mode.shortLabel} W${stage.world} · Stage ${stage.stageNumber}`
    : championship
    ? `${championship.name}`
    : challenge
    ? `Challenge Level ${challenge.level}`
    : liveEvent
    ? `${liveEvent.title}`
    : activeClub
    ? `${activeClub.name} Sparring`
    : playKind === 'practice'
    ? `Free ${mode.shortLabel} Practice`
    : `Match`;

  const subLabel = stage
    ? stage.title
    : championship
    ? championship.gameType === 'nineBall' ? '9-Ball Championship' : '8-Ball Championship'
    : challenge
    ? challenge.title
    : liveEvent
    ? liveEvent.cadenceLabel
    : activeClub
    ? `[${activeClub.tag}]`
    : playKind === 'practice'
    ? 'No limits, just practice'
    : `${playerNames[0]} vs ${playerNames[1]}`;

  const tableSkin = championship
    ? championship.tableSkin
    : liveEvent
    ? getTableSkin(liveEvent.tableSkinId)
    : activeClub
    ? getTableSkin(activeClub.tableSkinId)
    : tourTable;
    
  const felt = tableSkin?.feltPrimary ?? '#1f6b4a';
  const tableName = tableSkin?.name ?? 'Classic Cloth';

  const isNine = championship
    ? championship.gameType === 'nineBall'
    : playKind === 'tour'
    ? tourId === 'nineBall'
    : poolVariant === 'nineBall';

  const rack = useMemo(() => buildRack(isNine ? DIAMOND_ROWS : TRIANGLE_ROWS), [isNine]);

  const orientationBlocked = useGameStore((s) => s.orientationBlocked);

  useEffect(() => {
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;
      if (!useGameStore.getState().orientationBlocked && !document.hidden) {
        elapsed += dt;
      }
      const p = Math.min(1, elapsed / LOAD_MS);
      const eased = 0.1 + (1 - Math.pow(1 - p, 3)) * 0.9;
      setProgress(eased);
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        navigate('game');
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [navigate, orientationBlocked]);

  const pct = Math.round(progress * 100);
  const status =
    pct < 30 ? 'Racking balls' : pct < 65 ? 'Calibrating 120Hz physics' : pct < 95 ? 'Chalking the cue' : 'Ready to break';

  const pockets: [number, number][] = [
    [22, 22], [160, 18], [298, 22],
    [22, 158], [160, 162], [298, 158],
  ];

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex items-center justify-center safe-area-landscape overflow-hidden">
      <style>{`
        @keyframes ml-cue { 
          0% { transform: translateX(0); } 
          ${IMPACT * 100}% { transform: translateX(${CUE_TRAVEL}px); } 
          100% { transform: translateX(${CUE_TRAVEL + 26}px); } 
        }
        @keyframes ml-stick { 
          0% { transform: translateX(-14px); opacity: 1; } 
          ${IMPACT * 100 - 4}% { transform: translateX(${CUE_TRAVEL - 4}px); opacity: 1; } 
          ${IMPACT * 100 + 4}% { transform: translateX(${CUE_TRAVEL + 8}px); opacity: 1; } 
          ${IMPACT * 100 + 15}% { transform: translateX(${CUE_TRAVEL + 8}px); opacity: 0; } 
          100% { transform: translateX(${CUE_TRAVEL + 8}px); opacity: 0; } 
        }
        @keyframes ml-ball-break { 
          0%, ${IMPACT * 100}% { transform: translate(0, 0); filter: drop-shadow(0px 2px 1px rgba(0,0,0,0.25)); } 
          ${IMPACT * 100 + 3}% { transform: translate(calc(var(--dx) * 0.2), calc(var(--dy) * 0.2 - 3px)) scale(1.06); filter: drop-shadow(0px 8px 4px rgba(0,0,0,0.4)); }
          100% { transform: translate(var(--dx), var(--dy)); filter: drop-shadow(0px 2px 1px rgba(0,0,0,0.25)); } 
        }
        @keyframes ml-flash { 
          0%, ${IMPACT * 100 - 2}% { opacity: 0; transform: scale(0.2); } 
          ${IMPACT * 100}% { opacity: 0.8; transform: scale(1); } 
          ${IMPACT * 100 + 10}% { opacity: 0; transform: scale(1.5); } 
          100% { opacity: 0; } 
        }
        @keyframes ml-shake {
          0%, ${IMPACT * 100 - 2}% { transform: translate(0, 0); }
          ${IMPACT * 100}% { transform: translate(-1px, 1px); }
          ${IMPACT * 100 + 2}% { transform: translate(1px, -1px); }
          ${IMPACT * 100 + 4}% { transform: translate(-1px, -1px); }
          ${IMPACT * 100 + 6}% { transform: translate(1px, 1px); }
          100% { transform: translate(0, 0); }
        }
        @keyframes ml-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        
        .ml-cue { animation: ml-cue ${LOAD_MS}ms cubic-bezier(.45,.05,.55,.95) forwards; }
        .ml-stick { animation: ml-stick ${LOAD_MS}ms ease-out forwards; }
        .ml-ball { animation: ml-ball-break ${LOAD_MS - 120}ms cubic-bezier(.12,.75,.25,1) forwards; }
        .ml-flash { transform-box: fill-box; transform-origin: center; animation: ml-flash ${LOAD_MS}ms ease-out forwards; }
        .ml-table-container { animation: ml-shake ${LOAD_MS}ms ease-out forwards; }
        .ml-enter { animation: ml-enter 400ms cubic-bezier(0.16, 1, 0.3, 1) both; }
      `}</style>

      <div className="w-full max-w-lg px-3 flex flex-col items-center gap-3 h-compact:gap-2 h-xs:gap-1.5 ml-enter">
        {/* Header Info */}
        <div className="text-center min-w-0 w-full space-y-0.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/55 border border-white/15 shadow-sm h-xs:hidden">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
            <p className="text-[10px] tracking-[0.15em] uppercase text-white/85 font-bold">
              Preparing Table
            </p>
          </div>
          <h1 className="text-[clamp(15px,3dvw,20px)] font-bold text-white truncate px-2 leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            {matchLabel}
          </h1>
          <p className="text-[11px] sm:text-[12px] text-white/75 font-medium truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">{subLabel}</p>
        </div>

        {/* Break Animation Container */}
        <div
          className="ml-table-container w-full max-w-[420px] h-compact:max-w-[270px] h-xs:max-w-[215px] rounded-[18px] border-[3px] border-[#2a1a0e] bg-[#2a1a0e] p-1"
          style={{ boxShadow: '0 20px 32px -12px rgba(17,17,17,0.5), inset 0 1px 0 rgba(255,255,255,0.1)' }}
        >
          <svg viewBox="0 0 320 180" className="w-full h-auto block rounded-[16px]" aria-hidden="true">
            <defs>
              <clipPath id="stripe-clip">
                <rect x="-8" y="-4" width="16" height="8" />
              </clipPath>
              
              {/* 3D Ball Shading */}
              <radialGradient id="ball-shade" cx="30%" cy="30%" r="70%">
                <stop offset="0%" stopColor="rgba(0,0,0,0)" />
                <stop offset="70%" stopColor="rgba(0,0,0,0.1)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.5)" />
              </radialGradient>

              {/* Specular Highlight */}
              <radialGradient id="specular-highlight" cx="20%" cy="20%" r="40%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </radialGradient>

              {/* Felt Lighting Vignette */}
              <radialGradient id="felt-lighting" cx="50%" cy="30%" r="85%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.12)" />
                <stop offset="50%" stopColor="rgba(0,0,0,0)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.5)" />
              </radialGradient>

              {/* Wood Rail Gradient */}
              <linearGradient id="wood-rail" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a06535" />
                <stop offset="40%" stopColor="#7a4620" />
                <stop offset="100%" stopColor="#4a2710" />
              </linearGradient>
              
              {/* Cue Stick Gradients */}
              <linearGradient id="cue-shaft" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#e8c88a" />
                <stop offset="100%" stopColor="#d4a85c" />
              </linearGradient>
              <linearGradient id="cue-butt" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2b1a0e" />
                <stop offset="100%" stopColor="#1a0f05" />
              </linearGradient>
            </defs>

            {/* Table Frame & Felt */}
            <rect width="320" height="180" rx="14" fill="url(#wood-rail)" />
            <rect x="10" y="10" width="300" height="160" rx="10" fill="none" stroke="rgba(0,0,0,0.5)" strokeWidth="2" />
            <rect x="12" y="12" width="296" height="156" rx="8" fill={felt} />
            <rect x="12" y="12" width="296" height="156" rx="8" fill="url(#felt-lighting)" />
            <rect x="12" y="12" width="296" height="156" rx="8" fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth="1.5" />

            {/* Head string + spot */}
            <line x1="92" y1="14" x2="92" y2="166" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" strokeDasharray="2,2" />
            <circle cx={RACK_X} cy="90" r="1.4" fill="rgba(255,255,255,0.25)" />

            {/* Pockets with Depth */}
            {pockets.map(([px, py], i) => (
              <g key={`pocket-${i}`}>
                <circle cx={px} cy={py} r="10.5" fill="#050608" />
                <circle cx={px} cy={py} r="9.5" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                <circle cx={px} cy={py} r="10.5" fill="none" stroke="rgba(252,211,77,0.35)" strokeWidth="1.5" />
              </g>
            ))}

            {/* Object Balls */}
            {rack.map((b) => (
              <g
                key={b.n}
                className="ml-ball"
                style={
                  {
                    '--dx': `${b.dx}px`,
                    '--dy': `${b.dy}px`,
                    animationDelay: `${b.delay}ms`,
                  } as React.CSSProperties
                }
              >
                <g transform={`translate(${b.x} ${b.y})`}>
                  <Ball n={b.n} />
                </g>
              </g>
            ))}

            {/* Impact Flash */}
            <circle
              className="ml-flash"
              cx={RACK_X - BALL_R}
              cy="90"
              r="14"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              opacity="0"
            />

            {/* Tapered Cue Stick */}
            <g className="ml-stick">
              <g transform={`translate(${CUE_START - BALL_R - 2} 90)`}>
                {/* Shaft */}
                <path d="M -4,-1.2 L -85,-2.8 L -85,2.8 L -4,1.2 Z" fill="url(#cue-shaft)" />
                {/* Butt */}
                <path d="M -85,-2.8 L -110,-3.2 L -110,3.2 L -85,2.8 Z" fill="url(#cue-butt)" />
                {/* Ferrule */}
                <rect x={-5} y={-1.3} width={3} height={2.6} fill="#f0f0f0" />
                {/* Tip */}
                <rect x={-6.5} y={-1.1} width={1.5} height={2.2} rx={0.5} fill="#3b82f6" />
                {/* Shaft Highlight */}
                <path d="M -4,-0.4 L -85,-1.6 L -85,-0.8 L -4,0.2 Z" fill="rgba(255,255,255,0.35)" />
              </g>
            </g>

            {/* Cue Ball */}
            <g className="ml-cue">
              <g transform={`translate(${CUE_START} 90)`}>
                <ellipse cx="1.2" cy="2.2" rx={BALL_R * 0.85} ry={BALL_R * 0.45} fill="rgba(0,0,0,0.35)" />
                <circle r={BALL_R} fill="#f8f5ee" />
                <circle r={BALL_R} fill="url(#ball-shade)" />
                <circle cx={-2.5} cy={-2.5} r={2.5} fill="url(#specular-highlight)" />
                <circle cx={-1.2} cy={-1.2} r={0.9} fill="rgba(255,255,255,0.95)" />
              </g>
            </g>
          </svg>
        </div>

        {/* Progress Section */}
        <div className="w-full max-w-[300px] space-y-1">
          <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)] relative">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F05A1A] to-[#FF8C42] shadow-[0_0_10px_rgba(240,90,26,0.4)] transition-all duration-100 ease-linear"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[11px] font-medium gap-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            <span className="text-white/75 flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F05A1A] animate-pulse shrink-0" />
              <span className="truncate">{status} {tableName ? `· ${tableName}` : ''}</span>
            </span>
            <span className="font-mono text-white tabular-nums shrink-0">{pct}%</span>
          </div>
        </div>

        {/* Skip Button */}
        <button
          type="button"
          onClick={() => navigate('game')}
          className="group min-h-[44px] flex items-center gap-2 px-5 rounded-full bg-black/60 hover:bg-black/75 border border-white/20 text-white text-[13px] font-semibold shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98] cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current transition-transform group-hover:translate-x-0.5" />
          <span>Enter table now</span>
        </button>
      </div>
    </div>
  );
};