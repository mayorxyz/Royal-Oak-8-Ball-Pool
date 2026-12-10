import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getBallSetSkin, getCueSkin, getTableSkin } from '../data/skins';
import {
  generateChallenge,
  getUnlockedChallengeTypes,
} from '../modes/challenges';
import { MODES_CONFIG } from '../modes/modesConfig';
import { renderPoolTable } from '../render/canvasRenderer';
import { getSafeDpr } from '../render/textures';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail } from './components';

export const ChallengesScreen: React.FC = () => {
  const { navigate, startChallenge } = useGameStore();
  const prog = useProgressionStore();
  const currentLevel = prog.challengeProgress.currentLevel;

  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);
  const [stageTilt, setStageTilt] = useState({ rx: 0, ry: 0, active: false });
  const levelPillRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    setSelectedLevel(currentLevel);
  }, [currentLevel]);

  useEffect(() => {
    levelPillRefs.current[selectedLevel]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [selectedLevel]);

  const challenge = useMemo(() => generateChallenge(selectedLevel), [selectedLevel]);
  const unlockedTypes = useMemo(
    () => getUnlockedChallengeTypes(selectedLevel),
    [selectedLevel]
  );

  const tableSkin = getTableSkin(prog.equippedTableId);
  const ballSkin = getBallSetSkin(prog.equippedBallSetId);
  const cueSkin = getCueSkin(prog.equippedCueId);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const drawPreview = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = getSafeDpr();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderPoolTable(ctx, rect.width, rect.height, {
        balls: challenge.balls,
        tableSkin,
        ballSkin,
        cueSkin,
        legalTargetIds: challenge.targetBallIds,
        forbiddenBallIds: challenge.forbiddenBallIds,
        challengeTargetZone: challenge.targetZone,
        isAiming: false,
        showCueAndGuide: false,
        aimAngle: 0,
        pullBackPower: 0,
        strikeAnimOffset: 0,
        spinX: 0,
        spinY: 0,
        maxGuideDistance: 0,
        deflectionLength: 0,
        isBreak: false,
        ballInHand: false,
        kitchenOnly: false,
        ballInHandValid: true,
        renderQuality: prog.settings.renderQuality,
        dpr,
      });
    };

    const observer = new ResizeObserver(drawPreview);
    observer.observe(canvas);
    drawPreview();
    return () => observer.disconnect();
  }, [challenge, tableSkin, ballSkin, cueSkin, prog.settings.renderQuality]);

  const availableLevels = useMemo(
    () => Array.from({ length: Math.max(1, currentLevel) }, (_, i) => i + 1),
    [currentLevel]
  );

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setStageTilt({
      rx: -ny * 7,
      ry: nx * 9,
      active: true,
    });
  };

  const resetStageTilt = () => setStageTilt({ rx: 0, ry: 0, active: false });

  return (
    <div className="h-dvh w-dvw bg-gradient-to-b from-[#EAECEF] to-[#DDE0E7] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        {/* Top Bar with Back, Title & Live Stats */}
        <header className="flex items-center justify-between gap-2 px-0.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-11 h-11 rounded-full bg-white border border-[#E2E2E8] text-[#111111] flex items-center justify-center cursor-pointer shadow-[0_3px_8px_rgba(0,0,0,0.07),inset_0_1px_0_#fff] shrink-0"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(16px,2.2dvw,20px)] font-bold text-[#111111] tracking-tight leading-none truncate">
                Challenges
              </h1>
              <p className="hidden sm:block text-[12px] text-[#78787E] mt-1 leading-none truncate">
                Precision shots, banks &amp; trick setups
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E8] shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
            >
              <Flame className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">
                <span className="hidden sm:inline">Cleared </span>
                {prog.challengeProgress.completedCount}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E8] shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Main Split Workspace: Left 3D Table Stage + Right Mission Brief */}
        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
          {/* Left Stage (7 cols in landscape, full width on portrait) */}
          <div className="landscape:col-span-7 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2 landscape:overflow-hidden">
            <div
              onPointerMove={handleStagePointerMove}
              onPointerLeave={resetStageTilt}
              style={{
                transform: `perspective(1100px) rotateX(${stageTilt.rx}deg) rotateY(${stageTilt.ry}deg)`,
              }}
              className="landscape:flex-1 min-h-0 rounded-[22px] bg-gradient-to-br from-[#23252C] via-[#15161B] to-[#0D0E11] p-2.5 sm:p-3 border border-white/15 shadow-[0_16px_32px_-12px_rgba(17,17,17,0.35),inset_0_1px_1px_rgba(255,255,255,0.18)] flex flex-col justify-between gap-2 overflow-hidden transition-transform duration-200 ease-out will-change-transform"
            >
              {/* Stage Header: Level Badge, Title & Step Controls */}
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#F05A1A] text-white text-[12px] font-bold font-num shrink-0 shadow-[0_2px_8px_rgba(240,90,26,0.45)]">
                    LV.{selectedLevel}
                  </span>
                  <span className="text-[13px] font-bold text-white truncate">
                    {challenge.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={selectedLevel <= 1}
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedLevel((l) => Math.max(1, l - 1));
                    }}
                    aria-label="Previous level"
                    className="press-feedback w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    disabled={selectedLevel >= currentLevel}
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedLevel((l) => Math.min(currentLevel, l + 1));
                    }}
                    aria-label="Next level"
                    className="press-feedback w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Live Table Canvas */}
              <div
                style={{
                  transform: stageTilt.active ? 'translateZ(12px)' : 'translateZ(0)',
                }}
                className="landscape:flex-1 portrait:w-full portrait:aspect-[1.88/1] min-h-[150px] rounded-[16px] bg-black/45 border border-white/10 p-1.5 flex items-center justify-center overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] transition-transform duration-200"
              >
                <canvas ref={previewCanvasRef} className="w-full h-full block rounded-[12px]" />
              </div>

              {/* Stage Footer */}
              <div className="flex items-center justify-between gap-2 text-[12px] text-white/70 shrink-0 px-0.5">
                <span className="inline-flex items-center gap-1 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" />
                  Deterministic rack · Identical on retry
                </span>
                <span className="shrink-0 font-num font-semibold text-white/90">
                  {unlockedTypes.length}/{MODES_CONFIG.challenges.typeOrder.length} types
                </span>
              </div>
            </div>

            {/* Depth-Scaled Level Strip */}
            <div className="rounded-[18px] bg-white/90 border border-white p-1.5 shadow-[0_8px_20px_-8px_rgba(17,17,17,0.12)] shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-1">
                {availableLevels.map((lvl) => {
                  const active = lvl === selectedLevel;
                  const dist = Math.abs(lvl - selectedLevel);
                  const scaleClass = active
                    ? 'scale-100 opacity-100 z-10'
                    : dist === 1
                    ? 'scale-[0.95] opacity-85'
                    : 'scale-[0.92] opacity-70';

                  return (
                    <button
                      key={lvl}
                      ref={(el) => {
                        levelPillRefs.current[lvl] = el;
                      }}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setSelectedLevel(lvl);
                      }}
                      className={`hit-expand shrink-0 min-h-[40px] px-3.5 rounded-full text-[12px] font-bold font-num cursor-pointer transition-all duration-200 will-change-transform border ${scaleClass} ${
                        active
                          ? 'bg-[#111111] text-white border-[#F05A1A] ring-2 ring-[#F05A1A]/35 shadow-sm'
                          : 'bg-[#F4F4F7] text-[#111111] border-[#E5E5EC] hover:bg-white'
                      }`}
                    >
                      Lv.{lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Brief & Launch Panel (5 cols in landscape, full width on portrait) */}
          <aside className="landscape:col-span-5 landscape:h-full portrait:shrink-0 min-h-0 rounded-[22px] bg-gradient-to-b from-white via-[#FAFAFC] to-[#F2F3F7] border border-white/90 p-3.5 shadow-[0_16px_32px_-12px_rgba(17,17,17,0.14),inset_0_1px_1px_#fff] flex flex-col justify-between gap-2.5 landscape:overflow-hidden">
            <div className="landscape:flex-1 min-h-0 landscape:overflow-y-auto custom-scroll space-y-2.5 pr-0.5">
              {/* Top Reward & Target Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="w-10 h-10 rounded-[13px] bg-gradient-to-br from-[#FFF3EC] to-[#FFE2D2] border border-[#F05A1A]/25 text-[#F05A1A] flex items-center justify-center shrink-0 shadow-[0_4px_10px_-3px_rgba(240,90,26,0.25)]">
                  <Target className="w-5 h-5" strokeWidth={2} />
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/30 text-[#F05A1A] text-[12px] font-bold font-num inline-flex items-center gap-1 shadow-2xs">
                  <Coins className="w-3.5 h-3.5" strokeWidth={2} />+{challenge.rewardCoins} coins
                </span>
              </div>

              {/* Objective */}
              <div className="space-y-1">
                <div className="text-[12px] font-bold uppercase tracking-wider text-[#7A7A82]">
                  Level {selectedLevel} Objective
                </div>
                <h2 className="text-[clamp(15px,2dvw,19px)] font-bold text-[#111111] leading-snug">
                  {challenge.goalText}
                </h2>
              </div>

              {/* Recessed Spec Box */}
              <div className="rounded-[16px] bg-[#F1F2F6] border border-[#E3E4EC] p-3 space-y-2 shadow-[inset_0_2px_5px_rgba(17,17,17,0.05)]">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#7A7A82] inline-flex items-center gap-1.5 shrink-0">
                    <Shield className="w-3.5 h-3.5 text-[#55555E]" strokeWidth={1.85} />
                    Rules
                  </span>
                  <span className="font-semibold text-[#111111] text-right truncate">
                    {challenge.constraintText}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#7A7A82]">Rack setup</span>
                  <span className="font-num font-bold text-[#111111] text-right">
                    {challenge.targetBallIds.length} target
                    {challenge.forbiddenBallIds.length > 0
                      ? ` · ${challenge.forbiddenBallIds.length} avoid`
                      : ''}
                  </span>
                </div>

                <div className="pt-1.5 border-t border-[#E2E3EA] flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#7A7A82]">Retry cost</span>
                  <span className="font-bold text-[#F05A1A] inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} />
                    Free unlimited
                  </span>
                </div>
              </div>
            </div>

            {/* Tactile 3D Extruded Play CTA */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                startChallenge(selectedLevel);
              }}
              className="w-full min-h-[46px] shrink-0 rounded-[14px] px-4 bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] border border-[#FF854D]/60 text-white font-bold text-[14px] flex items-center justify-center gap-2 cursor-pointer shadow-[0_5px_0_#A83304,0_10px_20px_-4px_rgba(240,90,26,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_2px_0_#A83304,0_4px_10px_-2px_rgba(240,90,26,0.35)] transition-all duration-150 select-none"
            >
              <Play className="w-4 h-4 fill-white" strokeWidth={2} />
              <span>Start Level {selectedLevel}</span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};